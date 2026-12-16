import { useMemo, useState } from "react";
import { Eye, Search, X } from "lucide-react";
import { Badge, Button, PageIntro, Panel, StatCards, Table } from "../components/InventoryUI.jsx";
import { getBatchStatus, numberStats } from "../inventoryData.js";

function daysUntil(date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((new Date(`${date}T00:00:00`) - today) / 86400000);
}

export default function ExpiryMonitoringPage({ data, onDialog, initialStatus = "" }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const batches = useMemo(() => data.batches.map((batch) => ({
    ...batch,
    status: getBatchStatus(batch, data.settings.expiryAlertDays),
  })), [data.batches, data.settings.expiryAlertDays]);
  const rows = batches.filter((batch) =>
    (!status || batch.status === status) &&
    `${batch.number} ${batch.medicine} ${batch.supplier}`.toLowerCase().includes(search.toLowerCase()),
  );
  const count = (batchStatus) => batches.filter((batch) => batch.status === batchStatus).length;
  const stats = numberStats.batches.slice(1).map((stat, index) => ({
    ...stat,
    label: ["Active Batches", "Near-Expiry Batches", "Expired Batches"][index],
    value: count(["Active", "Near Expiry", "Expired"][index]).toLocaleString(),
    note: index === 1 ? `Alert window: ${data.settings.expiryAlertDays} days` : index === 2 ? "Removed batches stay in this register" : "Available for dispensing",
  }));
  const columns = [
    { key: "number", label: "BATCH NUMBER", render: (row) => <strong className="mono">{row.number}</strong> },
    { key: "medicine", label: "MEDICINE", render: (row) => <strong>{row.medicine}</strong> },
    { key: "supplier", label: "SUPPLIER" },
    { key: "manufactured", label: "MFG DATE" },
    { key: "expiry", label: "EXPIRY DATE" },
    { key: "remaining", label: "EXPIRY STATUS", render: (row) => row.status === "Removed" ? <span className="muted-text">Removed from stock</span> : row.status === "Expired" ? <span className="qty-zero">Expired {Math.abs(daysUntil(row.expiry))} days ago</span> : <span>{daysUntil(row.expiry)} days left</span> },
    { key: "quantity", label: "QUANTITY", render: (row) => Number(row.quantity).toLocaleString() },
    { key: "status", label: "STATUS", render: (row) => <Badge>{row.status}</Badge> },
    { key: "actions", label: "ACTIONS", render: (row) => <span className="row-actions"><button title="View batch" aria-label={`View ${row.number}`} type="button" onClick={() => onDialog("batchDetails", row)}><Eye size={14} /></button>{row.status === "Expired" && Number(row.quantity) > 0 && <Button variant="danger" onClick={() => onDialog("removeExpired", row)}>Remove</Button>}</span> },
  ];

  return (
    <>
      <PageIntro title="Expiry Monitoring" subtitle={`Review approaching expiry, expired batches, and removal history. Alert window: ${data.settings.expiryAlertDays} days.`} />
      <StatCards stats={stats} />
      <Panel className="expiry-panel">
        <div className="table-toolbar">
          <label className="search-field"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search batch, medicine, supplier..." /><button type="button" aria-label="Clear search" onClick={() => setSearch("")}><X size={13} /></button></label>
          <select className="filter-select" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter batches by expiry status">
            <option value="">All Expiry Statuses</option>
            <option>Active</option><option>Near Expiry</option><option>Expired</option><option>Removed</option>
          </select>
        </div>
        <Table columns={columns} rows={rows} emptyText="No batches match this expiry filter." />
      </Panel>
    </>
  );
}
