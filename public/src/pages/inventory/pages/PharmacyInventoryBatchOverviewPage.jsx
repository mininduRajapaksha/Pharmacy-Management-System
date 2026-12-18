import { useState } from "react";
import { ChevronRight, ClipboardList, Eye, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PharmacyInventoryBadge, PharmacyInventoryButton, PharmacyInventoryPageIntro, PharmacyInventoryPanel, PharmacyInventoryStatCards, PharmacyInventoryTable } from "../components/PharmacyInventoryUI.jsx";
import { getBatchStatus, numberStats } from "../PharmacyInventoryData.js";
import ActionButton from "../../../components/common/ActionButton";

export function PharmacyInventoryBatchOverviewPage({ data, onDialog, initialFilter = "" }) {
  const navigate = useNavigate();
  const [showAll, setShowAll] = useState(false);
  const [batchStatus, setBatchStatus] = useState(initialFilter);
  const batchList = data.batches.map((batch) => ({ ...batch, status: getBatchStatus(batch, data.settings.expiryAlertDays) }));
  const filteredBatches = batchList
    .filter((batch) => !batchStatus || batch.status === batchStatus)
    .slice(0, showAll || batchStatus ? undefined : 4);
  const counts = {
    total: data.batches.length,
    active: batchList.filter((batch) => batch.status === "Active").length,
    nearExpiry: batchList.filter((batch) => batch.status === "Near Expiry").length,
    expired: batchList.filter((batch) => batch.status === "Expired").length,
  };
  const batchStats = numberStats.batches.map((stat, index) => ({
    ...stat,
    value: [counts.total, counts.active, counts.nearExpiry, counts.expired][index].toLocaleString(),
    note: ["Registered batches", "Available for dispensing", `Within ${data.settings.expiryAlertDays} days`, "Action required"][index],
  }));
  const activeTotal = counts.active + counts.nearExpiry + counts.expired;
  return (
    <>
      <PharmacyInventoryPageIntro
        title="Batch Overview"
        subtitle="Monitor individual medicine batches, manufacturing dates, and expiry readiness across all stock."
        actions={<><PharmacyInventoryButton variant="secondary" icon={Eye} onClick={() => navigate("/expiry-monitoring")}>Expiry Monitoring</PharmacyInventoryButton><PharmacyInventoryButton variant="secondary" icon={ClipboardList} onClick={() => setShowAll(!showAll)}>{showAll ? "Recently Added" : "View All Batches"}</PharmacyInventoryButton><PharmacyInventoryButton icon={Plus} onClick={() => onDialog("batch")}>Register New Batch</PharmacyInventoryButton></>}
      />
      <PharmacyInventoryStatCards stats={batchStats} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.65fr_.85fr]">
        <PharmacyInventoryPanel title="Batch Health & Expiry Distribution" subtitle="Proportion of active, near-expiry (30/60 days), and expired batches">
          <div className="space-y-4 p-4">
            <svg className="h-3 w-full overflow-hidden rounded-full bg-table-header" viewBox="0 0 100 12" role="img" aria-label={`${counts.active} active, ${counts.nearExpiry} near expiry, ${counts.expired} expired batches`}>
              <rect className="fill-success" x="0" y="0" width={activeTotal ? (counts.active / activeTotal) * 100 : 100} height="12" />
              <rect className="fill-warning" x={activeTotal ? (counts.active / activeTotal) * 100 : 0} y="0" width={activeTotal ? (counts.nearExpiry / activeTotal) * 100 : 0} height="12" />
              <rect className="fill-danger" x={activeTotal ? ((counts.active + counts.nearExpiry) / activeTotal) * 100 : 0} y="0" width={activeTotal ? (counts.expired / activeTotal) * 100 : 0} height="12" />
            </svg>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3 [&_button]:flex [&_button]:items-center [&_button]:gap-2 [&_button]:rounded-md [&_button]:border [&_button]:border-divider [&_button]:bg-app-background [&_button]:px-3 [&_button]:py-2 [&_button]:text-label [&_button]:text-body-text [&_button]:hover:bg-primary-light [&_strong]:ml-auto [&_strong]:font-semibold">
              <button type="button" aria-pressed={batchStatus === "Active"} onClick={() => setBatchStatus(batchStatus === "Active" ? "" : "Active")}><i className="size-2 rounded-full bg-success" /> Active Stock <strong>{counts.active}</strong></button>
              <button type="button" aria-pressed={batchStatus === "Near Expiry"} onClick={() => setBatchStatus(batchStatus === "Near Expiry" ? "" : "Near Expiry")}><i className="size-2 rounded-full bg-warning" /> Near Expiry <strong>{counts.nearExpiry}</strong></button>
              <button type="button" aria-pressed={batchStatus === "Expired"} onClick={() => setBatchStatus(batchStatus === "Expired" ? "" : "Expired")}><i className="size-2 rounded-full bg-danger" /> Expired <strong>{counts.expired}</strong></button>
            </div>
          </div>
        </PharmacyInventoryPanel>
        <PharmacyInventoryPanel title="Immediate Attention" action={<span className="rounded-full bg-danger-light px-2.5 py-1 text-xs font-semibold text-danger">Critical</span>} className="border-warning/30">
          <p className="px-4 pb-3 text-body text-muted">{counts.expired} expired batches require review and {counts.nearExpiry} batches are within the configured {data.settings.expiryAlertDays}-day expiry window.</p>
          <button className="mb-2 flex w-full items-center justify-between gap-2 rounded-md bg-danger-light px-3 py-2 text-sm text-danger hover:bg-danger-hover-light" type="button" onClick={() => navigate("/expiry-monitoring?status=Expired")}>Review Expired Stock ({counts.expired})<ChevronRight size={14} /></button>
          <button className="mb-2 flex w-full items-center justify-between gap-2 rounded-md bg-warning/10 px-3 py-2 text-sm text-warning hover:bg-warning/20" type="button" onClick={() => navigate("/expiry-monitoring?status=Near%20Expiry")}>View Near-Expiry List ({counts.nearExpiry})<ChevronRight size={14} /></button>
        </PharmacyInventoryPanel>
      </div>
      <PharmacyInventoryPanel title={batchStatus ? `${batchStatus} Batches` : showAll ? "All Medicine Batches" : "Recently Registered Batches"} action={<button className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:text-primary-dark hover:underline" type="button" onClick={() => setShowAll(!showAll)}>{showAll ? "Show recent batches" : "View all batches"}</button>}>
        <PharmacyInventoryTable columns={[
          { key: "number", label: "BATCH NUMBER", render: (row) => <strong className="font-mono text-xs font-medium text-body-text">{row.number}</strong> },
          { key: "medicine", label: "MEDICINE NAME", render: (row) => <strong>{row.medicine}</strong> },
          { key: "manufactured", label: "MFG DATE" },
          { key: "expiry", label: "EXPIRY DATE" },
          { key: "purchasePrice", label: "PURCHASE PRICE", render: (row) => `LKR ${Number(row.purchasePrice).toFixed(2)}` },
          { key: "quantity", label: "QUANTITY", render: (row) => Number(row.quantity).toLocaleString() },
          { key: "status", label: "STATUS", render: (row) => <PharmacyInventoryBadge>{row.status}</PharmacyInventoryBadge> },
          { key: "actions", label: "ACTIONS", render: (row) => <span className="flex w-max items-center gap-1"><ActionButton action="view" label={`View batch ${row.number}`} onClick={() => onDialog("batchDetails", row)} />{row.status !== "Removed" && <ActionButton action="edit" label={`Edit batch ${row.number}`} onClick={() => onDialog("editBatch", row)} />}</span> },
        ]} rows={filteredBatches} emptyText="No batches match this expiry status." />
      </PharmacyInventoryPanel>
    </>
  );
}
export default PharmacyInventoryBatchOverviewPage;


