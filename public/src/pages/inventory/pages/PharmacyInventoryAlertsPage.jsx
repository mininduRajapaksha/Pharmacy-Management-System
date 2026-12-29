import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { PharmacyInventoryBadge, PharmacyInventoryButton, PharmacyInventoryPageIntro, PharmacyInventoryPanel, PharmacyInventoryStatCards } from "../components/PharmacyInventoryUI.jsx";
import { getBatchStatus, numberStats } from "../PharmacyInventoryData.js";
import Select from "../../../components/common/Select";

function AlertRow({ alert, onAction, actionType }) {
  return (
    <div className="flex min-h-16 flex-col gap-3 border-b border-divider p-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1 [&_p]:mt-1 [&_p]:text-sm [&_p]:text-muted [&_strong]:font-medium [&_strong]:text-body-text">
        <div><strong>{alert.medicine}</strong><PharmacyInventoryBadge>{alert.status}</PharmacyInventoryBadge></div>
        <p>{alert.code || alert.batch} <span>•</span> {alert.detail}</p>
      </div>
      <PharmacyInventoryButton variant={alert.action === "Create PO" ? "primary" : alert.action === "Remove Stock" ? "danger" : "secondary"} onClick={() => onAction(actionType, alert)}>{alert.action}</PharmacyInventoryButton>
    </div>
  );
}

export function PharmacyInventoryAlertsPage({ data, onDialog, search }) {
  const [filter, setFilter] = useState("All Alerts");
  const stockAlerts = data.alerts
    .filter((alert) => alert.type === "LOW_STOCK")
    .map((alert) => ({
      ...alert,
      detail: `${alert.quantity.toLocaleString()} units remaining (Min: ${alert.minimum})`,
      stockStatus: alert.quantity === 0 ? "Out of Stock" : "Low Stock",
      status: alert.quantity === 0 ? "Out of Stock" : "Low Stock",
      action: alert.quantity === 0 ? "Create PO" : "View Alert",
    }));
  const expiryAlertItems = data.batches
    .map((batch) => ({ ...batch, status: getBatchStatus(batch, data.settings.expiryAlertDays) }))
    .filter((batch) =>
      batch.status === "Expired"
        ? Number(batch.quantity) > 0
        : data.alerts.some(
            (alert) =>
              alert.type === "APPROACHING_EXPIRY" &&
              alert.batch === batch.number
          )
    )
    .map((batch) => ({
      number: batch.number,
      medicine: batch.medicine,
      batch: batch.number,
      quantity: batch.quantity,
      detail: batch.status === "Expired" ? `Expired ${batch.expiry} · ${batch.quantity} units` : `Expires ${batch.expiry} · ${batch.quantity} units`,
      status: batch.status,
      action: batch.status === "Expired" ? "Remove Stock" : "View Alert",
    }));
  const matchesSearch = (item) => `${item.medicine} ${item.code || item.batch} ${item.detail}`.toLowerCase().includes(search.toLowerCase());
  const lowAlerts = stockAlerts.filter(matchesSearch).filter((item) =>
    filter === "All Alerts" || filter === "Low Stock" && item.status === "Low Stock" || filter === "Out of Stock" && item.status === "Out of Stock",
  );
  const expiryAlerts = expiryAlertItems.filter(matchesSearch).filter((item) =>
    filter === "All Alerts" || filter === "Near Expiry" && item.status === "Near Expiry" || filter === "Expired" && item.status === "Expired",
  );
  const alertStats = numberStats.alerts.map((stat, index) => {
    const nearCount = expiryAlertItems.filter((item) => item.status === "Near Expiry").length;
    const expiredCount = expiryAlertItems.filter((item) => item.status === "Expired").length;
    const outCount = stockAlerts.filter((item) => item.status === "Out of Stock").length;
    const lowCount = stockAlerts.filter((item) => item.status === "Low Stock").length;
    return {
      ...stat,
      value: [stockAlerts.length + expiryAlertItems.length, lowCount, outCount, nearCount, expiredCount][index].toLocaleString(),
    };
  });

  function handleAlertAction(action, alert) {
    if (alert.action === "Remove Stock") {
      onDialog("removeExpired", alert);
    } else if (alert.action === "Create PO") {
      onDialog("purchase");
    } else {
      onDialog("alertDetails", alert);
    }
  }

  return (
    <>
      <PharmacyInventoryPageIntro title="Low-Stock & Expiry Alerts" subtitle="Actionable alerts for out-of-stock SKUs, low-stock thresholds, near-expiry warnings, and expired batches." actions={<PharmacyInventoryButton variant="secondary" icon={SlidersHorizontal} onClick={() => onDialog("threshold")}>Minimum Stock Settings</PharmacyInventoryButton>} />
      <PharmacyInventoryStatCards stats={alertStats} plain />
      <div className="flex justify-end">
        <Select className="w-56" label="Filter alerts" value={filter} onChange={setFilter} options={["All Alerts", "Low Stock", "Out of Stock", "Near Expiry", "Expired"]} aria-label="Filter alerts" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <PharmacyInventoryPanel title="Low-Stock & Out-of-Stock Alerts" action={<span className="rounded-full bg-danger-light px-2.5 py-1 text-xs font-medium text-danger">{stockAlerts.length} active</span>}>
          {lowAlerts.map((alert) => <AlertRow key={alert.code} alert={alert} onAction={handleAlertAction} actionType="low" />)}
          {!lowAlerts.length && <p className="p-4 text-sm text-muted">No matching stock alerts.</p>}
        </PharmacyInventoryPanel>
        <PharmacyInventoryPanel title="Expiry & Expired Batch Alerts" action={<span className="rounded-full bg-warning/10 px-2.5 py-1 text-xs font-medium text-warning">{expiryAlertItems.length} active</span>}>
          {expiryAlerts.map((alert) => <AlertRow key={alert.batch} alert={alert} onAction={handleAlertAction} actionType="expiry" />)}
          {!expiryAlerts.length && <p className="p-4 text-sm text-muted">No matching expiry alerts.</p>}
        </PharmacyInventoryPanel>
      </div>
    </>
  );
}
export default PharmacyInventoryAlertsPage;


