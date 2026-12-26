import { useNavigate } from "react-router-dom";
import {
  UserRound,
  AlertCircle,
  FileText,
  Receipt,
  Pencil,
  Power,
} from "lucide-react";

import { Modal } from "../../components/common/Overlays";
import Button from "../../components/common/Button";
import StatusBadge from "../../components/common/StatusBadge";
import Table from "../../components/common/Table";

function formatDisplayDate(isoDate) {
  if (!isoDate) return "—";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatCurrency(amount) {
  return `LKR ${Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function CustomerProfileModal({
  customer,
  prescriptions = [],
  onClose,
  onEdit,
  onRequestToggleStatus,
}) {
  const navigate = useNavigate();

  if (!customer) return null;

  const customerPrescriptions = prescriptions.filter(
    (rx) => rx.customerId === customer.id
  );

  const historyColumns = [
    {
      key: "invoiceId",
      label: "Invoice ID",
      cellClassName: "font-medium text-body-text",
    },
    {
      key: "date",
      label: "Purchase Date",
      render: (row) => formatDisplayDate(row.date),
    },
    {
      key: "itemsCount",
      label: "Items",
      align: "center",
    },
    {
      key: "totalAmount",
      label: "Total Amount (LKR)",
      render: (row) => (
        <span className="font-medium text-body-text">
          {formatCurrency(row.totalAmount)}
        </span>
      ),
    },
    {
      key: "paymentMethod",
      label: "Payment Method",
    },
    {
      key: "receipt",
      label: "Receipt",
      align: "right",
      render: (row) => (
        <button
          type="button"
          onClick={() => {
            onClose();
            navigate(`/receipt/${row.invoiceId}`);
          }}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline"
        >
          <Receipt size={14} aria-hidden="true" />
          View Receipt
        </button>
      ),
    },
  ];

  const isActive = customer.status === "Active";

  return (
    <Modal
      isOpen={Boolean(customer)}
      onClose={onClose}
      size="xl"
      title={
        <span className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary-light text-primary">
            <UserRound size={17} />
          </span>
          <span>Customer Profile</span>
        </span>
      }
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <Button
            variant={isActive ? "danger" : "success"}
            icon={<Power />}
            onClick={() => onRequestToggleStatus(customer)}
          >
            {isActive ? "Deactivate Customer" : "Activate Customer"}
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              icon={<Pencil />}
              onClick={() => {
                onClose();
                onEdit(customer);
              }}
            >
              Edit Customer
            </Button>
            <Button onClick={onClose}>Close</Button>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Profile Summary Grid */}
        <div className="grid grid-cols-1 gap-4 rounded-[10px] border border-divider bg-app-background p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-[12px] font-medium text-muted">Customer ID</p>
            <p className="mt-1 text-[14px] font-semibold text-body-text">
              {customer.id}
            </p>
          </div>

          <div>
            <p className="text-[12px] font-medium text-muted">Full Name</p>
            <p className="mt-1 text-[14px] font-semibold text-body-text">
              {customer.name}
            </p>
          </div>

          <div>
            <p className="text-[12px] font-medium text-muted">Contact Number</p>
            <p className="mt-1 text-[14px] font-medium text-body-text">
              {customer.contactNumber}
            </p>
          </div>

          <div>
            <p className="text-[12px] font-medium text-muted">Account Status</p>
            <div className="mt-1">
              <StatusBadge status={customer.status.toLowerCase()} />
            </div>
          </div>

          <div>
            <p className="text-[12px] font-medium text-muted">Email Address</p>
            <p className="mt-1 text-[14px] text-body-text">
              {customer.email || "Not provided"}
            </p>
          </div>

          <div className="sm:col-span-2">
            <p className="text-[12px] font-medium text-muted">
              Residential Address
            </p>
            <p className="mt-1 text-[14px] text-body-text">
              {customer.address || "Not provided"}
            </p>
          </div>

          <div>
            <p className="text-[12px] font-medium text-muted">Registered Date</p>
            <p className="mt-1 text-[14px] text-body-text">
              {formatDisplayDate(customer.registeredDate)}
            </p>
          </div>
        </div>

        {/* Allergies / Clinical Notes */}
        {customer.notes && (
          <div className="flex items-start gap-3 rounded-[10px] border border-amber-200 bg-amber-50 p-4">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div>
              <p className="text-[13px] font-semibold text-amber-900">
                Allergies & Customer Notes
              </p>
              <p className="mt-1 text-[13px] text-amber-800">{customer.notes}</p>
            </div>
          </div>
        )}

        {/* Linked Prescriptions Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-divider bg-white px-4 py-3">
          <div className="flex items-center gap-2.5">
            <FileText size={17} className="text-primary" aria-hidden="true" />
            <span className="text-[14px] font-medium text-body-text">
              Linked Prescriptions
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {customerPrescriptions.length === 0 ? (
              <span className="text-[13px] text-muted">
                No prescriptions recorded yet
              </span>
            ) : (
              customerPrescriptions.map((rx) => (
                <StatusBadge
                  key={rx.id}
                  status={
                    rx.status === "Verified"
                      ? "approved"
                      : rx.status === "Rejected"
                      ? "rejected"
                      : "pending"
                  }
                  label={`${rx.referenceNumber} (${rx.status})`}
                />
              ))
            )}
          </div>
        </div>

        {/* Purchase History */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-section-heading font-semibold text-body-text">
              Purchase History
            </h3>
            <span className="text-[13px] font-medium text-muted">
              {customer.purchaseHistory.length} completed{" "}
              {customer.purchaseHistory.length === 1 ? "order" : "orders"}
            </span>
          </div>

          <Table
            columns={historyColumns}
            data={customer.purchaseHistory}
            rowKey="invoiceId"
            emptyTitle="No purchases recorded"
            emptyDescription="Completed POS orders linked to this customer will appear here."
          />
        </div>
      </div>
    </Modal>
  );
}
