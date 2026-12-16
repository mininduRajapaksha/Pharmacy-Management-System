import { useState } from "react";
import { ChevronRight, ClipboardList, Eye, Pencil, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Badge, Button, PageIntro, Panel, StatCards, Table } from "../components/InventoryUI.jsx";
import { getBatchStatus, numberStats } from "../inventoryData.js";

export function BatchOverviewPage({ data, onDialog, initialFilter = "" }) {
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
      <PageIntro
        title="Batch Overview"
        subtitle="Monitor individual medicine batches, manufacturing dates, and expiry readiness across all stock."
        actions={<><Button variant="secondary" icon={Eye} onClick={() => navigate("/expiry-monitoring")}>Expiry Monitoring</Button><Button variant="secondary" icon={ClipboardList} onClick={() => setShowAll(!showAll)}>{showAll ? "Recently Added" : "View All Batches"}</Button><Button icon={Plus} onClick={() => onDialog("batch")}>Register New Batch</Button></>}
      />
      <StatCards stats={batchStats} />
      <div className="overview-grid">
        <Panel title="Batch Health & Expiry Distribution" subtitle="Proportion of active, near-expiry (30/60 days), and expired batches">
          <div className="distribution">
            <div className="distribution-bar">
              <span style={{ flex: counts.active }} />
              <i style={{ flex: counts.nearExpiry }} />
              <b style={{ flex: counts.expired }} />
              {!activeTotal && <span className="distribution-empty" />}
            </div>
            <div className="distribution-legend">
              <button type="button" aria-pressed={batchStatus === "Active"} onClick={() => setBatchStatus(batchStatus === "Active" ? "" : "Active")}><i className="green-dot" /> Active Stock <strong>{counts.active}</strong></button>
              <button type="button" aria-pressed={batchStatus === "Near Expiry"} onClick={() => setBatchStatus(batchStatus === "Near Expiry" ? "" : "Near Expiry")}><i className="orange-dot" /> Near Expiry <strong>{counts.nearExpiry}</strong></button>
              <button type="button" aria-pressed={batchStatus === "Expired"} onClick={() => setBatchStatus(batchStatus === "Expired" ? "" : "Expired")}><i className="red-dot" /> Expired <strong>{counts.expired}</strong></button>
            </div>
          </div>
        </Panel>
        <Panel title="Immediate Attention" action={<span className="critical-pill">Critical</span>} className="attention-panel">
          <p className="attention-copy">{counts.expired} expired batches require review and {counts.nearExpiry} batches are within the configured {data.settings.expiryAlertDays}-day expiry window.</p>
          <button className="attention-link" type="button" onClick={() => navigate("/expiry-monitoring?status=Expired")}>Review Expired Stock ({counts.expired})<ChevronRight size={14} /></button>
          <button className="attention-link link-orange" type="button" onClick={() => navigate("/expiry-monitoring?status=Near%20Expiry")}>View Near-Expiry List ({counts.nearExpiry})<ChevronRight size={14} /></button>
        </Panel>
      </div>
      <Panel title={batchStatus ? `${batchStatus} Batches` : showAll ? "All Medicine Batches" : "Recently Registered Batches"} action={<button className="link-button" type="button" onClick={() => setShowAll(!showAll)}>{showAll ? "Show recent batches" : "View all batches"}</button>}>
        <Table columns={[
          { key: "number", label: "BATCH NUMBER", render: (row) => <strong className="mono">{row.number}</strong> },
          { key: "medicine", label: "MEDICINE NAME", render: (row) => <strong>{row.medicine}</strong> },
          { key: "manufactured", label: "MFG DATE" },
          { key: "expiry", label: "EXPIRY DATE" },
          { key: "purchasePrice", label: "PURCHASE PRICE", render: (row) => `LKR ${Number(row.purchasePrice).toFixed(2)}` },
          { key: "quantity", label: "QUANTITY", render: (row) => Number(row.quantity).toLocaleString() },
          { key: "status", label: "STATUS", render: (row) => <Badge>{row.status}</Badge> },
          { key: "actions", label: "ACTIONS", render: (row) => <span className="row-actions"><button title="View batch" aria-label={`View ${row.number}`} type="button" onClick={() => onDialog("batchDetails", row)}><Eye size={14} /></button>{row.status !== "Removed" && <button title="Edit batch" aria-label={`Edit ${row.number}`} type="button" onClick={() => onDialog("editBatch", row)}><Pencil size={14} /></button>}</span> },
        ]} rows={filteredBatches} emptyText="No batches match this expiry status." />
      </Panel>
    </>
  );
}
export default BatchOverviewPage;
