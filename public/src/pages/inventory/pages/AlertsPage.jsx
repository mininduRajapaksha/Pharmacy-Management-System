import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Badge, Button, PageIntro, Panel, StatCards } from "../components/InventoryUI.jsx";
import { getBatchStatus, getMedicineStock, numberStats } from "../inventoryData.js";

function AlertRow({ alert, onAction, actionType }) {
  return (
    <div className="alert-item">
      <div className="alert-item-copy">
        <div><strong>{alert.medicine}</strong><Badge>{alert.status}</Badge></div>
        <p>{alert.code || alert.batch} <span>•</span> {alert.detail}</p>
      </div>
      <Button variant={alert.action === "Create PO" ? "primary" : alert.action === "Remove Stock" ? "danger" : "secondary"} onClick={() => onAction(actionType, alert)}>{alert.action}</Button>
    </div>
  );
}

export function AlertsPage({ data, onDialog, search }) {
  const [filter, setFilter] = useState("All Alerts");
  const medicines = getMedicineStock(data);
  const stockAlerts = medicines
    .filter((medicine) => medicine.stockStatus !== "In Stock")
    .map((medicine) => ({
      medicine: medicine.name,
      code: medicine.code,
      detail: `${medicine.quantity.toLocaleString()} units remaining (Min: ${medicine.minimum})`,
      status: medicine.stockStatus,
      action: medicine.quantity === 0 ? "Create PO" : "View Alert",
    }));
  const expiryAlertItems = data.batches
    .map((batch) => ({ ...batch, status: getBatchStatus(batch, data.settings.expiryAlertDays) }))
    .filter((batch) => batch.status === "Near Expiry" || (batch.status === "Expired" && Number(batch.quantity) > 0))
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
      <PageIntro title="Low-Stock & Expiry Alerts" subtitle="Actionable alerts for out-of-stock SKUs, low-stock thresholds, near-expiry warnings, and expired batches." actions={<Button variant="secondary" icon={SlidersHorizontal} onClick={() => onDialog("threshold")}>Minimum Stock Settings</Button>} />
      <StatCards stats={alertStats} plain />
      <div className="alert-filter">
        <label><span>Filter alerts</span><select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter alerts"><option>All Alerts</option><option>Low Stock</option><option>Out of Stock</option><option>Near Expiry</option><option>Expired</option></select></label>
      </div>
      <div className="alert-panels">
        <Panel title="Low-Stock & Out-of-Stock Alerts" action={<span className="count-pill">{stockAlerts.length} active</span>}>
          {lowAlerts.map((alert) => <AlertRow key={alert.code} alert={alert} onAction={handleAlertAction} actionType="low" />)}
          {!lowAlerts.length && <p className="empty-alert">No matching stock alerts.</p>}
        </Panel>
        <Panel title="Expiry & Expired Batch Alerts" action={<span className="count-pill count-orange">{expiryAlertItems.length} active</span>}>
          {expiryAlerts.map((alert) => <AlertRow key={alert.batch} alert={alert} onAction={handleAlertAction} actionType="expiry" />)}
          {!expiryAlerts.length && <p className="empty-alert">No matching expiry alerts.</p>}
        </Panel>
      </div>
    </>
  );
}
export default AlertsPage;
