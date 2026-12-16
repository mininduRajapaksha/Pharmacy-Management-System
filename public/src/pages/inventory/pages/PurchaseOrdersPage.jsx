import { useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { Badge, Button, PageIntro, Panel, StatCards, Table } from "../components/InventoryUI.jsx";
import { getPurchaseOrderTotal, numberStats } from "../inventoryData.js";

export function PurchaseOrdersPage({ data, onDialog, navigate, onStatusChange }) {
  const [search, setSearch] = useState("");
  const [supplier, setSupplier] = useState("All Suppliers");
  const [status, setStatus] = useState("All Statuses");
  const rows = data.orders.filter((order) => `${order.number} ${order.supplier}`.toLowerCase().includes(search.toLowerCase()) && (supplier === "All Suppliers" || order.supplier === supplier) && (status === "All Statuses" || order.status === status));
  const purchaseStats = numberStats.purchases.map((stat, index) => ({
    ...stat,
    value: [
      data.orders.length,
      data.orders.filter((order) => order.status === "Pending").length,
      data.orders.filter((order) => order.status === "Approved" || order.status === "Partially Received").length,
      data.orders.filter((order) => order.status === "Received").length,
    ][index].toLocaleString(),
    note: ["Orders in this register", `Total spend: LKR ${data.orders.reduce((sum, order) => sum + getPurchaseOrderTotal(order), 0).toLocaleString("en-LK", { minimumFractionDigits: 2 })}`, "Ready for stock receiving", "Completed and stocked"][index],
  }));
  const suppliers = [...new Set(data.suppliers.map((item) => item.name))];
  return (
    <>
      <PageIntro title="Purchase Order Management" subtitle="Create supplier purchase orders, track approval status, and monitor incoming medicine deliveries." actions={<Button icon={Plus} onClick={() => onDialog("purchase")}>Create Purchase Order</Button>} />
      <StatCards stats={purchaseStats} />
      <Panel className="purchase-panel">
        <div className="table-toolbar purchase-toolbar">
          <label className="search-field"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by PO number..." /><button type="button" aria-label="Clear search" onClick={() => setSearch("")}><X size={13} /></button></label>
          <div className="filter-group">
            <select className="filter-select" value={supplier} onChange={(event) => setSupplier(event.target.value)} aria-label="Filter by supplier"><option>All Suppliers</option>{suppliers.map((name) => <option key={name}>{name}</option>)}</select>
            <select className="filter-select" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status"><option>All Statuses</option><option>Draft</option><option>Pending</option><option>Approved</option><option>Partially Received</option><option>Received</option><option>Cancelled</option></select>
          </div>
        </div>
        <Table columns={[
          { key: "number", label: "PO NUMBER", render: (row) => <strong className="mono">{row.number}</strong> },
          { key: "supplier", label: "SUPPLIER", render: (row) => <strong>{row.supplier}</strong> },
          { key: "date", label: "ORDER DATE", render: (row) => <span className="muted-text">{row.date}</span> },
          { key: "items", label: "ITEMS", render: (row) => `${row.items.length} items` },
          { key: "total", label: "TOTAL AMOUNT", render: (row) => `LKR ${getPurchaseOrderTotal(row).toLocaleString("en-LK", { minimumFractionDigits: 2 })}` },
          { key: "status", label: "STATUS", render: (row) => <Badge>{row.status}</Badge> },
          { key: "actions", label: "ACTIONS", render: (row) => <span className="row-actions purchase-row-actions">
            <Button variant="secondary" onClick={() => onDialog("orderDetails", row)}>View</Button>
            {["Draft", "Pending"].includes(row.status) && <Button variant="secondary" onClick={() => onDialog("editOrder", row)}>Edit</Button>}
            {row.status === "Draft" && <Button onClick={() => onStatusChange(row, "Pending")}>Submit</Button>}
            {row.status === "Pending" && <Button onClick={() => onStatusChange(row, "Approved")}>Approve</Button>}
            {["Approved", "Partially Received"].includes(row.status) && <Button onClick={() => navigate(`/stock-receiving?order=${encodeURIComponent(row.number)}`)}>Receive</Button>}
            {["Draft", "Pending", "Approved"].includes(row.status) && <Button variant="danger" onClick={() => onDialog("cancelOrder", row)}>Cancel</Button>}
          </span> },
        ]} rows={rows} emptyText="No purchase orders match these filters." />
      </Panel>
    </>
  );
}
export default PurchaseOrdersPage;
