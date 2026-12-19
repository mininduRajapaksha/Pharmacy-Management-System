import { useMemo, useState } from "react";
import { Check, RotateCcw, Search, X } from "lucide-react";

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

function getReservedQuantity(saleReturns, saleId, medicineId) {
  return saleReturns
    .filter((saleReturn) => saleReturn.saleId === saleId)
    .flatMap((saleReturn) => saleReturn.items)
    .filter((item) => item.medicineId === medicineId)
    .reduce((sum, item) => sum + item.quantity, 0);
}

export default function PharmacyReturns() {
  const { sales, saleReturns, requestSaleReturn, processSaleReturn } =
    useOdithaPharmacy();
  const [saleQuery, setSaleQuery] = useState("");
  const [selectedSaleId, setSelectedSaleId] = useState("");
  const [quantities, setQuantities] = useState({});
  const [reason, setReason] = useState("");
  const [historyQuery, setHistoryQuery] = useState("");
  const [historyStatus, setHistoryStatus] = useState("All statuses");
  const [feedback, setFeedback] = useState(null);
  const [confirmingReturn, setConfirmingReturn] = useState(null);

  const returnableSales = useMemo(
    () =>
      sales.filter((sale) =>
        ["Completed", "Partially returned"].includes(sale.status)
      ),
    [sales]
  );
  const selectedSale = returnableSales.find((sale) => sale.id === selectedSaleId);

  const matchingSales = useMemo(() => {
    const query = saleQuery.trim().toLowerCase();
    return returnableSales.filter((sale) =>
      !query ||
      [sale.transactionNumber, sale.invoiceId, sale.customerName].some((value) =>
        value?.toLowerCase().includes(query)
      )
    );
  }, [returnableSales, saleQuery]);

  const eligibleItems = selectedSale
    ? selectedSale.items
        .map((item) => ({
          ...item,
          remaining:
            item.quantity -
            getReservedQuantity(saleReturns, selectedSale.id, item.medicineId),
        }))
        .filter((item) => item.remaining > 0)
    : [];

  const estimatedRefund = eligibleItems.reduce((sum, item) => {
    const quantity = Number(quantities[item.medicineId]) || 0;
    const discountFactor =
      selectedSale.subtotal > 0
        ? selectedSale.totalAmount / selectedSale.subtotal
        : 1;
    return sum + item.unitPrice * discountFactor * quantity;
  }, 0);

  const filteredReturns = useMemo(() => {
    const query = historyQuery.trim().toLowerCase();
    return saleReturns.filter((saleReturn) => {
      const matchesQuery =
        !query ||
        [
          saleReturn.id,
          saleReturn.transactionNumber,
          saleReturn.invoiceId,
          saleReturn.customerName,
          saleReturn.reason,
        ].some((value) => value?.toLowerCase().includes(query));
      return (
        matchesQuery &&
        (historyStatus === "All statuses" || saleReturn.status === historyStatus)
      );
    });
  }, [saleReturns, historyQuery, historyStatus]);

  const selectSale = (saleId) => {
    setSelectedSaleId(saleId);
    setQuantities({});
    setReason("");
    setFeedback(null);
  };

  const submitReturnRequest = (event) => {
    event.preventDefault();
    const items = Object.entries(quantities)
      .map(([medicineId, quantity]) => ({
        medicineId,
        quantity: Number(quantity),
      }))
      .filter((item) => item.quantity > 0);

    try {
      const newReturn = requestSaleReturn({
        saleId: selectedSaleId,
        items,
        reason,
      });
      setFeedback({
        type: "success",
        message: `Return request ${newReturn.id} created. Review and process the refund from the history below.`,
      });
      setQuantities({});
      setReason("");
      setSaleQuery("");
      setSelectedSaleId("");
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    }
  };

  const confirmRefund = () => {
    if (!confirmingReturn) return;
    try {
      processSaleReturn(confirmingReturn.id);
      setFeedback({
        type: "success",
        message: `Refund for ${confirmingReturn.id} has been processed.`,
      });
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    }
    setConfirmingReturn(null);
  };

  return (
    <main className="space-y-6">
      <header>
        <h1 className="text-main-heading font-semibold text-body-text">
          Returns & Refunds
        </h1>
        <p className="mt-1 text-body text-muted">
          Find a completed sale, record returned quantities and reason, then process its refund.
        </p>
      </header>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-green-200 bg-green-50 text-green-800"
          }`}
        >
          <p>{feedback.message}</p>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setFeedback(null)}
            className="shrink-0 rounded p-0.5 hover:bg-white/70"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <section className="rounded-xl border border-divider bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-body-text">Create return request</h2>
          <p className="mt-1 text-sm text-muted">
            Previously requested quantities are reserved so an item cannot be returned twice.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label>
            <span className="mb-1.5 block text-sm font-medium text-body-text">
              Search completed sale
            </span>
            <div className="relative">
              <Search
                aria-hidden="true"
                size={17}
                className="absolute left-3 top-3 text-muted"
              />
              <input
                value={saleQuery}
                onChange={(event) => setSaleQuery(event.target.value)}
                placeholder="Transaction, invoice, or customer"
                className="h-10 w-full rounded-lg border border-input-border pl-9 pr-3 text-sm outline-none focus:border-primary"
              />
            </div>
          </label>
          <label>
            <span className="mb-1.5 block text-sm font-medium text-body-text">
              Select transaction
            </span>
            <select
              value={selectedSaleId}
              onChange={(event) => selectSale(event.target.value)}
              className="h-10 w-full rounded-lg border border-input-border bg-white px-3 text-sm text-body-text outline-none focus:border-primary"
            >
              <option value="">Choose a completed sale</option>
              {matchingSales.map((sale) => (
                <option key={sale.id} value={sale.id}>
                  {sale.transactionNumber} — {sale.customerName} — {formatCurrency(sale.totalAmount)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {selectedSale && (
          <form onSubmit={submitReturnRequest} className="mt-5">
            <div className="mb-4 grid gap-3 rounded-lg bg-app-background p-4 text-sm sm:grid-cols-3">
              <div><p className="text-xs text-muted">Invoice</p><p className="mt-1 font-medium text-body-text">{selectedSale.invoiceId}</p></div>
              <div><p className="text-xs text-muted">Customer</p><p className="mt-1 font-medium text-body-text">{selectedSale.customerName}</p></div>
              <div><p className="text-xs text-muted">Sale total</p><p className="mt-1 font-medium text-body-text">{formatCurrency(selectedSale.totalAmount)}</p></div>
            </div>

            {eligibleItems.length ? (
              <div className="overflow-x-auto rounded-lg border border-divider">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-table-header text-xs text-muted">
                    <tr>
                      <th className="px-4 py-3">Medicine</th>
                      <th className="px-4 py-3 text-center">Sold</th>
                      <th className="px-4 py-3 text-center">Available to return</th>
                      <th className="px-4 py-3 text-right">Unit refund</th>
                      <th className="w-36 px-4 py-3">Return quantity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-divider">
                    {eligibleItems.map((item) => {
                      const discountFactor =
                        selectedSale.subtotal > 0
                          ? selectedSale.totalAmount / selectedSale.subtotal
                          : 1;
                      return (
                        <tr key={item.medicineId}>
                          <td className="px-4 py-3 font-medium text-body-text">{item.name}</td>
                          <td className="px-4 py-3 text-center text-body-text">{item.quantity}</td>
                          <td className="px-4 py-3 text-center text-body-text">{item.remaining}</td>
                          <td className="px-4 py-3 text-right text-body-text">
                            {formatCurrency(item.unitPrice * discountFactor)}
                          </td>
                          <td className="px-4 py-3">
                            <input
                              aria-label={`Return quantity for ${item.name}`}
                              type="number"
                              min="0"
                              max={item.remaining}
                              step="1"
                              value={quantities[item.medicineId] ?? ""}
                              onChange={(event) =>
                                setQuantities((prev) => ({
                                  ...prev,
                                  [item.medicineId]: event.target.value,
                                }))
                              }
                              className="h-9 w-full rounded-md border border-input-border px-2 text-sm outline-none focus:border-primary"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="border-t border-divider bg-app-background">
                    <tr>
                      <td colSpan="4" className="px-4 py-3 text-right font-semibold text-body-text">
                        Estimated refund
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-primary">
                        {formatCurrency(estimatedRefund)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : (
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                All items from this sale are already included in return requests.
              </p>
            )}

            <label className="mt-4 block">
              <span className="mb-1.5 block text-sm font-medium text-body-text">
                Return reason
              </span>
              <textarea
                required
                minLength={3}
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Describe why the customer is returning the item(s)"
                rows={3}
                className="w-full resize-y rounded-lg border border-input-border px-3 py-2.5 text-sm text-body-text outline-none focus:border-primary"
              />
            </label>
            <div className="mt-4 flex justify-end">
              <Button
                type="submit"
                icon={<RotateCcw />}
                disabled={
                  !eligibleItems.some(
                    (item) => Number(quantities[item.medicineId]) > 0
                  ) || !reason.trim()
                }
              >
                Submit return request
              </Button>
            </div>
          </form>
        )}
        {!selectedSale && !matchingSales.length && (
          <p className="mt-4 text-sm text-muted">
            No completed or partially returned sales match your search.
          </p>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-divider bg-white shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-divider p-5">
          <div>
            <h2 className="text-lg font-semibold text-body-text">Return history</h2>
            <p className="mt-1 text-sm text-muted">
              {filteredReturns.length} request{filteredReturns.length === 1 ? "" : "s"} shown
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <label className="relative sm:w-72">
              <span className="sr-only">Search return history</span>
              <Search
                aria-hidden="true"
                size={16}
                className="absolute left-3 top-2.5 text-muted"
              />
              <input
                value={historyQuery}
                onChange={(event) => setHistoryQuery(event.target.value)}
                placeholder="Search return, sale, customer..."
                className="h-9 w-full rounded-lg border border-input-border pl-9 pr-3 text-sm outline-none focus:border-primary"
              />
            </label>
            <label>
              <span className="sr-only">Filter return history by status</span>
              <select
                value={historyStatus}
                onChange={(event) => setHistoryStatus(event.target.value)}
                className="h-9 w-full rounded-lg border border-input-border bg-white px-3 text-sm text-body-text sm:w-40"
              >
                <option>All statuses</option>
                <option>Pending</option>
                <option>Refunded</option>
              </select>
            </label>
          </div>
        </div>

        {filteredReturns.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-table-header text-[11px] uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3">Return / Sale</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items & quantities</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3 text-right">Refund</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {filteredReturns.map((saleReturn) => (
                  <tr key={saleReturn.id} className="align-top hover:bg-app-background">
                    <td className="px-4 py-4">
                      <p className="text-sm font-semibold text-body-text">{saleReturn.id}</p>
                      <p className="mt-0.5 text-xs text-muted">{saleReturn.transactionNumber}</p>
                    </td>
                    <td className="px-4 py-4 text-sm text-body-text">{formatDate(saleReturn.date)}</td>
                    <td className="px-4 py-4 text-sm text-body-text">{saleReturn.customerName}</td>
                    <td className="px-4 py-4 text-sm text-body-text">
                      {saleReturn.items.map((item) => (
                        <p key={item.medicineId}>{item.name} × {item.quantity}</p>
                      ))}
                    </td>
                    <td className="max-w-56 px-4 py-4 text-sm text-muted">{saleReturn.reason}</td>
                    <td className="px-4 py-4 text-right text-sm font-semibold text-body-text">
                      {formatCurrency(saleReturn.refundAmount)}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge
                        status={saleReturn.status === "Refunded" ? "success" : "pending"}
                        label={saleReturn.status}
                      />
                      {saleReturn.processedAt && (
                        <p className="mt-1 text-[11px] text-muted">{saleReturn.processedAt}</p>
                      )}
                    </td>
                    <td className="px-4 py-4 text-right">
                      {saleReturn.status === "Pending" ? (
                        <Button
                          icon={<Check />}
                          onClick={() => setConfirmingReturn(saleReturn)}
                          className="h-9 px-3 text-xs"
                        >
                          Process refund
                        </Button>
                      ) : (
                        <span className="text-xs text-muted">Processed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title={saleReturns.length ? "No returns match these filters" : "No returns recorded yet"}
            description={
              saleReturns.length
                ? "Try another search or status filter."
                : "Submit a return request above to begin the return history."
            }
          />
        )}
      </section>

      {confirmingReturn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="refund-confirm-title"
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
          >
            <h2 id="refund-confirm-title" className="text-lg font-semibold text-body-text">
              Confirm refund
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Process {formatCurrency(confirmingReturn.refundAmount)} for return{" "}
              <span className="font-semibold text-body-text">{confirmingReturn.id}</span>
              ? The request will be marked as refunded.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmingReturn(null)}>
                Cancel
              </Button>
              <Button icon={<Check />} onClick={confirmRefund}>
                Confirm refund
              </Button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
