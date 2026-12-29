import prisma from "../config/database.js";

const inventoryBatchSelect = {
  id: true,
  medicineId: true,
  batchNumber: true,
  manufacturedOn: true,
  expiryDate: true,
  purchasePrice: true,
  status: true,
  updatedAt: true,
  medicine: {
    select: {
      id: true,
      code: true,
      name: true,
      baseUnit: true,
      reorderLevel: true,
    },
  },
  batchStock: {
    select: {
      quantitySaleable: true,
      quantityQuarantined: true,
      version: true,
      updatedAt: true,
    },
  },
};

const createInventoryRepository = (database = prisma) => ({
  async listMedicines({ medicineId, search, availability, today, skip, take }) {
    const items = await database.$queryRaw`
      SELECT
        CAST(m.id AS CHAR) AS id,
        m.code,
        m.name,
        c.name AS category,
        m.generic_name AS genericName,
        m.base_unit AS baseUnit,
        CAST(m.selling_price AS CHAR) AS sellingPrice,
        CAST(m.reorder_level AS CHAR) AS reorderLevel,
        m.is_active AS isActive,
        CAST(COALESCE(SUM(
          CASE WHEN b.id IS NOT NULL AND b.status <> 'REMOVED'
            THEN COALESCE(s.quantity_saleable, 0) + COALESCE(s.quantity_quarantined, 0)
            ELSE 0 END
        ), 0) AS CHAR) AS quantityOnHand,
        CAST(COALESCE(SUM(
          CASE WHEN b.status = 'ACTIVE' AND b.expiry_date >= ${today}
            THEN COALESCE(s.quantity_saleable, 0)
            ELSE 0 END
        ), 0) AS CHAR) AS quantityAvailable,
        CAST(COALESCE(SUM(
          CASE WHEN b.id IS NOT NULL AND b.status <> 'REMOVED'
            THEN COALESCE(s.quantity_quarantined, 0)
            ELSE 0 END
        ), 0) AS CHAR) AS quantityQuarantined
      FROM medicines AS m
      LEFT JOIN medicine_categories AS c ON c.id = m.category_id
      LEFT JOIN medicine_batches AS b ON b.medicine_id = m.id
      LEFT JOIN batch_stock AS s ON s.batch_id = b.id
      WHERE (${medicineId} IS NULL OR m.id = ${medicineId})
        AND (
          ${search} IS NULL
          OR m.code LIKE CONCAT('%', ${search}, '%')
          OR m.name LIKE CONCAT('%', ${search}, '%')
          OR COALESCE(m.generic_name, '') LIKE CONCAT('%', ${search}, '%')
        )
      GROUP BY
        m.id, m.code, m.name, c.name, m.generic_name, m.base_unit,
        m.selling_price, m.reorder_level, m.is_active
      HAVING (
        ${availability} IS NULL
        OR (${availability} = 'in_stock' AND quantityAvailable > 0)
        OR (${availability} = 'out_of_stock' AND quantityAvailable <= 0)
        OR (
          ${availability} = 'low_stock'
          AND quantityAvailable > 0
          AND quantityAvailable <= m.reorder_level
        )
      )
      ORDER BY m.name ASC, m.id ASC
      LIMIT ${take} OFFSET ${skip}
    `;

    const countRows = await database.$queryRaw`
      SELECT COUNT(*) AS total
      FROM (
        SELECT m.id,
          COALESCE(SUM(
            CASE WHEN b.status = 'ACTIVE' AND b.expiry_date >= ${today}
              THEN COALESCE(s.quantity_saleable, 0)
              ELSE 0 END
          ), 0) AS quantityAvailable
        FROM medicines AS m
        LEFT JOIN medicine_batches AS b ON b.medicine_id = m.id
        LEFT JOIN batch_stock AS s ON s.batch_id = b.id
        WHERE (${medicineId} IS NULL OR m.id = ${medicineId})
          AND (
            ${search} IS NULL
            OR m.code LIKE CONCAT('%', ${search}, '%')
            OR m.name LIKE CONCAT('%', ${search}, '%')
            OR COALESCE(m.generic_name, '') LIKE CONCAT('%', ${search}, '%')
          )
        GROUP BY m.id, m.reorder_level
        HAVING (
          ${availability} IS NULL
          OR (${availability} = 'in_stock' AND quantityAvailable > 0)
          OR (${availability} = 'out_of_stock' AND quantityAvailable <= 0)
          OR (
            ${availability} = 'low_stock'
            AND quantityAvailable > 0
            AND quantityAvailable <= m.reorder_level
          )
        )
      ) AS filtered_inventory
    `;

    return { items, total: Number(countRows[0]?.total ?? 0) };
  },

  async listBatches({ medicineId, search, availability, today, skip, take }) {
    const where = {};
    const conditions = [];
    if (medicineId) {
      where.medicineId = BigInt(medicineId);
    }
    if (search) {
      conditions.push({
        OR: [
          { batchNumber: { contains: search } },
          { medicine: { name: { contains: search } } },
          { medicine: { code: { contains: search } } },
          { medicine: { genericName: { contains: search } } },
        ],
      });
    }
    if (availability === "in_stock") {
      conditions.push({
        status: "ACTIVE",
        expiryDate: { gte: new Date(`${today}T00:00:00.000Z`) },
        batchStock: { is: { quantitySaleable: { gt: "0" } } },
      });
    } else if (availability === "out_of_stock") {
      conditions.push({
        OR: [
          { status: { not: "ACTIVE" } },
          { expiryDate: { lt: new Date(`${today}T00:00:00.000Z`) } },
          { batchStock: { is: null } },
          { batchStock: { is: { quantitySaleable: { lte: "0" } } } },
        ],
      });
    }
    if (conditions.length > 0) {
      where.AND = conditions;
    }

    const [items, total] = await Promise.all([
      database.medicineBatch.findMany({
        where,
        select: inventoryBatchSelect,
        orderBy: [{ medicine: { name: "asc" } }, { expiryDate: "asc" }, { id: "asc" }],
        skip,
        take,
      }),
      database.medicineBatch.count({ where }),
    ]);
    return { items, total };
  },

  findBatchById(id) {
    return database.medicineBatch.findUnique({
      where: { id },
      select: inventoryBatchSelect,
    });
  },
});

export default createInventoryRepository();
