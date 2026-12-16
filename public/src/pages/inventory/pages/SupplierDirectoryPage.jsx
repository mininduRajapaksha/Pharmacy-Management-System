import { useState } from "react";
import { Eye, Pencil, Plus, Power, Search, ShoppingBag, X } from "lucide-react";
import { Badge, Button, PageIntro, Panel, StatCards, Table } from "../components/InventoryUI.jsx";
import { numberStats } from "../inventoryData.js";

export function SupplierDirectoryPage({ data, onDialog }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All Suppliers");
  const rows = data.suppliers.filter((supplier) =>
    `${supplier.id} ${supplier.name} ${supplier.contact} ${supplier.phone} ${supplier.email} ${supplier.address}`.toLowerCase().includes(search.toLowerCase()) &&
    (status === "All Suppliers" || supplier.status === status),
  );
  const supplierStats = numberStats.suppliers.map((stat, index) => ({
    ...stat,
    value: [
      data.suppliers.length,
      data.suppliers.filter((supplier) => supplier.status === "Active").length,
      data.suppliers.filter((supplier) => supplier.status === "Inactive").length,
      data.orders.length,
    ][index].toLocaleString(),
    note: ["Registered vendors", "Eligible for purchase orders", "Not eligible for new orders", "Purchase order history"][index],
  }));
  return (
    <>
      <PageIntro title="Supplier Directory & Overview" subtitle="Manage pharmaceutical suppliers, primary contacts, active statuses, and purchase order history." actions={<Button icon={Plus} onClick={() => onDialog("supplier")}>Add Supplier</Button>} />
      <StatCards stats={supplierStats} />
      <Panel className="supplier-panel">
        <div className="table-toolbar">
          <label className="search-field"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, contact, phone, email..." /><button type="button" aria-label="Clear search" onClick={() => setSearch("")}><X size={13} /></button></label>
          <select className="filter-select" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Supplier status"><option>All Suppliers</option><option>Active</option><option>Inactive</option></select>
        </div>
        <Table columns={[
          { key: "id", label: "SUPPLIER ID", render: (row) => <span className="mono muted-text">{row.id}</span> },
          { key: "name", label: "SUPPLIER NAME", render: (row) => <strong>{row.name}</strong> },
          { key: "contact", label: "CONTACT PERSON" },
          { key: "phone", label: "PHONE" },
          { key: "email", label: "EMAIL" },
          { key: "address", label: "ADDRESS" },
          { key: "registrationNumber", label: "REGISTRATION" },
          { key: "status", label: "STATUS", render: (row) => <Badge>{row.status}</Badge> },
          { key: "actions", label: "ACTIONS", render: (row) => <span className="row-actions">
            <button title="View supplier" aria-label={`View ${row.name}`} type="button" onClick={() => onDialog("supplierDetails", row)}><Eye size={14} /></button>
            <button title="Edit supplier" aria-label={`Edit ${row.name}`} type="button" onClick={() => onDialog("editSupplier", row)}><Pencil size={14} /></button>
            <button title="Purchase history" aria-label={`Purchase history for ${row.name}`} type="button" onClick={() => onDialog("supplierHistory", row)}><ShoppingBag size={14} /></button>
            <button title={`${row.status === "Active" ? "Deactivate" : "Activate"} supplier`} aria-label={`${row.status === "Active" ? "Deactivate" : "Activate"} ${row.name}`} type="button" onClick={() => onDialog("toggleSupplier", row)}><Power size={14} /></button>
          </span> },
        ]} rows={rows} emptyText="No suppliers match your search." />
      </Panel>
    </>
  );
}
export default SupplierDirectoryPage;
