import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, FileText, RotateCcw, Search, X } from "lucide-react";

import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";
import StatusBadge from "../../components/common/StatusBadge";
import { useOdithaPharmacy } from "../../hooks/useOdithaPharmacy";

function formatCurrency(amount) {
  return `LKR ${Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

function getStatusVariant(status) {
  if (status === "Returned") return "neutral";
  if (status === "Partially returned") return "warning";
  return "success";
}

export default function PharmacySalesHistory() {
  const navigate = useNavigate();
  const { sales } = useOdithaPharmacy();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedSale, setSelectedSale] = useState(null);

  const filteredSales = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return sales.filter((sale) => {
      const matchesQuery =
        !normalizedQuery ||
        [
          sale.transactionNumber,
          sale.invoiceId,
          sale.customerName,
          sale.paymentMethod,
        ].some((value) => value?.toLowerCase().includes(normalizedQuery));
      const matchesStatus = status === "All statuses" || sale.status === status;
      return (
        matchesQuery &&
        matchesStatus &&
        (!dateFrom || sale.date >= dateFrom) &&
        (!dateTo || sale.date <= dateTo)
      );
    });
  }, [sales, query, status, dateFrom, dateTo]);

  return (
    <main className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-main-heading font-semibold text-body-text">
            Sales History
          </h1>
          <p className="mt-1 text-body text-muted">
            Search completed transactions, review payment details, and open receipts.
          </p>
        </div>
        <Button
          variant="secondary"
          icon={<RotateCcw />}
          onClick={() => navigate("/returns")}
        >
          Returns
        </Button>
      </header>

      <section className="overflow-hidden rounded-xl border border-divider bg-white shadow-sm">
        <div className="grid gap-3 border-b border-divider p-4 md:grid-cols-2 xl:grid-cols-4">
          <label className="relative md:col-span-2 xl:col-span-1">
            <span className="sr-only">Search sales</span>
            <Search
              aria-hidden="true"
              size={17}
              className="absolute left-3 top-2.5 text-muted"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Transaction, invoice, customer..."
              className="h-10 w-full rounded-lg border border-input-border pl-9 pr-3 text-sm text-body-text outline-none focus:border-primary"
            />
          </label>
          <label>
            <span className="sr-only">Filter sales by status</span>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="h-10 w-full rounded-lg border border-input-border bg-white px-3 text-sm text-body-text outline-none focus:border-primary"
            >
              <option>All statuses</option>
              <option>Completed</option>
              <option>Partially returned</option>
              <option>Returned</option>
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-muted">From date</span>
            <input
              aria-label="Sales from date"
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(event) => setDateFrom(event.target.value)}
              className="h-10 w-full rounded-lg border border-input-border px-3 text-sm text-body-text outline-none focus:border-primary"
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-medium text-muted">To date</span>
            <input
              aria-label="Sales to date"
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(event) => setDateTo(event.target.value)}
              className="h-10 w-full rounded-lg border border-input-border px-3 text-sm text-body-text outline-none focus:border-primary"
            />
          </label>
        </div>

        <div className="flex items-center justify-between px-4 py-3 text-sm text-muted">
          <span>{filteredSales.length} transaction{filteredSales.length === 1 ? "" : "s"}</span>
          <span>{sales.length} total</span>
        </div>

        {filteredSales.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-table-header text-[11px] uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3">Transaction / Invoice</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {filteredSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-app-background">
                    <td className="px-4 py-3">
                      <p className="text-sm font-semibold text-body-text">{sale.transactionNumber}</p>
                      <p className="mt-0.5 text-xs text-muted">{sale.invoiceId}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-body-text">{formatDate(sale.date)}</td>
                    <td className="px-4 py-3 text-sm text-body-text">{sale.customerName}</td>
                    <td className="px-4 py-3 text-sm text-body-text">
                      {sale.items.reduce((sum, item) => sum + item.quantity, 0)}
                    </td>
                    <td className="px-4 py-3 text-sm text-body-text">{sale.paymentMethod}</td>
                    <td className="px-4 py-3 text-right text-sm font-semibold text-body-text">
                      {formatCurrency(sale.totalAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={getStatusVariant(sale.status)} label={sale.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="secondary"
                        icon={<Eye />}
                        aria-label={`View details for ${sale.transactionNumber}`}
                        onClick={() => setSelectedSale(sale)}
                        className="h-9 px-3 text-xs"
                      >
                        Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title={sales.length ? "No sales match these filters" : "No sales recorded yet"}
            description={
              sales.length
                ? "Try changing the search text, status, or date range."
                : "Completed POS transactions will appear here."
            }
          />
        )}
      </section>

      {selectedSale && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedSale(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="sale-details-title"
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-5 shadow-2xl sm:p-7"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="sale-details-title" className="text-xl font-semibold text-body-text">
                  Transaction details
                </h2>
                <p className="mt-1 text-sm text-muted">{selectedSale.transactionNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSale(null)}
                aria-label="Close transaction details"
                className="rounded-md p-1 text-muted hover:bg-app-background hover:text-body-text"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid gap-4 rounded-lg bg-app-background p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div><p className="text-xs text-muted">Invoice</p><p className="mt-1 font-medium text-body-text">{selectedSale.invoiceId}</p></div>
              <div><p className="text-xs text-muted">Date & time</p><p className="mt-1 font-medium text-body-text">{selectedSale.timestamp}</p></div>
              <div><p className="text-xs text-muted">Customer</p><p className="mt-1 font-medium text-body-text">{selectedSale.customerName}</p></div>
              <div><p className="text-xs text-muted">Payment</p><p className="mt-1 font-medium text-body-text">{selectedSale.paymentMethod}</p></div>
              <div><p className="text-xs text-muted">Amount paid</p><p className="mt-1 font-medium text-body-text">{formatCurrency(selectedSale.amountPaid)}</p></div>
              <div><p className="text-xs text-muted">Discount</p><p className="mt-1 font-medium text-body-text">{formatCurrency(selectedSale.discountAmount)}</p></div>
              {selectedSale.paymentReference && (
                <div className="sm:col-span-2"><p className="text-xs text-muted">Payment reference</p><p className="mt-1 font-medium text-body-text">{selectedSale.paymentReference}</p></div>
              )}
            </div>

            <div className="mt-5 overflow-x-auto rounded-lg border border-divider">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-table-header text-xs text-muted">
                  <tr><th className="px-4 py-3">Medicine</th><th className="px-4 py-3 text-center">Qty</th><th className="px-4 py-3 text-right">Unit price</th><th className="px-4 py-3 text-right">Line total</th></tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {selectedSale.items.map((item) => (
                    <tr key={`${selectedSale.id}-${item.medicineId}`}>
                      <td className="px-4 py-3"><p className="font-medium text-body-text">{item.name}</p><p className="text-xs text-muted">{item.code}</p></td>
                      <td className="px-4 py-3 text-center text-body-text">{item.quantity}</td>
                      <td className="px-4 py-3 text-right text-body-text">{formatCurrency(item.unitPrice)}</td>
                      <td className="px-4 py-3 text-right font-medium text-body-text">{formatCurrency(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-divider bg-app-background">
                  <tr><td colSpan="3" className="px-4 py-3 text-right font-semibold text-body-text">Sale total</td><td className="px-4 py-3 text-right font-bold text-primary">{formatCurrency(selectedSale.totalAmount)}</td></tr>
                </tfoot>
              </table>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button variant="secondary" onClick={() => setSelectedSale(null)}>Close</Button>
              <Button
                icon={<FileText />}
                onClick={() => navigate(`/receipt/${selectedSale.transactionNumber}`)}
              >
                Open receipt
              </Button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
