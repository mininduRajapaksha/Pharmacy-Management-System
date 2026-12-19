import { useState } from "react";
import { PackageCheck, Plus } from "lucide-react";
import { PharmacyInventoryBadge, PharmacyInventoryButton, PharmacyInventoryPageIntro, PharmacyInventoryPanel, PharmacyInventoryStatCards, PharmacyInventoryTable } from "../components/PharmacyInventoryUI.jsx";
import { getPurchaseOrderTotal, numberStats } from "../PharmacyInventoryData.js";
import SearchBar from "../../../components/common/SearchBar";
import Select from "../../../components/common/Select";
import ActionButton from "../../../components/common/ActionButton";

export function PharmacyInventoryPurchaseOrdersPage({ data, onDialog, navigate, onStatusChange }) {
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
      <PharmacyInventoryPageIntro title="Purchase Order Management" subtitle="Create supplier purchase orders, track approval status, and monitor incoming medicine deliveries." actions={<><PharmacyInventoryButton variant="secondary" icon={PackageCheck} onClick={() => navigate("/stock-receiving")}>Stock Receiving</PharmacyInventoryButton><PharmacyInventoryButton icon={Plus} onClick={() => onDialog("purchase")}>Create Purchase Order</PharmacyInventoryButton></>} />
      <PharmacyInventoryStatCards stats={purchaseStats} />
      <PharmacyInventoryPanel className="min-h-80">
        <div className="flex flex-col gap-3 border-b border-divider p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBar className="max-w-lg" value={search} onChange={setSearch} placeholder="Search by PO number..." label="Search purchase orders" />
          <div className="flex flex-wrap gap-2">
            <Select className="min-w-40" value={supplier} onChange={setSupplier} options={["All Suppliers", ...suppliers]} aria-label="Filter by supplier" />
            <Select className="min-w-40" value={status} onChange={setStatus} options={["All Statuses", "Draft", "Pending", "Approved", "Partially Received", "Received", "Cancelled"]} aria-label="Filter by status" />
          </div>
        </div>
        <PharmacyInventoryTable columns={[
          { key: "number", label: "PO NUMBER", render: (row) => <strong className="font-mono text-xs font-medium text-body-text">{row.number}</strong> },
          { key: "supplier", label: "SUPPLIER", render: (row) => <strong>{row.supplier}</strong> },
          { key: "date", label: "ORDER DATE", render: (row) => <span className="text-muted">{row.date}</span> },
          { key: "items", label: "ITEMS", render: (row) => `${row.items.length} items` },
          { key: "total", label: "TOTAL AMOUNT", render: (row) => `LKR ${getPurchaseOrderTotal(row).toLocaleString("en-LK", { minimumFractionDigits: 2 })}` },
          { key: "status", label: "STATUS", render: (row) => <PharmacyInventoryBadge>{row.status}</PharmacyInventoryBadge> },
          { key: "actions", label: "ACTIONS", render: (row) => <span className="flex w-max items-center gap-1">
            <ActionButton action="view" label={`View purchase order ${row.number}`} onClick={() => onDialog("orderDetails", row)} />
            {["Draft", "Pending"].includes(row.status) && <ActionButton action="edit" label={`Edit purchase order ${row.number}`} onClick={() => onDialog("editOrder", row)} />}
            {row.status === "Draft" && <ActionButton action="submit" label={`Submit purchase order ${row.number}`} onClick={() => onStatusChange(row, "Pending")} />}
            {row.status === "Pending" && <ActionButton action="approve" label={`Approve purchase order ${row.number}`} onClick={() => onStatusChange(row, "Approved")} />}
            {["Approved", "Partially Received"].includes(row.status) && <ActionButton action="receive" label={`Receive purchase order ${row.number}`} onClick={() => navigate(`/stock-receiving?order=${encodeURIComponent(row.number)}`)} />}
            {["Draft", "Pending", "Approved"].includes(row.status) && <ActionButton action="cancel" label={`Cancel purchase order ${row.number}`} onClick={() => onDialog("cancelOrder", row)} />}
          </span> },
        ]} rows={rows} emptyText="No purchase orders match these filters." />
      </PharmacyInventoryPanel>
    </>
  );
}
export default PharmacyInventoryPurchaseOrdersPage;


