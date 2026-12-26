import {
  ShoppingCart,
  Trash2,
  Minus,
  Plus,
  AlertTriangle,
  ShieldCheck,
  Banknote,
  CreditCard,
  Wallet,
  CheckCircle2,
  Download,
} from "lucide-react";

import Select from "../../components/common/Select";
import InputField from "../../components/common/InputField";
import Button from "../../components/common/Button";
import StatusBadge from "../../components/common/StatusBadge";

function formatCurrency(amount) {
  return `LKR ${Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const PAYMENT_METHODS = [
  { id: "Cash", label: "Cash", icon: Banknote },
  { id: "Card", label: "Card", icon: CreditCard },
  { id: "Other", label: "Other", icon: Wallet },
];

export default function PosCartAndCheckoutPanel({
  cartItems = [],
  medicines = [],
  customers = [],
  prescriptions = [],
  selectedCustomerId,
  onSelectCustomer,
  selectedPrescriptionId,
  onSelectPrescription,
  onLoadPrescriptionItems,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  discountType,
  onDiscountTypeChange,
  discountValue,
  onDiscountValueChange,
  paymentMethod,
  onPaymentMethodChange,
  amountPaid,
  onAmountPaidChange,
  paymentReference,
  onPaymentReferenceChange,
  onConfirmSale,
  checkoutError,
}) {
  const activeCustomers = customers.filter((c) => c.status === "Active");
  const selectedCustomer = activeCustomers.find(
    (c) => c.id === selectedCustomerId
  );

  const verifiedPrescriptions = prescriptions.filter(
    (rx) =>
      rx.status === "Verified" &&
      (!selectedCustomerId || rx.customerId === selectedCustomerId)
  );

  const selectedPrescription = prescriptions.find(
    (rx) => rx.id === selectedPrescriptionId
  );

  const customerOptions = [
    { value: "", label: "Walk-in Customer" },
    ...activeCustomers.map((c) => ({
      value: c.id,
      label: `${c.name} (${c.id} — ${c.contactNumber})`,
    })),
  ];

  const prescriptionOptions = [
    { value: "", label: "No prescription linked" },
    ...verifiedPrescriptions.map((rx) => ({
      value: rx.id,
      label: `${rx.referenceNumber} — ${rx.customerName} (Verified)`,
    })),
  ];

  // Calculations
  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  const numericDiscount = Math.max(0, Number(discountValue) || 0);
  const rawDiscountAmount =
    discountType === "percent"
      ? (subtotal * Math.min(numericDiscount, 100)) / 100
      : numericDiscount;
  const discountAmount = Math.min(subtotal, Math.max(0, rawDiscountAmount));
  const totalAmount = Math.max(0, subtotal - discountAmount);

  const effectiveAmountPaid =
    paymentMethod === "Card"
      ? totalAmount
      : Math.max(0, Number(amountPaid) || 0);
  const balance = effectiveAmountPaid - totalAmount;

  const hasRxRequiredItem = cartItems.some(
    (item) => item.prescriptionRequired
  );
  const needsPrescriptionVerification =
    hasRxRequiredItem &&
    (!selectedPrescription || selectedPrescription.status !== "Verified");

  const hasStockViolation = cartItems.some((item) => {
    const med = medicines.find((m) => m.id === item.medicineId);
    return !med || item.quantity > med.availableStock || item.quantity < 1;
  });

  const canConfirmSale =
    cartItems.length > 0 &&
    !hasStockViolation &&
    !needsPrescriptionVerification &&
    effectiveAmountPaid >= totalAmount;

  const applyQuickCash = (preset) => {
    if (preset === "exact") {
      onAmountPaidChange(totalAmount.toFixed(2));
      return;
    }
    const base = Number(amountPaid) || 0;
    onAmountPaidChange(String(base + preset));
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Customer & Prescription Link Card (FE-12) */}
      <div className="space-y-4 rounded-[10px] border border-divider bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-section-heading font-semibold text-body-text">
            Customer & Prescription
          </h2>
          {selectedPrescription && (
            <StatusBadge
              status="approved"
              label={`Linked: ${selectedPrescription.referenceNumber}`}
            />
          )}
        </div>

        <div className="grid grid-cols-1 gap-3">
          <Select
            label="Customer"
            options={customerOptions}
            value={selectedCustomerId}
            onChange={onSelectCustomer}
          />

          {selectedCustomer?.notes && (
            <div className="flex items-start gap-2.5 rounded-[8px] border border-amber-200 bg-amber-50 p-3">
              <AlertTriangle
                size={16}
                className="mt-0.5 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div className="text-[12px] text-amber-900">
                <span className="font-semibold">Customer Alert: </span>
                {selectedCustomer.notes}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Select
                label="Verified Prescription Link"
                options={prescriptionOptions}
                value={selectedPrescriptionId}
                onChange={onSelectPrescription}
                helperText="Only pharmacist-verified prescriptions can be linked."
              />
            </div>

            {selectedPrescription && (
              <Button
                variant="secondary"
                icon={<Download />}
                onClick={() => onLoadPrescriptionItems(selectedPrescription)}
                className="sm:mb-[22px]"
              >
                Load Rx Items
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Cart Items Card (FE-12) */}
      <div className="space-y-4 rounded-[10px] border border-divider bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShoppingCart size={18} className="text-primary" aria-hidden="true" />
            <h2 className="text-section-heading font-semibold text-body-text">
              Sale Cart
            </h2>
            <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-[12px] font-semibold text-primary">
              {cartItems.reduce((sum, item) => sum + item.quantity, 0)} units
            </span>
          </div>

          {cartItems.length > 0 && (
            <button
              type="button"
              onClick={onClearCart}
              className="text-[13px] font-medium text-danger hover:underline"
            >
              Clear Cart
            </button>
          )}
        </div>

        {cartItems.length === 0 ? (
          <div className="rounded-[8px] border border-dashed border-divider bg-app-background p-6 text-center">
            <p className="text-[14px] font-medium text-body-text">
              Your cart is empty
            </p>
            <p className="mt-1 text-[12px] text-muted">
              Select medicines from the catalog on the left or load a verified
              prescription.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {cartItems.map((item) => {
              const med = medicines.find((m) => m.id === item.medicineId);
              const maxStock = med ? med.availableStock : item.quantity;
              const overStock = item.quantity > maxStock;

              return (
                <div
                  key={item.medicineId}
                  className={`rounded-[8px] border p-3 ${
                    overStock
                      ? "border-danger bg-danger-light/30"
                      : "border-divider bg-app-background"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-[14px] font-semibold text-body-text">
                          {item.name}
                        </p>
                        {item.prescriptionRequired && (
                          <StatusBadge
                            status="info"
                            label="Rx"
                            showDot={false}
                          />
                        )}
                      </div>
                      <p className="text-[12px] text-muted">
                        {formatCurrency(item.unitPrice)} / unit • Stock:{" "}
                        {maxStock}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.medicineId)}
                      aria-label={`Remove ${item.name}`}
                      className="rounded-md p-1.5 text-danger transition-colors hover:bg-danger-light"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQuantity(item.medicineId, item.quantity - 1)
                        }
                        aria-label={`Decrease quantity for ${item.name}`}
                        className="inline-flex size-8 items-center justify-center rounded-[6px] border border-input-border bg-white text-body-text hover:bg-table-header"
                      >
                        <Minus size={14} />
                      </button>

                      <input
                        type="number"
                        min="1"
                        max={maxStock}
                        value={item.quantity}
                        onChange={(event) => {
                          const parsed = Number.parseInt(
                            event.target.value,
                            10
                          );
                          onUpdateQuantity(
                            item.medicineId,
                            Number.isNaN(parsed) ? 1 : parsed
                          );
                        }}
                        aria-label={`Quantity for ${item.name}`}
                        className="h-8 w-16 rounded-[6px] border border-input-border bg-white text-center text-[13px] font-medium text-body-text outline-none focus:border-primary"
                      />

                      <button
                        type="button"
                        disabled={item.quantity >= maxStock}
                        onClick={() =>
                          onUpdateQuantity(item.medicineId, item.quantity + 1)
                        }
                        aria-label={`Increase quantity for ${item.name}`}
                        className="inline-flex size-8 items-center justify-center rounded-[6px] border border-input-border bg-white text-body-text hover:bg-table-header disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <p className="text-[14px] font-semibold text-body-text">
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </p>
                  </div>

                  {overStock && (
                    <p className="mt-2 text-[12px] font-medium text-danger">
                      Requested quantity exceeds available stock ({maxStock}).
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Rx Verification Gate Notice */}
        {needsPrescriptionVerification && (
          <div className="flex items-start gap-2.5 rounded-[8px] border border-danger/30 bg-danger-light p-3">
            <ShieldCheck
              size={17}
              className="mt-0.5 shrink-0 text-danger"
              aria-hidden="true"
            />
            <p className="text-[12px] font-medium text-danger-strong">
              This cart includes prescription-required medicine(s). Link a{" "}
              <span className="font-semibold">verified prescription</span> above
              before confirming the sale.
            </p>
          </div>
        )}
      </div>

      {/* Checkout & Payment Card (FE-13) */}
      <div className="space-y-4 rounded-[10px] border border-divider bg-white p-5">
        <h2 className="text-section-heading font-semibold text-body-text">
          Checkout & Payment
        </h2>

        {/* Discount Controls */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-5">
            <label className="mb-1.5 block text-[13px] font-medium text-body-text">
              Discount Type
            </label>
            <div className="grid h-[42px] grid-cols-2 rounded-[6px] border border-input-border bg-app-background p-1">
              <button
                type="button"
                onClick={() => onDiscountTypeChange("fixed")}
                className={`rounded-[4px] text-[13px] font-medium transition-colors ${
                  discountType === "fixed"
                    ? "bg-white text-primary shadow-xs"
                    : "text-muted hover:text-body-text"
                }`}
              >
                LKR
              </button>
              <button
                type="button"
                onClick={() => onDiscountTypeChange("percent")}
                className={`rounded-[4px] text-[13px] font-medium transition-colors ${
                  discountType === "percent"
                    ? "bg-white text-primary shadow-xs"
                    : "text-muted hover:text-body-text"
                }`}
              >
                %
              </button>
            </div>
          </div>

          <div className="sm:col-span-7">
            <InputField
              label={
                discountType === "percent"
                  ? "Discount (%)"
                  : "Discount Amount (LKR)"
              }
              type="number"
              min="0"
              max={discountType === "percent" ? "100" : undefined}
              step="0.01"
              placeholder="0"
              value={discountValue}
              onChange={onDiscountValueChange}
            />
          </div>
        </div>

        {/* Totals Summary */}
        <div className="space-y-2 rounded-[8px] border border-divider bg-app-background p-3.5 text-[14px]">
          <div className="flex justify-between text-muted">
            <span>Subtotal</span>
            <span className="font-medium text-body-text">
              {formatCurrency(subtotal)}
            </span>
          </div>

          <div className="flex justify-between text-muted">
            <span>
              Discount{" "}
              {discountType === "percent" && numericDiscount > 0
                ? `(${Math.min(numericDiscount, 100)}%)`
                : ""}
            </span>
            <span className="font-medium text-body-text">
              - {formatCurrency(discountAmount)}
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-divider pt-2.5">
            <span className="text-[15px] font-semibold text-body-text">
              Total Amount
            </span>
            <span className="text-[20px] font-bold text-primary">
              {formatCurrency(totalAmount)}
            </span>
          </div>
        </div>

        {/* Payment Method Selection */}
        <div className="space-y-2">
          <label className="block text-[13px] font-medium text-body-text">
            Payment Method
          </label>
          <div className="grid grid-cols-3 gap-2">
            {PAYMENT_METHODS.map((method) => {
              const Icon = method.icon;
              const active = paymentMethod === method.id;
              return (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => onPaymentMethodChange(method.id)}
                  className={`flex h-[44px] items-center justify-center gap-2 rounded-[6px] border text-[13px] font-medium transition-colors ${
                    active
                      ? "border-primary bg-primary-light/40 text-primary-dark"
                      : "border-input-border bg-white text-body-text hover:bg-app-background"
                  }`}
                >
                  <Icon size={16} aria-hidden="true" />
                  {method.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Amount Paid & Balance */}
        {paymentMethod === "Card" ? (
          <div className="space-y-3">
            <InputField
              label="Card Approval / Last 4 Digits (optional)"
              placeholder="e.g. VISA **** 4821"
              value={paymentReference}
              onChange={onPaymentReferenceChange}
            />
            <div className="flex items-center justify-between rounded-[8px] border border-divider bg-app-background px-3.5 py-2.5 text-[13px]">
              <span className="text-muted">Amount Charged to Card</span>
              <span className="font-semibold text-body-text">
                {formatCurrency(totalAmount)}
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <InputField
              label="Amount Paid (LKR)"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={amountPaid}
              onChange={onAmountPaidChange}
              error={
                cartItems.length > 0 && effectiveAmountPaid < totalAmount
                  ? `Amount paid is short by ${formatCurrency(
                      totalAmount - effectiveAmountPaid
                    )}`
                  : undefined
              }
            />

            {paymentMethod === "Cash" && cartItems.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => applyQuickCash("exact")}
                  className="rounded-[6px] border border-divider bg-app-background px-2.5 py-1 text-[12px] font-medium text-primary hover:bg-primary-light/40"
                >
                  Exact
                </button>
                {[100, 500, 1000, 5000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => applyQuickCash(val)}
                    className="rounded-[6px] border border-divider bg-app-background px-2.5 py-1 text-[12px] font-medium text-body-text hover:bg-table-header"
                  >
                    +{val.toLocaleString()}
                  </button>
                ))}
              </div>
            )}

            {paymentMethod === "Other" && (
              <InputField
                label="Payment Reference / Transfer ID (optional)"
                placeholder="e.g. LANKAQR-98231"
                value={paymentReference}
                onChange={onPaymentReferenceChange}
              />
            )}

            <div className="flex items-center justify-between rounded-[8px] border border-divider bg-app-background px-3.5 py-2.5">
              <span className="text-[13px] font-medium text-muted">
                {balance >= 0 ? "Balance / Change" : "Balance Due"}
              </span>
              <span
                className={`text-[15px] font-bold ${
                  balance >= 0 ? "text-success" : "text-danger"
                }`}
              >
                {formatCurrency(Math.abs(balance))}
              </span>
            </div>
          </div>
        )}

        {checkoutError && (
          <p className="text-[13px] font-medium text-danger" role="alert">
            {checkoutError}
          </p>
        )}

        <Button
          variant="success"
          icon={<CheckCircle2 />}
          disabled={!canConfirmSale}
          onClick={() =>
            onConfirmSale({
              subtotal,
              discountAmount,
              totalAmount,
              amountPaid: effectiveAmountPaid,
              balance: Math.max(0, balance),
            })
          }
          className="w-full"
        >
          Confirm Sale & Record Payment
        </Button>
      </div>
    </div>
  );
}
