import { useMemo, useRef, useState } from "react";
import { Archive, Barcode, CheckCircle2, ClipboardList } from "lucide-react";
import { Badge, Button, PageIntro, Panel, StatCards, Table } from "../components/InventoryUI.jsx";
import { getTodayString } from "../inventoryData.js";

function createReceivingLines(order) {
  return order.items.map((item) => ({
    medicineCode: item.medicineCode,
    medicine: item.medicine,
    ordered: item.ordered - item.received,
    quantity: String(item.ordered - item.received),
    damaged: "0",
    batch: "",
    manufactured: "",
    expiry: "",
    price: item.unitPrice,
  }));
}

export default function StockReceivingPage({ data, selectedOrderNumber, onSelectOrder, onReceive, notify }) {
  const eligibleOrders = data.orders.filter((order) => ["Approved", "Partially Received"].includes(order.status));
  const selectedOrder = eligibleOrders.find((order) => order.number === selectedOrderNumber) || eligibleOrders[0] || null;
  const [lines, setLines] = useState(() => selectedOrder ? createReceivingLines(selectedOrder) : []);
  const [barcode, setBarcode] = useState("");
  const [receiptDate, setReceiptDate] = useState(getTodayString());
  const [notes, setNotes] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState("");
  const barcodeRef = useRef(null);
  const completedRecords = data.receipts.length;
  const pendingOrders = data.orders.filter((order) => ["Approved", "Partially Received"].includes(order.status)).length;
  const completedOrders = data.orders.filter((order) => order.status === "Received").length;
  const stats = [
    { label: "Total Receiving Records", value: completedRecords.toLocaleString(), note: "Confirmed deliveries", color: "blue", icon: Archive },
    { label: "Pending Receiving", value: pendingOrders.toLocaleString(), note: "Approved orders awaiting check-in", color: "orange", icon: ClipboardList },
    { label: "Completed Orders", value: completedOrders.toLocaleString(), note: "Fully received and stocked", color: "green", icon: CheckCircle2 },
  ];
  const totalAccepted = lines.reduce((sum, line) => sum + Math.max(0, Number(line.quantity || 0) - Number(line.damaged || 0)), 0);

  function updateLine(index, key, value) {
    setLines((current) => current.map((line, lineIndex) => lineIndex === index ? { ...line, [key]: value } : line));
    setError("");
  }

  function review() {
    if (!selectedOrder) {
      setError("There are no approved purchase orders awaiting stock receiving.");
      return;
    }
    if (!receiptDate || receiptDate > getTodayString()) {
      setError("Receiving date must be today or earlier.");
      return;
    }
    const changedLines = lines.filter((line) => Number(line.quantity) > 0);
    if (!changedLines.length) {
      setError("Enter a received quantity for at least one medicine.");
      return;
    }
    const seenBatchNumbers = new Set(data.batches.map((batch) => batch.number.toLowerCase()));
    for (const line of lines) {
      const received = Number(line.quantity || 0);
      const damaged = Number(line.damaged || 0);
      if (!Number.isInteger(received) || received < 0 || received > line.ordered) {
        setError(`Received quantity for ${line.medicine} must be between 0 and ${line.ordered}.`);
        return;
      }
      if (!Number.isInteger(damaged) || damaged < 0 || damaged > received) {
        setError(`Damaged quantity for ${line.medicine} must be between 0 and its received quantity.`);
        return;
      }
      if (received === 0) continue;
      if (received > damaged) {
        if (!line.batch.trim() || !line.manufactured || !line.expiry) {
          setError(`Batch number, manufacturing date, and expiry date are required for ${line.medicine}.`);
          return;
        }
        if (seenBatchNumbers.has(line.batch.trim().toLowerCase())) {
          setError(`Batch number ${line.batch} is already registered.`);
          return;
        }
        if (line.expiry <= getTodayString() || line.manufactured >= line.expiry || line.manufactured > getTodayString()) {
          setError(`Check manufacturing and future expiry dates for ${line.medicine}.`);
          return;
        }
        seenBatchNumbers.add(line.batch.trim().toLowerCase());
      }
    }
    if (!totalAccepted) {
      setError("At least one undamaged unit must be received into inventory.");
      return;
    }
    setReviewing(true);
    setError("");
    notify("Receiving details verified. Confirm to update inventory and batch records.");
  }

  function confirm() {
    if (!selectedOrder) return;
    onReceive(selectedOrder.number, lines, receiptDate, notes);
    setReviewing(false);
    setError("");
  }

  function scanBarcode(event) {
    if (event.key !== "Enter" || !barcode.trim()) return;
    const matchIndex = lines.findIndex((line) => line.medicineCode === barcode.trim());
    setBarcode("");
    if (matchIndex < 0) {
      setError("No outstanding medicine line matched that barcode or medicine code.");
      notify("Barcode was not recognized for this purchase order.");
      return;
    }
    setError("");
    document.getElementById(`receive-line-${matchIndex}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    notify(`Barcode matched ${lines[matchIndex].medicine}.`);
  }

  const historyRows = useMemo(() => [...data.receipts].reverse(), [data.receipts]);

  return (
    <>
      <PageIntro title="Stock Receiving & Batch Verification" subtitle="Verify incoming deliveries against approved purchase orders and record received quantities, batch numbers, and expiry dates." actions={<Button icon={Barcode} onClick={() => barcodeRef.current?.focus()}>Scan Delivery Barcode</Button>} />
      <StatCards stats={stats} />
      <Panel className="receiving-panel">
        <div className="receiving-header">
          <div className="receiving-heading-fields">
            <label><span>Purchase Order</span><select aria-label="Purchase order to receive" value={selectedOrder?.number || ""} onChange={(event) => onSelectOrder(event.target.value)} disabled={!eligibleOrders.length}>{eligibleOrders.length ? eligibleOrders.map((order) => <option key={order.number} value={order.number}>{order.number} — {order.supplier}</option>) : <option value="">No approved orders</option>}</select></label>
            <div className="receiving-title">{selectedOrder?.supplier || "No supplier selected"}{selectedOrder && <Badge>{selectedOrder.status}</Badge>}</div>
            {selectedOrder && <p>Order date: {selectedOrder.date} <i>•</i> Expected: {selectedOrder.expectedDate}</p>}
          </div>
          <div className="receiving-tools">
            <input ref={barcodeRef} value={barcode} onChange={(event) => setBarcode(event.target.value)} onKeyDown={scanBarcode} aria-label="Scan or enter medicine code" placeholder="Manual barcode entry..." />
            <label className="receiving-date"><span>Receiving Date</span><input type="date" value={receiptDate} max={getTodayString()} onChange={(event) => setReceiptDate(event.target.value)} /></label>
            <Button variant={reviewing ? "success" : "primary"} onClick={reviewing ? confirm : review} disabled={!selectedOrder || !lines.length}>{reviewing ? "Confirm Receiving" : "Review Receiving"}</Button>
          </div>
        </div>
        {selectedOrder ? (
          <>
            <div className="table-scroll">
              <table className="data-table receiving-table">
                <thead><tr><th>MEDICINE</th><th>REMAINING ORDER</th><th>RECEIVED</th><th>DAMAGED</th><th>BATCH NUMBER</th><th>MFG DATE</th><th>EXPIRY DATE</th><th>UNIT PRICE</th></tr></thead>
                <tbody>{lines.map((line, index) => <tr id={`receive-line-${index}`} key={line.medicineCode}>
                  <td><strong>{line.medicine}</strong></td>
                  <td className="muted-text">{line.ordered.toLocaleString()}</td>
                  <td><input aria-label={`${line.medicine} quantity received`} type="number" min="0" max={line.ordered} value={line.quantity} onChange={(event) => updateLine(index, "quantity", event.target.value)} /></td>
                  <td><input aria-label={`${line.medicine} damaged quantity`} type="number" min="0" max={Number(line.quantity) || 0} value={line.damaged} onChange={(event) => updateLine(index, "damaged", event.target.value)} /></td>
                  <td><input aria-label={`${line.medicine} batch number`} value={line.batch} onChange={(event) => updateLine(index, "batch", event.target.value)} /></td>
                  <td><input aria-label={`${line.medicine} manufacturing date`} type="date" value={line.manufactured} onChange={(event) => updateLine(index, "manufactured", event.target.value)} /></td>
                  <td><input aria-label={`${line.medicine} expiry date`} type="date" value={line.expiry} onChange={(event) => updateLine(index, "expiry", event.target.value)} /></td>
                  <td>LKR {Number(line.price).toFixed(2)}</td>
                </tr>)}</tbody>
              </table>
            </div>
            <div className="receiving-notes">
              <label><span>Receiving Notes</span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Optional notes..." /></label>
              <span>Accepted units: <strong>{totalAccepted.toLocaleString()}</strong></span>
            </div>
          </>
        ) : <p className="empty-alert">Create and approve a purchase order before receiving stock.</p>}
        {(error || reviewing) && <div className={`receiving-feedback ${error ? "feedback-error" : ""}`} role={error ? "alert" : "status"}>{error || "Review complete. Confirm receiving to add accepted stock to inventory."}</div>}
      </Panel>
      <Panel title="Receiving History">
        <Table columns={[
          { key: "receiptNumber", label: "RECEIPT NUMBER", render: (row) => <strong className="mono">{row.receiptNumber}</strong> },
          { key: "orderNumber", label: "PURCHASE ORDER" },
          { key: "supplier", label: "SUPPLIER" },
          { key: "date", label: "RECEIVING DATE" },
          { key: "acceptedQuantity", label: "ACCEPTED UNITS", render: (row) => row.acceptedQuantity.toLocaleString() },
          { key: "damagedQuantity", label: "DAMAGED UNITS", render: (row) => row.damagedQuantity.toLocaleString() },
          { key: "status", label: "STATUS", render: (row) => <Badge>{row.status}</Badge> },
        ]} rows={historyRows} emptyText="Confirmed stock receipts will appear here." />
      </Panel>
    </>
  );
}
