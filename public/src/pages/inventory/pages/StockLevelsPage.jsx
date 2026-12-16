import { useRef, useState } from "react";
import { Barcode, SlidersHorizontal, X } from "lucide-react";
import { Badge, Button, PageIntro, Panel, StatCards, Table } from "../components/InventoryUI.jsx";
import { getMedicineStock, numberStats } from "../inventoryData.js";

export function StockLevelsPage({ data, onDialog }) {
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
      <PageIntro title="Stock Levels & Movements" subtitle="Track real-time medicine quantities, barcode lookups, stock adjustments, and movement audit logs." actions={<><Button variant="secondary" icon={Barcode} onClick={() => barcodeRef.current?.focus()}>Scan Barcode</Button><Button icon={SlidersHorizontal} onClick={() => onDialog("adjust")}>Adjust Stock</Button></>} />
      <StatCards stats={stockStats} />
      <Panel title="Current Medicine Stock Levels" action={<div className="stock-toolbar-controls"><label className="barcode-search"><Barcode size={14} /><input ref={barcodeRef} aria-label="Search medicine stock" value={barcode} onChange={(event) => setBarcode(event.target.value)} placeholder="Search barcode, code or medicine..." /><button type="button" aria-label="Clear barcode" onClick={() => setBarcode("")}><X size={13} /></button></label><select className="filter-select" value={availability} onChange={(event) => setAvailability(event.target.value)} aria-label="Filter by stock availability"><option>All Stock</option><option>In Stock</option><option>Low Stock</option><option>Out of Stock</option></select></div>}>
        <Table columns={[
          { key: "code", label: "CODE", render: (row) => <span className="mono muted-text">{row.code}</span> },
          { key: "name", label: "MEDICINE NAME", render: (row) => <strong>{row.name}</strong> },
          { key: "category", label: "CATEGORY" },
          { key: "quantity", label: "AVAILABLE QTY", render: (row) => <span className={row.quantity === 0 ? "qty-zero" : ""}>{row.quantity.toLocaleString()}</span> },
          { key: "minimum", label: "MIN STOCK LEVEL" },
          { key: "status", label: "STOCK STATUS", render: (row) => <Badge>{row.stockStatus}</Badge> },
          { key: "actions", label: "ACTIONS", render: (row) => <Button variant="secondary" onClick={() => onDialog("medicineDetails", row)}>View Details</Button> },
        ]} rows={rows} emptyText="No medicines match this barcode or code." />
      </Panel>
      <Panel id="movements" title="Recent Stock Movements" className="movements-panel" action={<button className="link-button" type="button" onClick={() => setHistory(!history)}>{history ? "Recent movements" : "Full movement history"}</button>}>
        <Table columns={[
          { key: "transaction", label: "TRANSACTION ID", render: (row) => <span className="mono muted-text">{row.transaction}</span> },
          { key: "date", label: "DATE & TIME", render: (row) => <span className="muted-text">{row.date}</span> },
          { key: "medicine", label: "MEDICINE", render: (row) => <strong>{row.medicine}</strong> },
          { key: "batch", label: "BATCH", render: (row) => <span className="mono muted-text">{row.batch || "—"}</span> },
          { key: "type", label: "MOVEMENT TYPE", render: (row) => <Badge>{row.type}</Badge> },
          { key: "change", label: "CHANGE", render: (row) => <strong className={row.change < 0 ? "qty-zero" : "qty-positive"}>{row.change > 0 ? "+" : ""}{row.change.toLocaleString()}</strong> },
          { key: "quantity", label: "UPDATED BATCH QTY", render: (row) => Number(row.quantity).toLocaleString() },
          { key: "reason", label: "REASON" },
          { key: "employee", label: "EMPLOYEE" },
        ]} rows={movementRows} />
      </Panel>
    </>
  );
}
export default StockLevelsPage;
