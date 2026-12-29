import { useMemo, useRef, useState } from "react";
import { Archive, Barcode, CheckCircle2, ClipboardList } from "lucide-react";
import { PharmacyInventoryBadge, PharmacyInventoryButton, PharmacyInventoryPageIntro, PharmacyInventoryPanel, PharmacyInventoryStatCards, PharmacyInventoryTable } from "../components/PharmacyInventoryUI.jsx";
import { getTodayString } from "../PharmacyInventoryData.js";
import InputField from "../../../components/common/InputField";
import Select from "../../../components/common/Select";
import Textarea from "../../../components/common/Textarea";

function createReceivingLines(order) {
  return order.items.map((item) => ({
    purchaseOrderItemId: item.databaseId,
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

export default function PharmacyInventoryStockReceivingPage({ data, selectedOrderNumber, onSelectOrder, onReceive, notify }) {
  const eligibleOrders = data.orders.filter((order) => ["Approved", "Partially Received"].includes(order.status));
  const selectedOrder = eligibleOrders.find((order) => order.number === selectedOrderNumber) || eligibleOrders[0] || null;
  const selectedOrderKey = selectedOrder
    ? `${selectedOrder.number}:${selectedOrder.items.map((item) => `${item.databaseId}-${item.ordered}-${item.received}`).join(",")}`
    : "";
  const [receivingForm, setReceivingForm] = useState(() => ({
    orderKey: selectedOrderKey,
    lines: selectedOrder ? createReceivingLines(selectedOrder) : [],
    notes: "",
    reviewing: false,
    error: "",
  }));
  const form = receivingForm.orderKey === selectedOrderKey
    ? receivingForm
    : {
        orderKey: selectedOrderKey,
        lines: selectedOrder ? createReceivingLines(selectedOrder) : [],
        notes: "",
        reviewing: false,
        error: "",
      };
  const { lines, notes, reviewing, error } = form;
  const [barcode, setBarcode] = useState("");
  const [receiptDate, setReceiptDate] = useState(getTodayString());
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

  function updateForm(updates) {
    setReceivingForm((current) => {
      const currentForm = current.orderKey === selectedOrderKey
        ? current
        : {
            orderKey: selectedOrderKey,
            lines: selectedOrder ? createReceivingLines(selectedOrder) : [],
            notes: "",
            reviewing: false,
            error: "",
          };
      return { ...currentForm, ...updates };
    });
  }

  function setLines(update) {
    const currentLines = form.lines;
    updateForm({
      lines: typeof update === "function" ? update(currentLines) : update,
    });
  }

  const setError = (value) => updateForm({ error: value });
  const setReviewing = (value) => updateForm({ reviewing: value });
  const setNotes = (value) => updateForm({ notes: value });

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
      if (received > 0) {
        if (!line.batch.trim() || !line.manufactured || !line.expiry) {
          setError(`Batch number, manufacturing date, and expiry date are required for ${line.medicine}.`);
          return;
        }
        if (line.manufactured >= line.expiry || line.manufactured > getTodayString()) {
          setError(`Check manufacturing and expiry dates for ${line.medicine}.`);
          return;
        }
      }
    }
    if (!changedLines.length) {
      setError("At least one unit must be recorded as received.");
      return;
    }
    setReviewing(true);
    setError("");
    notify("Receiving details verified. Confirm to update inventory and batch records.");
  }

  async function confirm() {
    if (!selectedOrder) return;
    try {
      await onReceive(selectedOrder.number, lines, receiptDate, notes);
      setReviewing(false);
      setError("");
    } catch (receiveError) {
      setError(receiveError.message);
    }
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
      <PharmacyInventoryPageIntro title="Stock Receiving & Batch Verification" subtitle="Verify incoming deliveries against approved purchase orders and record received quantities, batch numbers, and expiry dates." actions={<PharmacyInventoryButton icon={Barcode} onClick={() => barcodeRef.current?.focus()}>Scan Delivery Barcode</PharmacyInventoryButton>} />
      <PharmacyInventoryStatCards stats={stats} />
      <PharmacyInventoryPanel className="overflow-visible">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-divider p-4">
          <div className="grid min-w-0 flex-1 gap-2 sm:min-w-48">
            <Select label="Purchase Order" aria-label="Purchase order to receive" value={selectedOrder?.number || ""} onChange={onSelectOrder} disabled={!eligibleOrders.length} options={eligibleOrders.length ? eligibleOrders.map((order) => ({ value: order.number, label: `${order.number} — ${order.supplier}` })) : ["No approved orders"]} />
            <div className="flex items-center gap-2 text-base font-semibold text-body-text">{selectedOrder?.supplier || "No supplier selected"}{selectedOrder && <PharmacyInventoryBadge>{selectedOrder.status}</PharmacyInventoryBadge>}</div>
            {selectedOrder && <p>Order date: {selectedOrder.date} <i>•</i> Expected: {selectedOrder.expectedDate}</p>}
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <input ref={barcodeRef} className="h-10 min-w-48 rounded-md border border-input-border bg-app-background px-3 font-mono text-sm text-body-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" value={barcode} onChange={(event) => setBarcode(event.target.value)} onKeyDown={scanBarcode} aria-label="Scan or enter medicine code" placeholder="Manual barcode entry..." />
            <InputField label="Receiving Date" className="min-w-36" type="date" value={receiptDate} max={getTodayString()} onChange={setReceiptDate} />
            <PharmacyInventoryButton variant={reviewing ? "success" : "primary"} onClick={reviewing ? confirm : review} disabled={!selectedOrder || !lines.length}>{reviewing ? "Confirm Receiving" : "Review Receiving"}</PharmacyInventoryButton>
          </div>
        </div>
        {selectedOrder ? (
          <>
            <PharmacyInventoryTable
              columns={[
                { key: "medicine", label: "MEDICINE", render: (line) => <strong>{line.medicine}</strong> },
                { key: "ordered", label: "REMAINING ORDER", render: (line) => <span className="text-muted">{line.ordered.toLocaleString()}</span> },
                { key: "quantity", label: "RECEIVED", render: (line, index) => <InputField aria-label={`${line.medicine} quantity received`} type="number" min="0" max={line.ordered} value={line.quantity} onChange={(value) => updateLine(index, "quantity", value)} className="min-w-24" /> },
                { key: "damaged", label: "DAMAGED", render: (line, index) => <InputField aria-label={`${line.medicine} damaged quantity`} type="number" min="0" max={Number(line.quantity) || 0} value={line.damaged} onChange={(value) => updateLine(index, "damaged", value)} className="min-w-24" /> },
                { key: "batch", label: "BATCH NUMBER", render: (line, index) => <InputField aria-label={`${line.medicine} batch number`} value={line.batch} onChange={(value) => updateLine(index, "batch", value)} className="min-w-32" /> },
                { key: "manufactured", label: "MFG DATE", render: (line, index) => <InputField aria-label={`${line.medicine} manufacturing date`} type="date" value={line.manufactured} onChange={(value) => updateLine(index, "manufactured", value)} className="min-w-40" /> },
                { key: "expiry", label: "EXPIRY DATE", render: (line, index) => <InputField aria-label={`${line.medicine} expiry date`} type="date" value={line.expiry} onChange={(value) => updateLine(index, "expiry", value)} className="min-w-40" /> },
                { key: "price", label: "UNIT PRICE", render: (line) => `LKR ${Number(line.price).toFixed(2)}` },
              ]}
              rows={lines}
              emptyText="No items are waiting to be received."
            />
            <div className="flex flex-col gap-4 p-4 md:flex-row md:items-end md:justify-between">
              <Textarea className="flex-1" label="Receiving Notes" value={notes} onChange={setNotes} placeholder="Optional notes..." rows={2} />
              <span>Accepted units: <strong>{totalAccepted.toLocaleString()}</strong></span>
            </div>
          </>
        ) : <p className="p-4 text-sm text-muted">Create and approve a purchase order before receiving stock.</p>}
        {(error || reviewing) && <div className={`border-t border-divider px-4 py-3 text-sm ${error ? "bg-danger-light text-danger" : "bg-success/10 text-success"}`} role={error ? "alert" : "status"}>{error || "Review complete. Confirm receiving to add accepted stock to inventory."}</div>}
      </PharmacyInventoryPanel>
      <PharmacyInventoryPanel title="Receiving History">
        <PharmacyInventoryTable columns={[
          { key: "receiptNumber", label: "RECEIPT NUMBER", render: (row) => <strong className="font-mono text-xs font-medium text-body-text">{row.receiptNumber}</strong> },
          { key: "orderNumber", label: "PURCHASE ORDER" },
          { key: "supplier", label: "SUPPLIER" },
          { key: "date", label: "RECEIVING DATE" },
          { key: "acceptedQuantity", label: "ACCEPTED UNITS", render: (row) => row.acceptedQuantity.toLocaleString() },
          { key: "damagedQuantity", label: "DAMAGED UNITS", render: (row) => row.damagedQuantity.toLocaleString() },
          { key: "status", label: "STATUS", render: (row) => <PharmacyInventoryBadge>{row.status}</PharmacyInventoryBadge> },
        ]} rows={historyRows} emptyText="Confirmed stock receipts will appear here." />
      </PharmacyInventoryPanel>
    </>
  );
}


