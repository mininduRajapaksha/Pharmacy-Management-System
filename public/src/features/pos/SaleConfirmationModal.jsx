import { useNavigate } from "react-router-dom";
import { CheckCircle2, Receipt, FileText, UserRound, Printer } from "lucide-react";

import { Modal } from "../../components/common/Overlays";
import Button from "../../components/common/Button";
import StatusBadge from "../../components/common/StatusBadge";

function formatCurrency(amount) {
  return `LKR ${Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function SaleConfirmationModal({ sale, onClose }) {
  const navigate = useNavigate();

  if (!sale) return null;

  const handleOpenReceipt = () => {
    const txn = sale.transactionNumber;
    onClose();
    navigate(`/receipt/${txn}`);
  };

  return (
    <Modal
      isOpen={Boolean(sale)}
      onClose={onClose}
      size="lg"
      title={
        <span className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-green-50 text-success">
            <CheckCircle2 size={18} />
          </span>
          <span>Sale Confirmed</span>
        </span>
      }
      footer={
        <>
          <Button
            variant="secondary"
            icon={<Printer />}
            onClick={handleOpenReceipt}
          >
            View & Print Receipt
          </Button>
          <Button variant="primary" onClick={onClose}>
            Start New Sale
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Transaction Header Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-success/25 bg-green-50 p-4">
          <div>
            <p className="text-[12px] font-medium text-success-strong">
              Transaction Number
            </p>
            <p className="mt-0.5 text-[18px] font-bold text-body-text">
              {sale.transactionNumber}
            </p>
            <p className="text-[12px] text-muted">
              Invoice: {sale.invoiceId} • {sale.timestamp}
            </p>
          </div>
          <StatusBadge status="paid" label="Payment Recorded" />
        </div>

        {/* Customer & Prescription Meta */}
        <div className="grid grid-cols-1 gap-3 rounded-[10px] border border-divider bg-app-background p-4 sm:grid-cols-3">
          <div className="flex items-start gap-2">
            <UserRound size={16} className="mt-0.5 text-primary" />
            <div>
              <p className="text-[12px] text-muted">Customer</p>
              <p className="text-[13px] font-semibold text-body-text">
                {sale.customerName}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <FileText size={16} className="mt-0.5 text-primary" />
            <div>
              <p className="text-[12px] text-muted">Linked Prescription</p>
              <p className="text-[13px] font-semibold text-body-text">
                {sale.prescriptionReference || "None (OTC Sale)"}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Receipt size={16} className="mt-0.5 text-primary" />
            <div>
              <p className="text-[12px] text-muted">Payment Method</p>
              <p className="text-[13px] font-semibold text-body-text">
                {sale.paymentMethod}
                {sale.paymentReference ? ` (${sale.paymentReference})` : ""}
              </p>
            </div>
          </div>
        </div>

        {/* Sold Items */}
        <div className="overflow-hidden rounded-[10px] border border-divider">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="bg-table-header text-[12px] font-semibold text-body-text">
              <tr>
                <th className="px-4 py-2.5">Medicine</th>
                <th className="px-4 py-2.5 text-center">Qty</th>
                <th className="px-4 py-2.5 text-right">Unit Price</th>
                <th className="px-4 py-2.5 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider bg-white">
              {sale.items.map((item) => (
                <tr key={item.medicineId}>
                  <td className="px-4 py-2.5 font-medium text-body-text">
                    {item.name}
                  </td>
                  <td className="px-4 py-2.5 text-center">{item.quantity}</td>
                  <td className="px-4 py-2.5 text-right">
                    {formatCurrency(item.unitPrice)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium text-body-text">
                    {formatCurrency(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Payment Totals */}
        <div className="space-y-2 rounded-[10px] border border-divider bg-app-background p-4 text-[14px]">
          <div className="flex justify-between text-muted">
            <span>Subtotal</span>
            <span>{formatCurrency(sale.subtotal)}</span>
          </div>
          <div className="flex justify-between text-muted">
            <span>Discount</span>
            <span>- {formatCurrency(sale.discountAmount)}</span>
          </div>
          <div className="flex justify-between border-t border-divider pt-2 text-[16px] font-semibold text-body-text">
            <span>Total Amount</span>
            <span className="text-primary">
              {formatCurrency(sale.totalAmount)}
            </span>
          </div>
          <div className="flex justify-between text-body-text">
            <span>Amount Paid ({sale.paymentMethod})</span>
            <span className="font-medium">
              {formatCurrency(sale.amountPaid)}
            </span>
          </div>
          <div className="flex justify-between font-semibold text-success">
            <span>Balance / Change</span>
            <span>{formatCurrency(sale.balance)}</span>
          </div>
        </div>
      </div>
    </Modal>
  );
}
