import { useMemo, useState } from "react";
import { PharmacyInventoryBadge, PharmacyInventoryPageIntro, PharmacyInventoryPanel, PharmacyInventoryStatCards, PharmacyInventoryTable } from "../components/PharmacyInventoryUI.jsx";
import { getBatchStatus, numberStats } from "../PharmacyInventoryData.js";
import SearchBar from "../../../components/common/SearchBar";
import Select from "../../../components/common/Select";
import ActionButton from "../../../components/common/ActionButton";

function daysUntil(date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((new Date(`${date}T00:00:00`) - today) / 86400000);
}

export default function PharmacyInventoryExpiryMonitoringPage({ data, onDialog, initialStatus = "" }) {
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
    { key: "number", label: "BATCH NUMBER", render: (row) => <strong className="font-mono text-xs font-medium text-body-text">{row.number}</strong> },
    { key: "medicine", label: "MEDICINE", render: (row) => <strong>{row.medicine}</strong> },
    { key: "supplier", label: "SUPPLIER" },
    { key: "manufactured", label: "MFG DATE" },
    { key: "expiry", label: "EXPIRY DATE" },
    { key: "remaining", label: "EXPIRY STATUS", render: (row) => row.status === "Removed" ? <span className="text-muted">Removed from stock</span> : row.status === "Expired" ? <span className="font-medium text-danger">Expired {Math.abs(daysUntil(row.expiry))} days ago</span> : <span>{daysUntil(row.expiry)} days left</span> },
    { key: "quantity", label: "QUANTITY", render: (row) => Number(row.quantity).toLocaleString() },
    { key: "status", label: "STATUS", render: (row) => <PharmacyInventoryBadge>{row.status}</PharmacyInventoryBadge> },
    { key: "actions", label: "ACTIONS", render: (row) => <span className="flex w-max items-center gap-1"><ActionButton action="view" label={`View batch ${row.number}`} onClick={() => onDialog("batchDetails", row)} />{row.status === "Expired" && Number(row.quantity) > 0 && <ActionButton action="remove" label={`Remove expired stock from batch ${row.number}`} onClick={() => onDialog("removeExpired", row)} />}</span> },
  ];

  return (
    <>
      <PharmacyInventoryPageIntro title="Expiry Monitoring" subtitle={`Review approaching expiry, expired batches, and removal history. Alert window: ${data.settings.expiryAlertDays} days.`} />
      <PharmacyInventoryStatCards stats={stats} />
      <PharmacyInventoryPanel className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-divider p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBar className="max-w-lg" value={search} onChange={setSearch} placeholder="Search batch, medicine, supplier..." label="Search batches" />
          <Select className="sm:w-56" value={status} onChange={setStatus} options={[{ value: "", label: "All Expiry Statuses" }, "Active", "Near Expiry", "Expired", "Removed"]} aria-label="Filter batches by expiry status" />
        </div>
        <PharmacyInventoryTable columns={columns} rows={rows} emptyText="No batches match this expiry filter." />
      </PharmacyInventoryPanel>
    </>
  );
}


