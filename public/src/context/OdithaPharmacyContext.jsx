import { useState } from "react";
import { OdithaPharmacyContext } from "../hooks/useOdithaPharmacy";
import {
  INITIAL_CUSTOMERS,
  INITIAL_PRESCRIPTIONS,
  INITIAL_SALES,
  PHARMACY_MEDICINES_CATALOG,
} from "../data/odithaMockData";

function formatNowTimestamp() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function getTodayIso() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )}`;
}

export function OdithaPharmacyProvider({ children }) {
  const [customers, setCustomers] = useState(INITIAL_CUSTOMERS);
  const [prescriptions, setPrescriptions] = useState(INITIAL_PRESCRIPTIONS);
  const [medicines, setMedicines] = useState(PHARMACY_MEDICINES_CATALOG);
  const [sales, setSales] = useState(INITIAL_SALES);
  const [saleReturns, setSaleReturns] = useState([]);

  const addCustomer = (payload) => {
    const nextNumber =
      customers.reduce((max, item) => {
        const numeric = Number.parseInt(item.id.replace("CUS-", ""), 10);
        return Number.isNaN(numeric) ? max : Math.max(max, numeric);
      }, 0) + 1;

    const newCustomer = {
      id: `CUS-${String(nextNumber).padStart(4, "0")}`,
      name: payload.name.trim(),
      contactNumber: payload.contactNumber.trim(),
      email: payload.email.trim(),
      address: payload.address.trim(),
      notes: payload.notes.trim(),
      status: payload.status || "Active",
      registeredDate: getTodayIso(),
      purchaseHistory: [],
    };

    setCustomers((prev) => [newCustomer, ...prev]);
    return newCustomer;
  };

  const updateCustomer = (customerId, payload) => {
    setCustomers((prev) =>
      prev.map((customer) =>
        customer.id === customerId
          ? {
              ...customer,
              name: payload.name.trim(),
              contactNumber: payload.contactNumber.trim(),
              email: payload.email.trim(),
              address: payload.address.trim(),
              notes: payload.notes.trim(),
              status: payload.status,
            }
          : customer
      )
    );

    // Keep customer display fields in linked prescriptions in sync
    setPrescriptions((prev) =>
      prev.map((rx) =>
        rx.customerId === customerId
          ? {
              ...rx,
              customerName: payload.name.trim(),
              customerContact: payload.contactNumber.trim(),
            }
          : rx
      )
    );
  };

  const toggleCustomerStatus = (customerId) => {
    setCustomers((prev) =>
      prev.map((customer) =>
        customer.id === customerId
          ? {
              ...customer,
              status: customer.status === "Active" ? "Inactive" : "Active",
            }
          : customer
      )
    );
  };

  const addPrescription = (payload) => {
    const customer = customers.find((item) => item.id === payload.customerId);
    const timestamp = formatNowTimestamp();

    const newPrescription = {
      id: `PRX-${Date.now().toString().slice(-5)}`,
      referenceNumber: payload.referenceNumber.trim().toUpperCase(),
      customerId: payload.customerId,
      customerName: customer ? customer.name : "Unknown Customer",
      customerContact: customer ? customer.contactNumber : "",
      prescriptionDate: payload.prescriptionDate,
      prescribingDoctor: payload.prescribingDoctor.trim(),
      status: "Pending",
      notes: payload.notes.trim(),
      items: payload.items,
      document: payload.document || null,
      verifiedBy: null,
      verifiedAt: null,
      verificationNotes: "",
      history: [
        {
          action: "Prescription Created",
          by: "Front Desk Staff",
          timestamp,
          detail: payload.document
            ? `Added ${payload.items.length} medicine(s) and uploaded ${payload.document.name}.`
            : `Added ${payload.items.length} medicine(s).`,
        },
      ],
    };

    setPrescriptions((prev) => [newPrescription, ...prev]);
    return newPrescription;
  };

  const updatePrescription = (prescriptionId, payload) => {
    const customer = customers.find((item) => item.id === payload.customerId);
    const timestamp = formatNowTimestamp();

    setPrescriptions((prev) =>
      prev.map((rx) => {
        if (rx.id !== prescriptionId) return rx;

        return {
          ...rx,
          referenceNumber: payload.referenceNumber.trim().toUpperCase(),
          customerId: payload.customerId,
          customerName: customer ? customer.name : rx.customerName,
          customerContact: customer ? customer.contactNumber : rx.customerContact,
          prescriptionDate: payload.prescriptionDate,
          prescribingDoctor: payload.prescribingDoctor.trim(),
          notes: payload.notes.trim(),
          items: payload.items,
          document: payload.document !== undefined ? payload.document : rx.document,
          status: "Pending",
          verifiedBy: null,
          verifiedAt: null,
          verificationNotes: "",
          history: [
            ...rx.history,
            {
              action: "Prescription Updated",
              by: "Front Desk Staff",
              timestamp,
              detail: "Details updated; reset to Pending verification.",
            },
          ],
        };
      })
    );
  };

  const verifyPrescription = (
    prescriptionId,
    { decision, pharmacist, verificationNotes }
  ) => {
    const timestamp = formatNowTimestamp();
    const nextStatus = decision === "approve" ? "Verified" : "Rejected";
    const actionLabel =
      decision === "approve" ? "Verified for Sale" : "Rejected";

    setPrescriptions((prev) =>
      prev.map((rx) => {
        if (rx.id !== prescriptionId) return rx;

        return {
          ...rx,
          status: nextStatus,
          verifiedBy: pharmacist,
          verifiedAt: timestamp,
          verificationNotes: verificationNotes.trim(),
          history: [
            ...rx.history,
            {
              action: actionLabel,
              by: pharmacist,
              timestamp,
              detail:
                verificationNotes.trim() ||
                (decision === "approve"
                  ? "Prescription verified and approved for POS sale."
                  : "Prescription rejected during pharmacist review."),
            },
          ],
        };
      })
    );
  };

  const completeSale = ({
    items,
    customerId,
    prescriptionId,
    subtotal,
    discountType,
    discountValue,
    discountAmount,
    totalAmount,
    paymentMethod,
    amountPaid,
    balance,
    paymentReference,
  }) => {
    const timestamp = formatNowTimestamp();
    const todayIso = getTodayIso();
    const nextNumber = sales.length + 150;
    const transactionNumber = `TXN-${new Date().getFullYear()}-${String(
      nextNumber
    ).padStart(4, "0")}`;
    const invoiceId = `INV-${new Date().getFullYear()}-${String(
      nextNumber
    ).padStart(4, "0")}`;

    const selectedCustomer = customerId
      ? customers.find((item) => item.id === customerId)
      : null;
    const selectedPrescription = prescriptionId
      ? prescriptions.find((item) => item.id === prescriptionId)
      : null;

    const newSale = {
      id: `SALE-${Date.now().toString().slice(-6)}`,
      transactionNumber,
      invoiceId,
      date: todayIso,
      timestamp,
      customerId: selectedCustomer ? selectedCustomer.id : null,
      customerName: selectedCustomer
        ? selectedCustomer.name
        : "Walk-in Customer",
      prescriptionId: selectedPrescription ? selectedPrescription.id : null,
      prescriptionReference: selectedPrescription
        ? selectedPrescription.referenceNumber
        : null,
      items: items.map((item) => ({
        medicineId: item.medicineId,
        code: item.code,
        name: item.name,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        lineTotal: item.unitPrice * item.quantity,
        prescriptionRequired: item.prescriptionRequired,
      })),
      subtotal,
      discountType,
      discountValue,
      discountAmount,
      totalAmount,
      paymentMethod,
      amountPaid,
      balance,
      paymentReference: paymentReference?.trim() || "",
      status: "Completed",
    };

    // Deduct sold quantities from medicine inventory
    setMedicines((prev) =>
      prev.map((med) => {
        const soldItem = items.find((item) => item.medicineId === med.id);
        if (!soldItem) return med;
        return {
          ...med,
          availableStock: Math.max(0, med.availableStock - soldItem.quantity),
        };
      })
    );

    // Append purchase record to customer's purchase history
    if (selectedCustomer) {
      setCustomers((prev) =>
        prev.map((customer) =>
          customer.id === selectedCustomer.id
            ? {
                ...customer,
                purchaseHistory: [
                  {
                    invoiceId,
                    date: todayIso,
                    itemsCount: items.reduce(
                      (sum, item) => sum + item.quantity,
                      0
                    ),
                    totalAmount,
                    paymentMethod,
                  },
                  ...customer.purchaseHistory,
                ],
              }
            : customer
        )
      );
    }

    // Record dispensing event on linked prescription history
    if (selectedPrescription) {
      setPrescriptions((prev) =>
        prev.map((rx) =>
          rx.id === selectedPrescription.id
            ? {
                ...rx,
                history: [
                  ...rx.history,
                  {
                    action: "Dispensed via POS",
                    by: "POS Cashier",
                    timestamp,
                    detail: `Linked to ${transactionNumber} (${invoiceId}).`,
                  },
                ],
              }
            : rx
        )
      );
    }

    setSales((prev) => [newSale, ...prev]);
    return newSale;
  };

  const requestSaleReturn = ({ saleId, items, reason }) => {
    const sale = sales.find((item) => item.id === saleId);
    if (!sale || !["Completed", "Partially returned"].includes(sale.status)) {
      throw new Error("Select a completed sale that is eligible for returns.");
    }

    const trimmedReason = reason.trim();
    if (!trimmedReason || !items.length) {
      throw new Error("Add at least one item and a return reason.");
    }

    const requestedItems = items.map(({ medicineId, quantity }) => {
      const soldItem = sale.items.find((item) => item.medicineId === medicineId);
      if (!soldItem || !Number.isInteger(quantity) || quantity < 1) {
        throw new Error("Return quantities must be whole numbers greater than zero.");
      }

      const alreadyReturned = saleReturns
        .filter((saleReturn) => saleReturn.saleId === saleId)
        .flatMap((saleReturn) => saleReturn.items)
        .filter((item) => item.medicineId === medicineId)
        .reduce((sum, item) => sum + item.quantity, 0);
      if (quantity + alreadyReturned > soldItem.quantity) {
        throw new Error(`Return quantity exceeds the remaining ${soldItem.name} units.`);
      }

      const discountFactor = sale.subtotal > 0 ? sale.totalAmount / sale.subtotal : 1;
      const unitRefundAmount = soldItem.unitPrice * discountFactor;
      return {
        medicineId,
        name: soldItem.name,
        quantity,
        unitRefundAmount,
        refundAmount: unitRefundAmount * quantity,
      };
    });

    const newReturn = {
      id: `RET-${Date.now()}`,
      saleId,
      transactionNumber: sale.transactionNumber,
      invoiceId: sale.invoiceId,
      customerName: sale.customerName,
      date: getTodayIso(),
      reason: trimmedReason,
      items: requestedItems,
      refundAmount: requestedItems.reduce((sum, item) => sum + item.refundAmount, 0),
      status: "Pending",
      processedAt: null,
    };

    setSaleReturns((prev) => [newReturn, ...prev]);
    return newReturn;
  };

  const processSaleReturn = (returnId) => {
    const saleReturn = saleReturns.find((item) => item.id === returnId);
    if (!saleReturn || saleReturn.status !== "Pending") {
      throw new Error("Only pending return requests can be refunded.");
    }

    const processedAt = formatNowTimestamp();
    setSaleReturns((prev) =>
      prev.map((item) =>
        item.id === returnId
          ? { ...item, status: "Refunded", processedAt }
          : item
      )
    );

    setSales((prev) =>
      prev.map((sale) => {
        if (sale.id !== saleReturn.saleId) return sale;

        const returnedQuantities = sale.items.map((soldItem) =>
          saleReturns
            .filter(
              (item) =>
                item.saleId === sale.id &&
                (item.status === "Refunded" || item.id === returnId)
            )
            .flatMap((item) => item.items)
            .filter((item) => item.medicineId === soldItem.medicineId)
            .reduce((sum, item) => sum + item.quantity, 0)
        );
        const isFullyReturned = sale.items.every(
          (item, index) => returnedQuantities[index] >= item.quantity
        );
        return {
          ...sale,
          status: isFullyReturned ? "Returned" : "Partially returned",
        };
      })
    );

    return saleReturn;
  };

  return (
    <OdithaPharmacyContext.Provider
      value={{
        customers,
        prescriptions,
        medicines,
        sales,
        saleReturns,
        addCustomer,
        updateCustomer,
        toggleCustomerStatus,
        addPrescription,
        updatePrescription,
        verifyPrescription,
        completeSale,
        requestSaleReturn,
        processSaleReturn,
      }}
    >
      {children}
    </OdithaPharmacyContext.Provider>
  );
}
