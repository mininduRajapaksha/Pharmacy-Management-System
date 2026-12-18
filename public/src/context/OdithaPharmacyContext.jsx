import { useState } from "react";
import { OdithaPharmacyContext } from "../hooks/useOdithaPharmacy";
import {
  INITIAL_CUSTOMERS,
  INITIAL_PRESCRIPTIONS,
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

  return (
    <OdithaPharmacyContext.Provider
      value={{
        customers,
        prescriptions,
        addCustomer,
        updateCustomer,
        toggleCustomerStatus,
        addPrescription,
        updatePrescription,
        verifyPrescription,
      }}
    >
      {children}
    </OdithaPharmacyContext.Provider>
  );
}
