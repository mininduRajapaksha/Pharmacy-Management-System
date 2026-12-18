import { useRef, useState } from "react";
import { Barcode, SlidersHorizontal } from "lucide-react";
import { PharmacyInventoryBadge, PharmacyInventoryButton, PharmacyInventoryPageIntro, PharmacyInventoryPanel, PharmacyInventoryStatCards, PharmacyInventoryTable } from "../components/PharmacyInventoryUI.jsx";
import { getMedicineStock, numberStats } from "../PharmacyInventoryData.js";
import Select from "../../../components/common/Select";
import ActionButton from "../../../components/common/ActionButton";

export function PharmacyInventoryStockLevelsPage({ data, onDialog }) {
  const [barcode, setBarcode] = useState("");
  const [history, setHistory] = useState(false);
  const [availability, setAvailability] = useState("All Stock");
  const barcodeRef = useRef(null);
  const stock = getMedicineStock(data);
  const rows = stock.filter((row) =>
    `${row.code} ${row.name} ${row.category}`.toLowerCase().includes(barcode.toLowerCase()) &&
    (availability === "All Stock" || row.stockStatus === availability),
  );
  const movementRows = history ? data.movements : data.movements.slice(0, 2);
  const stockStats = numberStats.inventory.map((stat, index) => {
    const quantity = stock.reduce((total, medicine) => total + medicine.quantity, 0);
    const low = stock.filter((medicine) => medicine.stockStatus === "Low Stock").length;
    const out = stock.filter((medicine) => medicine.stockStatus === "Out of Stock").length;
    return { ...stat, value: [stock.length, quantity, low, out][index].toLocaleString(), note: ["Active medicine records", "Available, non-expired units", "Below minimum level", "Reorder immediately"][index] };
  });
  return (
    <>
      <PharmacyInventoryPageIntro title="Stock Levels & Movements" subtitle="Track real-time medicine quantities, barcode lookups, stock adjustments, and movement audit logs." actions={<><PharmacyInventoryButton variant="secondary" icon={Barcode} onClick={() => barcodeRef.current?.focus()}>Scan Barcode</PharmacyInventoryButton><PharmacyInventoryButton icon={SlidersHorizontal} onClick={() => onDialog("adjust")}>Adjust Stock</PharmacyInventoryButton></>} />
      <PharmacyInventoryStatCards stats={stockStats} />
      <PharmacyInventoryPanel title="Current Medicine Stock Levels" action={<div className="flex flex-col gap-2 sm:flex-row sm:items-center"><label className="flex h-[42px] w-full min-w-52 items-center gap-2 rounded-md border border-input-border px-3 text-muted focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10 [&_input]:min-w-0 [&_input]:flex-1 [&_input]:bg-transparent [&_input]:text-sm [&_input]:text-body-text [&_input]:outline-none sm:w-56"><Barcode size={14} /><input ref={barcodeRef} aria-label="Search medicine stock" value={barcode} onChange={(event) => setBarcode(event.target.value)} placeholder="Search barcode, code or medicine..." />{barcode && <ActionButton action="dismiss" className="!size-6 !bg-transparent !text-muted enabled:hover:!bg-app-background" label="Clear barcode search" onClick={() => setBarcode("")} />}</label><Select className="sm:w-44" value={availability} onChange={setAvailability} options={["All Stock", "In Stock", "Low Stock", "Out of Stock"]} aria-label="Filter by stock availability" /></div>}>
        <PharmacyInventoryTable columns={[
          { key: "code", label: "CODE", render: (row) => <span className="font-mono text-xs font-medium text-muted">{row.code}</span> },
          { key: "name", label: "MEDICINE NAME", render: (row) => <strong>{row.name}</strong> },
          { key: "category", label: "CATEGORY" },
          { key: "quantity", label: "AVAILABLE QTY", render: (row) => <span className={row.quantity === 0 ? "font-medium text-danger" : ""}>{row.quantity.toLocaleString()}</span> },
          { key: "minimum", label: "MIN STOCK LEVEL" },
          { key: "status", label: "STOCK STATUS", render: (row) => <PharmacyInventoryBadge>{row.stockStatus}</PharmacyInventoryBadge> },
          { key: "actions", label: "ACTIONS", render: (row) => <ActionButton action="view" label={`View medicine details for ${row.name}`} onClick={() => onDialog("medicineDetails", row)} /> },
        ]} rows={rows} emptyText="No medicines match this barcode or code." />
      </PharmacyInventoryPanel>
      <PharmacyInventoryPanel id="movements" title="Recent Stock Movements" className="scroll-mt-4" action={<button className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:text-primary-dark hover:underline" type="button" onClick={() => setHistory(!history)}>{history ? "Recent movements" : "Full movement history"}</button>}>
        <PharmacyInventoryTable columns={[
          { key: "transaction", label: "TRANSACTION ID", render: (row) => <span className="font-mono text-xs font-medium text-muted">{row.transaction}</span> },
          { key: "date", label: "DATE & TIME", render: (row) => <span className="text-muted">{row.date}</span> },
          { key: "medicine", label: "MEDICINE", render: (row) => <strong>{row.medicine}</strong> },
          { key: "batch", label: "BATCH", render: (row) => <span className="font-mono text-xs font-medium text-muted">{row.batch || "—"}</span> },
          { key: "type", label: "MOVEMENT TYPE", render: (row) => <PharmacyInventoryBadge>{row.type}</PharmacyInventoryBadge> },
          { key: "change", label: "CHANGE", render: (row) => <strong className={row.change < 0 ? "font-medium text-danger" : "font-medium text-success"}>{row.change > 0 ? "+" : ""}{row.change.toLocaleString()}</strong> },
          { key: "quantity", label: "UPDATED BATCH QTY", render: (row) => Number(row.quantity).toLocaleString() },
          { key: "reason", label: "REASON" },
          { key: "employee", label: "EMPLOYEE" },
        ]} rows={movementRows} />
      </PharmacyInventoryPanel>
    </>
  );
}
export default PharmacyInventoryStockLevelsPage;


