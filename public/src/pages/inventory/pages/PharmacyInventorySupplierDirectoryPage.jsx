import { useState } from "react";
import { Plus } from "lucide-react";
import { PharmacyInventoryBadge, PharmacyInventoryButton, PharmacyInventoryPageIntro, PharmacyInventoryPanel, PharmacyInventoryStatCards, PharmacyInventoryTable } from "../components/PharmacyInventoryUI.jsx";
import { numberStats } from "../PharmacyInventoryData.js";
import SearchBar from "../../../components/common/SearchBar";
import Select from "../../../components/common/Select";
import ActionButton from "../../../components/common/ActionButton";

export function PharmacyInventorySupplierDirectoryPage({ data, onDialog }) {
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
      <PharmacyInventoryPageIntro title="Supplier Directory & Overview" subtitle="Manage pharmaceutical suppliers, primary contacts, active statuses, and purchase order history." actions={<PharmacyInventoryButton icon={Plus} onClick={() => onDialog("supplier")}>Add Supplier</PharmacyInventoryButton>} />
      <PharmacyInventoryStatCards stats={supplierStats} />
      <PharmacyInventoryPanel className="min-h-80">
        <div className="flex flex-col gap-3 border-b border-divider p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBar className="max-w-lg" value={search} onChange={setSearch} placeholder="Search name, contact, phone, email..." label="Search suppliers" />
          <Select className="sm:w-48" value={status} onChange={setStatus} options={["All Suppliers", "Active", "Inactive"]} aria-label="Supplier status" />
        </div>
        <PharmacyInventoryTable columns={[
          { key: "id", label: "SUPPLIER ID", render: (row) => <span className="font-mono text-xs font-medium text-muted">{row.id}</span> },
          { key: "name", label: "SUPPLIER NAME", render: (row) => <strong>{row.name}</strong> },
          { key: "contact", label: "CONTACT PERSON" },
          { key: "phone", label: "PHONE" },
          { key: "email", label: "EMAIL" },
          { key: "address", label: "ADDRESS" },
          { key: "registrationNumber", label: "REGISTRATION" },
          { key: "status", label: "STATUS", render: (row) => <PharmacyInventoryBadge>{row.status}</PharmacyInventoryBadge> },
          { key: "actions", label: "ACTIONS", render: (row) => <span className="flex w-max items-center gap-1">
            <ActionButton action="view" label={`View supplier ${row.name}`} onClick={() => onDialog("supplierDetails", row)} />
            <ActionButton action="edit" label={`Edit supplier ${row.name}`} onClick={() => onDialog("editSupplier", row)} />
            <ActionButton action="history" label={`View purchase history for ${row.name}`} onClick={() => onDialog("supplierHistory", row)} />
            <ActionButton action="toggle" label={`${row.status === "Active" ? "Deactivate" : "Activate"} ${row.name}`} onClick={() => onDialog("toggleSupplier", row)} />
          </span> },
        ]} rows={rows} emptyText="No suppliers match your search." />
      </PharmacyInventoryPanel>
    </>
  );
}
export default PharmacyInventorySupplierDirectoryPage;


