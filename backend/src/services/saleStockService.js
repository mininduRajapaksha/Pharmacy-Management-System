const MAX_UNSIGNED_BIGINT = 18446744073709551615n;
const ID_PATTERN = /^[1-9]\d{0,19}$/;

function parseId(value) {
  if (!ID_PATTERN.test(String(value))) return null;
  const id = BigInt(value);
  return id <= MAX_UNSIGNED_BIGINT ? id : null;
}

function parseQuantityToMillis(value) {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, "0"));
}

function formatMillis(millis) {
  const absolute = millis < 0n ? -millis : millis;
  const whole = absolute / 1000n;
  const fraction = String(absolute % 1000n).padStart(3, "0");
  return `${millis < 0n ? "-" : ""}${whole}.${fraction}`;
}

function validationResult(message) {
  return { validationError: message };
}

function notFoundResult() {
  return { notFound: true };
}

function conflictResult(message) {
  return { conflict: message };
}

class StockConcurrencyError extends Error {}

function allocationTotalMillis(allocations) {
  return allocations.reduce(
    (sum, allocation) => sum + parseQuantityToMillis(allocation.quantity),
    0n
  );
}

function serializeAllocation(allocation) {
  return {
    id: allocation.id.toString(),
    saleItemId: allocation.saleItemId.toString(),
    batchId: allocation.batchId.toString(),
    batchNumber: allocation.batch?.batchNumber ?? null,
    quantity: allocation.quantity.toString(),
  };
}

export function createSaleStockService(prisma) {
  async function deductSaleStock({ saleId, actorId }) {
    const parsedSaleId = parseId(saleId);
    const parsedActorId = parseId(actorId);
    if (parsedSaleId === null || parsedActorId === null) {
      return validationResult("A valid sale and authenticated actor are required.");
    }

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const result = await prisma.$transaction(async (tx) => {
          const sale = await tx.sale.findUnique({
            where: { id: parsedSaleId },
            include: {
              items: {
                orderBy: { lineNumber: "asc" },
                include: {
                  medicine: {
                    select: {
                      id: true,
                      prescriptionRequired: true,
                    },
                  },
                  prescriptionItem: {
                    include: {
                      prescription: {
                        select: {
                          id: true,
                          customerId: true,
                          status: true,
                          expiresOn: true,
                        },
                      },
                    },
                  },
                  batchAllocations: {
                    include: { batch: { select: { batchNumber: true } } },
                    orderBy: { id: "asc" },
                  },
                },
              },
            },
          });
          if (!sale) return notFoundResult();
          if (sale.status === "CANCELLED" || sale.status === "REFUNDED") {
            return conflictResult("Stock cannot be deducted for a cancelled or refunded sale.");
          }

          const existingAllocations = sale.items.flatMap(
            (item) => item.batchAllocations
          );
          if (existingAllocations.length > 0) {
            const existingTotalsMatch = sale.items.every(
              (item) =>
                allocationTotalMillis(item.batchAllocations) ===
                parseQuantityToMillis(item.quantity)
            );
            if (!existingTotalsMatch) {
              return conflictResult(
                "Existing stock allocations do not match the sale quantities."
              );
            }
            return {
              record: sale,
              allocations: existingAllocations,
              replayed: true,
            };
          }

          for (const item of sale.items) {
            const prescription = item.prescriptionItem?.prescription;
            if (
              item.medicine.prescriptionRequired &&
              !item.prescriptionItem
            ) {
              return validationResult(
                `Medicine ${item.medicineId.toString()} requires a linked verified prescription.`
              );
            }
            if (item.prescriptionItem) {
              if (prescription.status !== "VERIFIED") {
                return validationResult(
                  "A linked prescription must be VERIFIED before stock deduction."
                );
              }
              if (
                sale.customerId === null ||
                prescription.customerId !== sale.customerId
              ) {
                return validationResult(
                  "The linked prescription does not belong to the sale customer."
                );
              }
              if (
                prescription.expiresOn &&
                prescription.expiresOn < new Date()
              ) {
                return validationResult(
                  "The linked prescription has expired."
                );
              }
              if (
                item.medicine.prescriptionRequired &&
                parseQuantityToMillis(item.quantity) >
                  parseQuantityToMillis(item.prescriptionItem.prescribedQuantity)
              ) {
                return validationResult(
                  "A prescription-required sale quantity exceeds the prescribed quantity."
                );
              }
            }
          }

          const now = new Date();
          const allocationsToCreate = [];
          for (const item of sale.items) {
            const requiredMillis = parseQuantityToMillis(item.quantity);
            let remainingMillis = requiredMillis;
            const batches = await tx.medicineBatch.findMany({
              where: {
                medicineId: item.medicineId,
                status: "ACTIVE",
                expiryDate: { gt: now },
                batchStock: { is: { quantitySaleable: { gt: 0 } } },
              },
              include: { batchStock: true },
              orderBy: [{ expiryDate: "asc" }, { id: "asc" }],
            });

            for (const batch of batches) {
              if (remainingMillis === 0n) break;
              const availableMillis = parseQuantityToMillis(
                batch.batchStock.quantitySaleable
              );
              const allocationMillis =
                availableMillis < remainingMillis
                  ? availableMillis
                  : remainingMillis;
              if (allocationMillis === 0n) continue;
              allocationsToCreate.push({
                saleItemId: item.id,
                batchId: batch.id,
                quantityMillis: allocationMillis,
                quantity: formatMillis(allocationMillis),
                quantityBefore: batch.batchStock.quantitySaleable.toString(),
                quantityBeforeMillis: parseQuantityToMillis(
                  batch.batchStock.quantitySaleable
                ),
                version: batch.batchStock.version,
              });
              remainingMillis -= allocationMillis;
            }
            if (remainingMillis > 0n) {
              return validationResult(
                `Insufficient unexpired saleable stock for medicine ${item.medicineId.toString()}.`
              );
            }
          }

          const createdAllocations = [];
          for (const allocation of allocationsToCreate) {
            const update = await tx.batchStock.updateMany({
              where: {
                batchId: allocation.batchId,
                version: allocation.version,
                quantitySaleable: { gte: allocation.quantity },
              },
              data: {
                quantitySaleable: { decrement: allocation.quantity },
                version: { increment: 1 },
              },
            });
            if (update.count !== 1) {
              throw new StockConcurrencyError();
            }
            const created = await tx.saleItemBatchAllocation.create({
              data: {
                saleItemId: allocation.saleItemId,
                batchId: allocation.batchId,
                quantity: allocation.quantity,
              },
              include: { batch: { select: { batchNumber: true } } },
            });
            const quantityAfterMillis =
              allocation.quantityBeforeMillis - allocation.quantityMillis;
            await tx.stockMovement.create({
              data: {
                batchId: allocation.batchId,
                movementType: "SALE_DEDUCTION",
                stockBucket: "SALEABLE",
                quantityDelta: `-${allocation.quantity}`,
                quantityBefore: allocation.quantityBefore,
                quantityAfter: formatMillis(quantityAfterMillis),
                actorUserId: parsedActorId,
                saleBatchAllocationId: created.id,
                note: `Sale ${sale.saleNumber} stock deduction`,
              },
            });
            createdAllocations.push(created);
          }
          return {
            record: sale,
            allocations: createdAllocations,
            replayed: false,
          };
        });
        return result;
      } catch (error) {
        if (error instanceof StockConcurrencyError && attempt < 2) continue;
        throw error;
      }
    }
    return conflictResult("Stock changed while the sale was being validated. Retry.");
  }

  return { deductSaleStock, serializeAllocation };
}
