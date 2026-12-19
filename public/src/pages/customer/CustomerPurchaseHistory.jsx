import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, ClipboardList, Eye, WalletCards } from "lucide-react";
import ActionButton from "../../components/common/ActionButton";
import Button from "../../components/common/Button";
import DatePicker from "../../components/common/DatePicker";
import EmptyState from "../../components/common/EmptyState";
import { Modal } from "../../components/common/Overlays";
import Pagination from "../../components/common/Pagination";
import SearchBar from "../../components/common/SearchBar";
import Select from "../../components/common/Select";
import StatusBadge from "../../components/common/StatusBadge";
import Table from "../../components/common/Table";
import { useAuth } from "../../context/PharmacyAuthContext";
import { useOdithaPharmacy } from "../../hooks/useOdithaPharmacy";

const PAGE_SIZE = 6;
const currency = new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", minimumFractionDigits: 2 });
const DEMO_PURCHASES = [
  { invoiceId: "DEMO-2026-012", date: "2026-12-09", itemsCount: 2, totalAmount: 850, paymentMethod: "Card", paymentStatus: "Paid" },
  { invoiceId: "DEMO-2026-011", date: "2026-12-01", itemsCount: 2, totalAmount: 500, paymentMethod: "Cash", paymentStatus: "Paid" },
  { invoiceId: "DEMO-2026-010", date: "2026-11-24", itemsCount: 3, totalAmount: 920, paymentMethod: "Cash", paymentStatus: "Partially Paid" },
  { invoiceId: "DEMO-2026-009", date: "2026-11-18", itemsCount: 1, totalAmount: 300, paymentMethod: "Card", paymentStatus: "Refunded" },
];

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

function SummaryCard({ label, value, note, icon: Icon, tone = "blue" }) {
  const toneStyles = tone === "green" ? "bg-green-100 text-success" : tone === "slate" ? "bg-table-header text-muted" : "bg-primary-light text-primary";
  return (
    <article className="rounded-xl border border-divider bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3"><p className="text-sm text-muted">{label}</p><span className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg ${toneStyles}`}><Icon size={18} /></span></div>
      <p className="mt-3 text-2xl font-semibold text-body-text">{value}</p><p className="mt-1 text-xs text-muted">{note}</p>
    </article>
  );
}

export default function CustomerPurchaseHistory() {
  const { user } = useAuth();
  const { customers } = useOdithaPharmacy();
  const [query, setQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [method, setMethod] = useState("all");
  const [page, setPage] = useState(1);
  const [activePurchase, setActivePurchase] = useState(null);

  // The auth session must carry a customerId explicitly before customer-owned history can be shown.
  const customer = useMemo(
    () => user?.customerId ? customers.find((item) => item.id === user.customerId) : null,
    [customers, user?.customerId],
  );
  const usingDemoPurchases = !customer && user?.role === "customer";
  const purchases = customer ? customer.purchaseHistory || [] : usingDemoPurchases ? DEMO_PURCHASES : [];
  const paymentMethods = useMemo(() => [...new Set(purchases.map((purchase) => purchase.paymentMethod).filter(Boolean))], [purchases]);
  const filteredPurchases = useMemo(() => purchases.filter((purchase) => {
    const matchesQuery = !query.trim() || purchase.invoiceId?.toLowerCase().includes(query.trim().toLowerCase());
    const matchesStart = !startDate || purchase.date >= startDate;
    const matchesEnd = !endDate || purchase.date <= endDate;
    const matchesMethod = method === "all" || purchase.paymentMethod === method;
    return matchesQuery && matchesStart && matchesEnd && matchesMethod;
  }), [purchases, query, startDate, endDate, method]);
  const totalAmount = purchases.reduce((sum, purchase) => sum + (Number(purchase.totalAmount) || 0), 0);
  const latestPurchase = purchases.reduce((latest, purchase) => !latest || purchase.date > latest ? purchase.date : latest, "");
  const pageCount = Math.ceil(filteredPurchases.length / PAGE_SIZE);
  const pageItems = filteredPurchases.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function clearFilters() {
    setQuery(""); setStartDate(""); setEndDate(""); setMethod("all"); setPage(1);
  }

  const columns = [
    { key: "invoiceId", label: "Receipt Number", cellClassName: "font-medium" },
    { key: "date", label: "Purchase Date", render: (purchase) => formatDate(purchase.date) },
    { key: "itemsCount", label: "Items", render: (purchase) => `${purchase.itemsCount} ${purchase.itemsCount === 1 ? "Item" : "Items"}` },
    { key: "totalAmount", label: "Total Amount", render: (purchase) => currency.format(Number(purchase.totalAmount) || 0) },
    { key: "paymentMethod", label: "Payment Method", render: (purchase) => purchase.paymentMethod || "Not recorded" },
    { key: "status", label: "Payment Status", render: (purchase) => {
      const status = purchase.paymentStatus;
      const variant = status === "Paid" ? "success" : status === "Partially Paid" ? "warning" : status === "Refunded" ? "error" : "neutral";
      return <StatusBadge status={variant} showDot={false}>{status || "Not recorded"}</StatusBadge>;
    } },
    { key: "actions", label: "Actions", align: "right", render: (purchase) => <div className="flex justify-end"><ActionButton action="view" label={`View receipt ${purchase.invoiceId}`} onClick={() => setActivePurchase(purchase)} /></div> },
  ];

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <nav aria-label="Breadcrumb" className="mb-2 text-xs text-muted"><Link to="/customer" className="hover:text-primary">Home</Link><span className="px-2">/</span><span className="text-body-text">Purchase History</span></nav>
          <h1 className="text-main-heading font-semibold text-body-text">Purchase History</h1>
          <p className="mt-1 text-sm text-muted">View your previous in-store pharmacy purchase records.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-divider bg-white px-3 py-1 text-xs text-muted sm:self-auto"><ClipboardList size={14} className="text-primary" />In-store pharmacy purchases only</span>
      </div>

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard label="Total Purchases" value={purchases.length} note={usingDemoPurchases ? "Sample demo transactions" : "Recorded counter transactions"} icon={ClipboardList} />
        <SummaryCard label="Total Amount Spent" value={currency.format(totalAmount)} note={usingDemoPurchases ? "Total for demo records" : "Cumulative recorded purchases"} icon={WalletCards} tone="green" />
        <SummaryCard label="Last Purchase" value={latestPurchase ? formatDate(latestPurchase) : "—"} note={usingDemoPurchases ? "Latest date in demo data" : "Most recent pharmacy visit"} icon={CalendarDays} tone="slate" />
      </div>

      <section className="mb-5 grid gap-3 rounded-xl border border-divider bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(190px,1.4fr)_repeat(2,minmax(145px,1fr))_minmax(160px,1fr)_auto] lg:items-end" aria-label="Purchase filters">
        <div className="min-w-0"><label className="mb-1.5 block text-xs font-medium text-body-text">Search</label><SearchBar value={query} onChange={(value) => { setQuery(value); setPage(1); }} placeholder="Search by receipt number..." label="Search by receipt number" /></div>
        <DatePicker label="Start Date" value={startDate} onChange={(value) => { setStartDate(value); setPage(1); }} />
        <DatePicker label="End Date" value={endDate} min={startDate || undefined} onChange={(value) => { setEndDate(value); setPage(1); }} />
        <Select label="Payment Method" value={method} onChange={(value) => { setMethod(value); setPage(1); }} options={[{ value: "all", label: "All Methods" }, ...paymentMethods.map((value) => ({ value, label: value }))]} />
        <Button variant="secondary" className="w-full sm:col-span-2 lg:col-span-1" onClick={clearFilters}>Clear Filters</Button>
      </section>

      <section className="rounded-xl border border-divider bg-white p-4 shadow-sm sm:p-5" aria-label="Purchase records">
        {usingDemoPurchases && <p className="mb-4 rounded-lg border border-primary/20 bg-primary-light/50 px-3 py-2 text-xs leading-5 text-body-text">Demo data: these sample purchases are for interface preview only and are not retrieved from a backend.</p>}
        {!customer ? (
          usingDemoPurchases ? <>
            <Table columns={columns} data={pageItems} rowKey="invoiceId" className="rounded-lg" />
            <Pagination currentPage={page} totalPages={pageCount} totalItems={filteredPurchases.length} itemsPerPage={PAGE_SIZE} onPageChange={setPage} className="mt-1" />
          </> : <EmptyState title="Purchase history is not linked yet" description="Your account is not linked to a customer record, so no purchase records can be safely displayed. Contact the pharmacy to connect your account." icon={<Eye />} />
        ) : filteredPurchases.length === 0 ? (
          <EmptyState variant={purchases.length ? "no-results" : "no-data"} title={purchases.length ? "No matching purchases" : "No purchase records yet"} description={purchases.length ? "Try changing your search or filters." : "Your in-store purchase records will appear here when available."} action={purchases.length ? <Button variant="secondary" onClick={clearFilters}>Clear Filters</Button> : null} />
        ) : (
          <>
            <Table columns={columns} data={pageItems} rowKey="invoiceId" className="rounded-lg" />
            <Pagination currentPage={page} totalPages={pageCount} totalItems={filteredPurchases.length} itemsPerPage={PAGE_SIZE} onPageChange={setPage} className="mt-1" />
          </>
        )}
      </section>

      <Modal isOpen={Boolean(activePurchase)} onClose={() => setActivePurchase(null)} title="Purchase Details" footer={<Button variant="secondary" onClick={() => setActivePurchase(null)}>Close</Button>}>
        {activePurchase && <dl className="grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-muted">Receipt Number</dt><dd className="mt-1 font-medium text-body-text">{activePurchase.invoiceId}</dd></div><div><dt className="text-muted">Purchase Date</dt><dd className="mt-1 font-medium text-body-text">{formatDate(activePurchase.date)}</dd></div><div><dt className="text-muted">Items</dt><dd className="mt-1 font-medium text-body-text">{activePurchase.itemsCount}</dd></div><div><dt className="text-muted">Total Amount</dt><dd className="mt-1 font-medium text-body-text">{currency.format(Number(activePurchase.totalAmount) || 0)}</dd></div><div><dt className="text-muted">Payment Method</dt><dd className="mt-1 font-medium text-body-text">{activePurchase.paymentMethod || "Not recorded"}</dd></div><div><dt className="text-muted">Payment Status</dt><dd className="mt-1 text-muted">{activePurchase.paymentStatus || "Not included in this record."}</dd></div></dl>}
      </Modal>
    </main>
  );
}
