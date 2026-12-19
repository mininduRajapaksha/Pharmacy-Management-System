import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Printer, Download } from "lucide-react";

import { useOdithaPharmacy } from "../../hooks/useOdithaPharmacy";
import Button from "../../components/common/Button";
import Select from "../../components/common/Select";
import StatusBadge from "../../components/common/StatusBadge";
import EmptyState from "../../components/common/EmptyState";
import SalesReceiptCard from "../../features/receipts/SalesReceiptCard";
import { downloadReceiptPdf, printReceipt } from "../../utils/receiptExport";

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

function formatTimeFromTimestamp(timestamp) {
  if (!timestamp) return "—";
  const parts = timestamp.split(" ");
  return parts[1] || "—";
}

export default function PharmacyReceipt() {
  const navigate = useNavigate();
  const { receiptId } = useParams();
  const { sales } = useOdithaPharmacy();

  const activeSale = useMemo(() => {
    if (!sales.length) return null;
    if (!receiptId) return sales[0];

    const matched = sales.find(
      (item) =>
        item.transactionNumber === receiptId ||
        item.invoiceId === receiptId ||
        item.id === receiptId
    );
    return matched || sales[0];
  }, [sales, receiptId]);

  const receiptOptions = useMemo(
    () =>
      sales.map((sale) => ({
        value: sale.transactionNumber,
        label: `${sale.transactionNumber} — ${sale.customerName} (${sale.invoiceId})`,
      })),
    [sales]
  );

  if (!activeSale) {
    return (
      <EmptyState
        title="No receipts available"
        description="Complete a sale in POS to generate and print a pharmacy receipt."
        action={
          <Button icon={<ArrowLeft />} onClick={() => navigate("/pos")}>
            Go to POS
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-main-heading font-semibold text-body-text">
            Bill & Receipt
          </h1>
          <p className="mt-1 text-body text-muted">
            View, print, and download pharmacy sales receipts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            icon={<ArrowLeft />}
            onClick={() => navigate("/pos")}
          >
            Back to POS
          </Button>

          <Button
            variant="secondary"
            icon={<Printer />}
            onClick={() => printReceipt(activeSale)}
          >
            Print Bill
          </Button>

          <Button
            variant="primary"
            icon={<Download />}
            onClick={() => downloadReceiptPdf(activeSale)}
          >
            Download PDF
          </Button>
        </div>
      </div>

      {/* Transaction Summary Strip + Quick Receipt Selector */}
      <div className="rounded-[10px] border border-divider bg-white p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-center">
          <div>
            <p className="text-[12px] font-medium text-muted">Transaction ID</p>
            <p className="mt-1 text-[14px] font-semibold text-body-text">
              {activeSale.transactionNumber}
            </p>
          </div>

          <div>
            <p className="text-[12px] font-medium text-muted">
              Transaction Date
            </p>
            <p className="mt-1 text-[14px] font-medium text-body-text">
              {formatDisplayDate(activeSale.date)}
            </p>
          </div>

          <div>
            <p className="text-[12px] font-medium text-muted">
              Transaction Time
            </p>
            <p className="mt-1 text-[14px] font-medium text-body-text">
              {formatTimeFromTimestamp(activeSale.timestamp)}
            </p>
          </div>

          <div>
            <p className="text-[12px] font-medium text-muted">Invoice No</p>
            <p className="mt-1 text-[14px] font-medium text-body-text">
              {activeSale.invoiceId}
            </p>
          </div>

          <div>
            <p className="text-[12px] font-medium text-muted">Customer</p>
            <p className="mt-1 text-[14px] font-medium text-body-text">
              {activeSale.customerName}
            </p>
          </div>

          <div>
            <p className="text-[12px] font-medium text-muted">Payment Status</p>
            <div className="mt-1">
              <StatusBadge status="paid" label="Paid" />
            </div>
          </div>
        </div>

        {sales.length > 1 && (
          <div className="mt-4 border-t border-divider pt-4 sm:max-w-md">
            <Select
              label="Switch Transaction Receipt"
              options={receiptOptions}
              value={activeSale.transactionNumber}
              onChange={(txn) => navigate(`/receipt/${txn}`)}
            />
          </div>
        )}
      </div>

      {/* Official Sales Receipt Preview */}
      <SalesReceiptCard sale={activeSale} />
    </div>
  );
}
