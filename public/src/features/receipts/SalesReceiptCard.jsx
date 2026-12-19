import HealthCross from "../../assets/icons/HealthCross.svg";
import StatusBadge from "../../components/common/StatusBadge";

function formatCurrency(amount) {
  return `LKR ${Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function SalesReceiptCard({ sale }) {
  if (!sale) return null;

  return (
    <div className="mx-auto w-full max-w-[680px] rounded-[10px] border border-divider bg-white p-8 shadow-sm">
      {/* Pharmacy Brand Header */}
      <div className="border-b border-divider pb-5 text-center">
        <div className="inline-flex items-center justify-center gap-1">
          <span className="text-[22px] font-bold tracking-tight text-primary">
            Medi
          </span>
          <span className="text-[22px] font-bold tracking-tight text-body-text">
            Pharm
          </span>
          <img
            src={HealthCross}
            alt="MediPharm cross"
            className="-mt-3 h-5 w-5"
          />
        </div>
        <h2 className="mt-1 text-[15px] font-bold tracking-wide text-body-text">
          MEDIPHARM PHARMACY
        </h2>
        <p className="mt-1 text-[12px] text-muted">
          No. 42, Galle Road, Colombo 03, Sri Lanka
        </p>
        <p className="text-[12px] text-muted">
          Tel: +94 11 234 5678 | Email: support@medipharm.lk
        </p>
      </div>

      {/* Receipt Title */}
      <div className="py-4 text-center">
        <span className="text-[13px] font-bold tracking-[0.18em] text-body-text">
          SALES RECEIPT
        </span>
      </div>

      {/* Receipt Metadata */}
      <div className="mb-5 grid grid-cols-1 gap-x-8 gap-y-2 rounded-[8px] border border-divider bg-app-background p-4 text-[13px] sm:grid-cols-2">
        <div className="flex justify-between gap-2">
          <span className="text-muted">Transaction ID:</span>
          <span className="font-semibold text-body-text">
            {sale.transactionNumber}
          </span>
        </div>

        <div className="flex justify-between gap-2">
          <span className="text-muted">Date & Time:</span>
          <span className="font-medium text-body-text">{sale.timestamp}</span>
        </div>

        <div className="flex justify-between gap-2">
          <span className="text-muted">Invoice No:</span>
          <span className="font-medium text-body-text">{sale.invoiceId}</span>
        </div>

        <div className="flex justify-between gap-2">
          <span className="text-muted">Customer:</span>
          <span className="font-medium text-body-text">
            {sale.customerName}
          </span>
        </div>

        <div className="flex justify-between gap-2">
          <span className="text-muted">Linked Rx:</span>
          <span className="font-medium text-body-text">
            {sale.prescriptionReference || "None (OTC)"}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-muted">Payment Status:</span>
          <StatusBadge status="paid" label="Paid" />
        </div>
      </div>

      {/* Itemized Medicines Table */}
      <div className="overflow-x-auto rounded-[8px] border border-divider">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead className="bg-table-header text-[12px] font-semibold text-body-text">
            <tr>
              <th className="px-4 py-3">Medicine Name</th>
              <th className="px-4 py-3 text-center">Quantity</th>
              <th className="px-4 py-3 text-right">Unit Price</th>
              <th className="px-4 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-divider bg-white">
            {sale.items.map((item) => (
              <tr key={item.medicineId}>
                <td className="px-4 py-3">
                  <p className="font-medium text-body-text">{item.name}</p>
                  <p className="text-[11px] text-muted">{item.code}</p>
                </td>
                <td className="px-4 py-3 text-center font-medium text-body-text">
                  {item.quantity}
                </td>
                <td className="px-4 py-3 text-right text-body-text">
                  {formatCurrency(item.unitPrice)}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-body-text">
                  {formatCurrency(item.lineTotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Totals Breakdown */}
      <div className="mt-5 space-y-2 border-t border-divider pt-4 text-[14px]">
        <div className="flex justify-between text-muted">
          <span>Subtotal</span>
          <span className="font-medium text-body-text">
            {formatCurrency(sale.subtotal)}
          </span>
        </div>

        <div className="flex justify-between text-muted">
          <span>
            Discount
            {sale.discountType === "percent" && sale.discountValue > 0
              ? ` (${sale.discountValue}%)`
              : ""}
          </span>
          <span className="font-medium text-body-text">
            - {formatCurrency(sale.discountAmount)}
          </span>
        </div>

        <div className="flex items-center justify-between border-t border-divider pt-3">
          <span className="text-[16px] font-semibold text-body-text">
            Total Amount
          </span>
          <span className="text-[20px] font-bold text-primary">
            {formatCurrency(sale.totalAmount)}
          </span>
        </div>
      </div>

      {/* Payment Details */}
      <div className="mt-4 space-y-1.5 rounded-[8px] border border-divider bg-app-background p-4 text-[13px]">
        <div className="flex justify-between text-body-text">
          <span className="text-muted">Payment Method</span>
          <span className="font-medium">
            {sale.paymentMethod}
            {sale.paymentReference ? ` (${sale.paymentReference})` : ""}
          </span>
        </div>
        <div className="flex justify-between text-body-text">
          <span className="text-muted">Amount Paid</span>
          <span className="font-medium">{formatCurrency(sale.amountPaid)}</span>
        </div>
        <div className="flex justify-between font-semibold text-success">
          <span>Balance / Change</span>
          <span>{formatCurrency(sale.balance)}</span>
        </div>
      </div>

      {/* Footer Note */}
      <div className="mt-6 border-t border-dashed border-input-border pt-5 text-center">
        <p className="text-[13px] font-semibold text-body-text">
          Thank you for choosing MediPharm!
        </p>
        <p className="mt-1 text-[12px] text-muted">
          Please keep this receipt for your records and any eligible returns.
        </p>
      </div>
    </div>
  );
}
