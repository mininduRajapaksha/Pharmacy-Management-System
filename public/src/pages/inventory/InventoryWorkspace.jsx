import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Check, X } from "lucide-react";
import { Badge, Button, FormDialog, InventoryAdjustmentDialog, Modal, Panel, PurchaseOrderDialog, Table } from "./components/InventoryUI.jsx";
import {
  batchFields,
  getBatchStatus,
  getPurchaseOrderTotal,
  initialData,
  supplierFields,
  thresholdFields,
  getTodayString,
} from "./inventoryData.js";
import AlertsPage from "./pages/AlertsPage.jsx";
import BatchOverviewPage from "./pages/BatchOverviewPage.jsx";
import ExpiryMonitoringPage from "./pages/ExpiryMonitoringPage.jsx";
import PurchaseOrdersPage from "./pages/PurchaseOrdersPage.jsx";
import StockLevelsPage from "./pages/StockLevelsPage.jsx";
import StockReceivingPage from "./pages/StockReceivingPage.jsx";
import SupplierDirectoryPage from "./pages/SupplierDirectoryPage.jsx";
import "./inventory.css";

const INVENTORY_STORAGE_KEY = "medipharm.inventory.v1";

function loadInventoryData() {
  try {
    const saved = window.localStorage.getItem(INVENTORY_STORAGE_KEY);
    if (!saved) return initialData;
    const parsed = JSON.parse(saved);
    return parsed && Array.isArray(parsed.medicines) && Array.isArray(parsed.batches)
      && Array.isArray(parsed.suppliers) && Array.isArray(parsed.orders)
      ? { ...initialData, ...parsed }
      : initialData;
  } catch {
    return initialData;
  }
}

const medicineFields = [
  { label: "Medicine Name", name: "name" },
  { label: "Category", name: "category" },
  { label: "Minimum Stock Level", name: "minimum", type: "number", min: 1 },
  { label: "Purchase Price (LKR)", name: "purchasePrice", type: "number", min: 0, step: "0.01" },
  { label: "Selling Price (LKR)", name: "sellingPrice", type: "number", min: 0, step: "0.01" },
  { label: "Status", name: "status", options: ["Active", "Inactive"] },
];

function nextSequence(records, prefix, key) {
  const suffixes = records.map((record) => {
    const match = String(record[key] || "").match(/(\d+)$/);
    return match?.[1] || "";
  });
  const max = suffixes.reduce((highest, suffix) => Math.max(highest, Number(suffix) || 0), 0);
  const width = Math.max(3, ...suffixes.map((suffix) => suffix.length));
  return `${prefix}${String(max + 1).padStart(width, "0")}`;
}

function timestampNow() {
  const now = new Date();
  const date = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return date.toISOString().slice(0, 16).replace("T", " ");
}

function createMovement(current, values) {
  return {
    transaction: nextSequence(current.movements, "TXN-2026-", "transaction"),
    date: timestampNow(),
    medicineCode: values.medicineCode,
    medicine: values.medicine,
    batch: values.batch,
    type: values.type,
    change: values.change,
    quantity: values.quantity,
    reason: values.reason,
    employee: "Lakshan Perera",
  };
}

export default function InventoryWorkspace() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState(loadInventoryData);
  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);
  const path = location.pathname.split("/").filter(Boolean).pop();
  const page = path === "inventory" ? "inventory"
    : path === "suppliers" ? "suppliers"
      : path === "purchases" ? "purchases"
        : path === "stock-receiving" ? "receiving"
          : path === "alerts" ? "alerts"
            : path === "expiry-monitoring" ? "expiry"
              : "batches";

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);
  useEffect(() => {
    try {
      window.localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(data));
    } catch {
      notify("Changes are active for this session but could not be saved in this browser.");
    }
  }, [data]);
  useEffect(() => {
    if (location.hash === "#movements") {
      document.getElementById("movements")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [location.hash, page]);

  function notify(message) {
    window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(""), 3000);
  }

  function openDialog(type, record = null, initialValues = {}) {
    setDialog({ type, record, initialValues });
  }

  function saveBatch(values, editingNumber = null) {
    const medicine = data.medicines.find((item) => item.name === values.medicine);
    const supplier = data.suppliers.find((item) => item.name === values.supplier && item.status === "Active");
    if (!medicine) return "Select an active medicine from the medicine list.";
    if (!supplier) return "Select an active supplier.";
    if (data.batches.some((batch) => batch.number.toLowerCase() === values.number.trim().toLowerCase() && batch.number !== editingNumber)) {
      return "That batch number is already registered.";
    }
    if (Number(values.sellingPrice) < Number(values.purchasePrice)) {
      return "Selling price cannot be lower than purchase price.";
    }
    const batch = {
      number: values.number.trim(),
      medicineCode: medicine.code,
      medicine: medicine.name,
      supplier: supplier.name,
      manufactured: values.manufactured,
      expiry: values.expiry,
      purchasePrice: Number(values.purchasePrice),
      sellingPrice: Number(values.sellingPrice),
      quantity: Number(values.quantity),
      status: "Active",
    };
    setData((current) => ({
      ...current,
      batches: editingNumber
        ? current.batches.map((item) => item.number === editingNumber ? { ...item, ...batch } : item)
        : [batch, ...current.batches],
      medicines: current.medicines.map((item) => item.code === medicine.code
        ? { ...item, purchasePrice: batch.purchasePrice, sellingPrice: batch.sellingPrice }
        : item),
    }));
    setDialog(null);
    notify(editingNumber ? "Batch details updated." : "New medicine batch registered.");
  }

  function saveSupplier(values, supplierId = null) {
    const duplicate = data.suppliers.find((supplier) =>
      supplier.id !== supplierId &&
      (supplier.name.toLowerCase() === values.name.trim().toLowerCase() || supplier.email.toLowerCase() === values.email.trim().toLowerCase()),
    );
    if (duplicate) return "A supplier with that name or email address already exists.";
    setData((current) => ({
      ...current,
      suppliers: supplierId
        ? current.suppliers.map((supplier) => supplier.id === supplierId ? { ...supplier, ...values, name: values.name.trim(), email: values.email.trim() } : supplier)
        : [{ id: nextSequence(current.suppliers, "SUP-", "id"), ...values, name: values.name.trim(), email: values.email.trim() }, ...current.suppliers],
    }));
    setDialog(null);
    notify(supplierId ? "Supplier details updated." : "Supplier saved to the directory.");
  }

  function savePurchase(values) {
    const supplier = data.suppliers.find((item) => item.name === values.supplier && item.status === "Active");
    if (!supplier) return "Select an active supplier before saving the purchase order.";
    if (values.items.some((item) => !data.medicines.some((medicine) => medicine.code === item.medicineCode && medicine.status === "Active"))) {
      return "All purchase order items must use active medicines.";
    }
    const status = values.draft === true || values.draft === "Draft" ? "Draft" : "Pending";
    setData((current) => {
      const order = {
        number: values.number || nextSequence(current.orders, "PO-2026-", "number"),
        supplier: values.supplier,
        date: values.date,
        expectedDate: values.expectedDate,
        notes: values.notes,
        items: values.items,
        status,
      };
      return {
        ...current,
        orders: values.number
          ? current.orders.map((existing) => existing.number === values.number ? { ...existing, ...order, status: existing.status === "Draft" && status === "Pending" ? "Pending" : existing.status } : existing)
          : [order, ...current.orders],
      };
    });
    setDialog(null);
    notify(values.number ? "Purchase order updated." : status === "Draft" ? "Purchase order saved as a draft." : "Purchase order submitted and marked pending.");
  }

  function changeOrderStatus(order, nextStatus) {
    const allowed = order.status === "Draft" && nextStatus === "Pending"
      || order.status === "Pending" && ["Approved", "Cancelled"].includes(nextStatus)
      || order.status === "Approved" && nextStatus === "Cancelled";
    if (!allowed) {
      notify(`Cannot change ${order.number} from ${order.status} to ${nextStatus}.`);
      return;
    }
    setData((current) => ({
      ...current,
      orders: current.orders.map((item) => item.number === order.number ? { ...item, status: nextStatus } : item),
    }));
    setDialog(null);
    notify(`${order.number} is now ${nextStatus.toLowerCase()}.`);
  }

  function saveAdjustment(values) {
    const batch = data.batches.find((item) => item.number === values.batchNumber);
    if (!batch) return "Select a registered batch.";
    const status = getBatchStatus(batch, data.settings.expiryAlertDays);
    if (status === "Expired" || status === "Removed") return "Expired or removed stock cannot be adjusted into available inventory.";
    const amount = Number(values.quantity);
    if (!Number.isInteger(amount) || amount <= 0) return "Adjustment quantity must be a positive whole number.";
    if (values.direction === "Stock Removal (-)" && amount > batch.quantity) return "Removal quantity cannot exceed the batch quantity.";
    const change = values.direction === "Stock Addition (+)" ? amount : -amount;
    const quantity = batch.quantity + change;
    setData((current) => ({
      ...current,
      batches: current.batches.map((item) => item.number === batch.number ? { ...item, quantity } : item),
      movements: [createMovement(current, {
        medicineCode: batch.medicineCode,
        medicine: batch.medicine,
        batch: batch.number,
        type: "Stock Adjustment",
        change,
        quantity,
        reason: `${values.reason}${values.notes ? ` — ${values.notes}` : ""}`,
      }), ...current.movements],
    }));
    setDialog(null);
    notify("Stock adjustment recorded in batch stock and movement history.");
  }

  function saveReceiving(orderNumber, lines, receiptDate, notes) {
    const order = data.orders.find((item) => item.number === orderNumber);
    if (!order || !["Approved", "Partially Received"].includes(order.status)) {
      notify("Only approved purchase orders can be received.");
      return;
    }
    const seenBatchNumbers = new Set(data.batches.map((batch) => batch.number.toLowerCase()));
    for (const line of lines) {
      const received = Number(line.quantity || 0);
      const damaged = Number(line.damaged || 0);
      if (!Number.isInteger(received) || received < 0 || received > line.ordered || !Number.isInteger(damaged) || damaged < 0 || damaged > received) {
        notify(`Received or damaged quantity is invalid for ${line.medicine}.`);
        return;
      }
      if (received > damaged && (!line.batch.trim() || !line.manufactured || !line.expiry || line.expiry <= getTodayString() || line.manufactured >= line.expiry)) {
        notify(`Valid batch and date details are required for ${line.medicine}.`);
        return;
      }
      if (received > damaged && seenBatchNumbers.has(line.batch.trim().toLowerCase())) {
        notify(`Batch number ${line.batch} is already registered.`);
        return;
      }
      if (received > damaged) seenBatchNumbers.add(line.batch.trim().toLowerCase());
    }
    const receivedLines = lines.filter((line) => Number(line.quantity) > 0);
    if (!receivedLines.length || receivedLines.every((line) => Number(line.quantity) === Number(line.damaged))) {
      notify("At least one undamaged unit must be received into inventory.");
      return;
    }
    setData((current) => {
      const supplierName = order.supplier;
      const newBatches = [];
      const newMovements = [];
      let acceptedQuantity = 0;
      let damagedQuantity = 0;
      for (const line of receivedLines) {
        const received = Number(line.quantity);
        const damaged = Number(line.damaged);
        const accepted = received - damaged;
        acceptedQuantity += accepted;
        damagedQuantity += damaged;
        if (!accepted) continue;
        newBatches.push({
          number: line.batch.trim(),
          medicineCode: line.medicineCode,
          medicine: line.medicine,
          supplier: supplierName,
          manufactured: line.manufactured,
          expiry: line.expiry,
          purchasePrice: Number(line.price),
          sellingPrice: current.medicines.find((medicine) => medicine.code === line.medicineCode)?.sellingPrice ?? 0,
          quantity: accepted,
          status: "Active",
        });
        newMovements.push(createMovement({ ...current, movements: [...current.movements, ...newMovements] }, {
          medicineCode: line.medicineCode,
          medicine: line.medicine,
          batch: line.batch.trim(),
          type: "Stock Received",
          change: accepted,
          quantity: accepted,
          reason: `Received against ${order.number}`,
        }));
      }
      const updatedOrders = current.orders.map((item) => {
        if (item.number !== orderNumber) return item;
        const items = item.items.map((orderItem) => {
          const receivedLine = receivedLines.find((line) => line.medicineCode === orderItem.medicineCode);
          return receivedLine
            ? { ...orderItem, received: orderItem.received + Number(receivedLine.quantity) }
            : orderItem;
        });
        const complete = items.every((orderItem) => orderItem.received >= orderItem.ordered);
        return { ...item, items, status: complete ? "Received" : "Partially Received" };
      });
      return {
        ...current,
        batches: [...newBatches, ...current.batches],
        movements: [...newMovements, ...current.movements],
        orders: updatedOrders,
        receipts: [{
          receiptNumber: nextSequence(current.receipts, "GRN-2026-", "receiptNumber"),
          orderNumber,
          supplier: supplierName,
          date: receiptDate,
          acceptedQuantity,
          damagedQuantity,
          notes,
          status: "Confirmed",
          items: receivedLines.map((line) => ({ ...line, quantity: Number(line.quantity), damaged: Number(line.damaged) })),
        }, ...current.receipts],
      };
    });
    notify("Receiving confirmed. Accepted stock, batches, purchase order status, and history were updated.");
  }

  function saveThreshold(values) {
    const minimum = Number(values.minimum);
    const expiryAlertDays = Number(values.expiryDays);
    if (!Number.isInteger(minimum) || minimum < 1 || !Number.isInteger(expiryAlertDays) || expiryAlertDays < 1) {
      return "Stock threshold and expiry alert days must be positive whole numbers.";
    }
    setData((current) => ({
      ...current,
      medicines: current.medicines.map((medicine) => medicine.name === values.medicine ? { ...medicine, minimum } : medicine),
      settings: { ...current.settings, expiryAlertDays },
    }));
    setDialog(null);
    notify("Minimum stock and expiry alert settings saved.");
  }

  function saveMedicine(values, medicineCode = null) {
    const name = values.name.trim();
    const category = values.category.trim();
    const minimum = Number(values.minimum);
    const purchasePrice = Number(values.purchasePrice);
    const sellingPrice = Number(values.sellingPrice);
    const duplicate = data.medicines.find((medicine) =>
      medicine.code !== medicineCode && medicine.name.toLowerCase() === name.toLowerCase(),
    );
    if (duplicate) return "A medicine with that name already exists.";
    if (!Number.isInteger(minimum) || minimum < 1) return "Minimum stock level must be a positive whole number.";
    if (!Number.isFinite(purchasePrice) || purchasePrice < 0 || !Number.isFinite(sellingPrice) || sellingPrice < 0) {
      return "Medicine prices must be valid non-negative amounts.";
    }
    if (sellingPrice < purchasePrice) return "Selling price cannot be lower than purchase price.";
    const medicine = {
      code: medicineCode || nextSequence(data.medicines, "MED-", "code"),
      name,
      category,
      minimum,
      purchasePrice,
      sellingPrice,
      status: values.status,
    };
    setData((current) => ({
      ...current,
      medicines: medicineCode
        ? current.medicines.map((item) => item.code === medicineCode ? { ...item, ...medicine } : item)
        : [...current.medicines, medicine],
    }));
    setDialog(null);
    notify(medicineCode ? "Medicine details updated." : "Medicine added to the catalog.");
  }

  function removeExpiredStock(batch) {
    const currentBatch = data.batches.find((item) => item.number === batch.number);
    if (!currentBatch || getBatchStatus(currentBatch, data.settings.expiryAlertDays) !== "Expired" || currentBatch.quantity <= 0) {
      notify("Only expired batches with remaining stock can be removed.");
      setDialog(null);
      return;
    }
    setData((current) => ({
      ...current,
      batches: current.batches.map((item) => item.number === batch.number ? { ...item, quantity: 0, status: "Removed" } : item),
      movements: [createMovement(current, {
        medicineCode: currentBatch.medicineCode,
        medicine: currentBatch.medicine,
        batch: currentBatch.number,
        type: "Expired Stock Removed",
        change: -currentBatch.quantity,
        quantity: 0,
        reason: "Expired batch removed from available stock",
      }), ...current.movements],
    }));
    setDialog(null);
    notify("Expired stock removed from available inventory; the removed batch remains in the expiry register.");
  }

  const closeDialog = () => setDialog(null);
  const selectedThresholdMedicine = data.medicines.find((medicine) => medicine.name === dialog?.record?.medicine) || data.medicines[0];
  const nextOrderNumber = nextSequence(data.orders, "PO-2026-", "number");
  const nextBatchNumber = `BCH-2026-${String(data.batches.reduce((max, batch) => Math.max(max, Number(batch.number.slice(-3)) || 0), 0) + 1).padStart(3, "0")}`;

  return (
    <div className={`inventory-workspace page-${page}`}>
      {page === "batches" && <BatchOverviewPage data={data} onDialog={openDialog} notify={notify} />}
      {page === "expiry" && <ExpiryMonitoringPage key={searchParams.get("status") || "all"} data={data} onDialog={openDialog} initialStatus={searchParams.get("status") || ""} />}
      {page === "inventory" && <StockLevelsPage data={data} onDialog={openDialog} />}
      {page === "suppliers" && <SupplierDirectoryPage data={data} onDialog={openDialog} />}
      {page === "purchases" && <PurchaseOrdersPage data={data} onDialog={openDialog} navigate={navigate} onStatusChange={changeOrderStatus} />}
      {page === "receiving" && <StockReceivingPage key={`${searchParams.get("order") || ""}-${data.orders.map((order) => `${order.number}:${order.status}:${order.items.map((item) => item.received).join(",")}`).join("|")}`} data={data} selectedOrderNumber={searchParams.get("order") || ""} onSelectOrder={(number) => setSearchParams(number ? { order: number } : {})} onReceive={saveReceiving} notify={notify} />}
      {page === "alerts" && <AlertsPage data={data} onDialog={openDialog} search={searchParams.get("q") || ""} />}
      {dialog?.type === "batch" && <FormDialog title="Register New Batch" subtitle="Record medicine, supplier, pricing, quantity, and expiry details." fields={batchFields(data)} initialValues={{ number: nextBatchNumber }} onClose={closeDialog} onSave={(values) => saveBatch(values)} submitLabel="Save Batch" />}
      {dialog?.type === "editBatch" && <FormDialog key={dialog.record.number} title="Edit Batch" subtitle="Update registered batch and pricing details." fields={batchFields(data)} initialValues={{ ...dialog.record, quantity: String(dialog.record.quantity), purchasePrice: String(dialog.record.purchasePrice), sellingPrice: String(dialog.record.sellingPrice) }} onClose={closeDialog} onSave={(values) => saveBatch(values, dialog.record.number)} submitLabel="Save Changes" />}
      {dialog?.type === "supplier" && <FormDialog title="Add New Supplier" subtitle="Register a supplier and their primary contact details." fields={supplierFields} initialValues={{ status: "Active" }} onClose={closeDialog} onSave={(values) => saveSupplier(values)} submitLabel="Save Supplier" />}
      {dialog?.type === "editSupplier" && <FormDialog key={dialog.record.id} title="Edit Supplier" subtitle="Update supplier contact details and status." fields={supplierFields} initialValues={dialog.record} onClose={closeDialog} onSave={(values) => saveSupplier(values, dialog.record.id)} submitLabel="Save Changes" />}
      {dialog?.type === "adjust" && <InventoryAdjustmentDialog data={data} onClose={closeDialog} onSave={saveAdjustment} />}
      {dialog?.type === "threshold" && <FormDialog title="Minimum Stock Settings" subtitle="Set reorder and expiry notification thresholds." fields={thresholdFields(data)} initialValues={{ medicine: selectedThresholdMedicine?.name || "", minimum: String(selectedThresholdMedicine?.minimum || 1), expiryDays: String(data.settings.expiryAlertDays) }} onClose={closeDialog} onSave={saveThreshold} submitLabel="Save Settings" />}
      {dialog?.type === "medicine" && <FormDialog title="Add Medicine" subtitle="Create a catalog record for stock and purchasing workflows." fields={medicineFields} initialValues={{ status: "Active" }} onClose={closeDialog} onSave={(values) => saveMedicine(values)} submitLabel="Save Medicine" />}
      {dialog?.type === "editMedicine" && <FormDialog key={dialog.record.code} title="Edit Medicine" subtitle={`Update catalog details for ${dialog.record.code}.`} fields={medicineFields} initialValues={{ ...dialog.record, minimum: String(dialog.record.minimum), purchasePrice: String(dialog.record.purchasePrice), sellingPrice: String(dialog.record.sellingPrice) }} onClose={closeDialog} onSave={(values) => saveMedicine(values, dialog.record.code)} submitLabel="Save Changes" />}
      {dialog?.type === "purchase" && <PurchaseOrderDialog suppliers={data.suppliers} medicines={data.medicines} nextOrderNumber={nextOrderNumber} onClose={closeDialog} onSave={savePurchase} />}
      {dialog?.type === "editOrder" && <PurchaseOrderDialog key={dialog.record.number} suppliers={data.suppliers} medicines={data.medicines} order={dialog.record} onClose={closeDialog} onSave={savePurchase} />}
      {dialog?.type === "batchDetails" && <Modal title={dialog.record.number} subtitle="Medicine batch details" onClose={closeDialog} footer={<Button variant="secondary" onClick={closeDialog}>Close</Button>}><div className="detail-grid"><span>Medicine</span><strong>{dialog.record.medicine}</strong><span>Supplier</span><strong>{dialog.record.supplier || "—"}</strong><span>Manufacturing date</span><strong>{dialog.record.manufactured}</strong><span>Expiry date</span><strong>{dialog.record.expiry}</strong><span>Purchase price</span><strong>LKR {Number(dialog.record.purchasePrice).toFixed(2)}</strong><span>Selling price</span><strong>LKR {Number(dialog.record.sellingPrice).toFixed(2)}</strong><span>Quantity</span><strong>{Number(dialog.record.quantity).toLocaleString()}</strong><span>Status</span><Badge>{getBatchStatus(dialog.record, data.settings.expiryAlertDays)}</Badge></div></Modal>}
      {dialog?.type === "medicineDetails" && <Modal title={dialog.record.name} subtitle={`Medicine code: ${dialog.record.code}`} onClose={closeDialog} footer={<Button variant="secondary" onClick={closeDialog}>Close</Button>}><div className="detail-grid"><span>Category</span><strong>{dialog.record.category}</strong><span>Purchase price</span><strong>LKR {Number(dialog.record.purchasePrice).toFixed(2)}</strong><span>Selling price</span><strong>LKR {Number(dialog.record.sellingPrice).toFixed(2)}</strong><span>Available quantity</span><strong>{dialog.record.quantity.toLocaleString()} units</strong><span>Minimum stock</span><strong>{dialog.record.minimum} units</strong><span>Medicine status</span><Badge>{dialog.record.status}</Badge><span>Stock status</span><Badge>{dialog.record.stockStatus}</Badge></div><Panel title="Batch Stock"><Table columns={[{ key: "number", label: "BATCH NUMBER" }, { key: "expiry", label: "EXPIRY DATE" }, { key: "quantity", label: "QTY", render: (row) => row.quantity.toLocaleString() }, { key: "status", label: "STATUS", render: (row) => <Badge>{getBatchStatus(row, data.settings.expiryAlertDays)}</Badge> }]} rows={data.batches.filter((batch) => batch.medicineCode === dialog.record.code)} emptyText="No batches registered for this medicine." /></Panel></Modal>}
      {dialog?.type === "supplierDetails" && <Modal title={dialog.record.name} subtitle={`Supplier ID: ${dialog.record.id}`} onClose={closeDialog} footer={<Button variant="secondary" onClick={closeDialog}>Close</Button>}><div className="detail-grid"><span>Contact person</span><strong>{dialog.record.contact}</strong><span>Phone</span><strong>{dialog.record.phone}</strong><span>Email</span><strong>{dialog.record.email}</strong><span>Address</span><strong>{dialog.record.address}</strong><span>Registration number</span><strong>{dialog.record.registrationNumber || "—"}</strong><span>Status</span><Badge>{dialog.record.status}</Badge></div></Modal>}
      {dialog?.type === "supplierHistory" && <Modal title={`${dialog.record.name} Purchase History`} subtitle={`Purchase orders from supplier ${dialog.record.id}`} onClose={closeDialog} footer={<Button variant="secondary" onClick={closeDialog}>Close</Button>}><Table columns={[{ key: "number", label: "PO NUMBER" }, { key: "date", label: "ORDER DATE" }, { key: "items", label: "ITEMS", render: (row) => row.items.length }, { key: "total", label: "TOTAL", render: (row) => `LKR ${getPurchaseOrderTotal(row).toLocaleString("en-LK", { minimumFractionDigits: 2 })}` }, { key: "status", label: "STATUS", render: (row) => <Badge>{row.status}</Badge> }]} rows={data.orders.filter((order) => order.supplier === dialog.record.name)} emptyText="No purchase orders recorded for this supplier." /></Modal>}
      {dialog?.type === "toggleSupplier" && <Modal title={`${dialog.record.status === "Active" ? "Deactivate" : "Activate"} Supplier`} subtitle="Supplier purchase history will remain available." onClose={closeDialog} footer={<><Button variant="secondary" onClick={closeDialog}>Cancel</Button><Button variant={dialog.record.status === "Active" ? "danger" : "primary"} onClick={() => saveSupplier({ ...dialog.record, status: dialog.record.status === "Active" ? "Inactive" : "Active" }, dialog.record.id)}>{dialog.record.status === "Active" ? "Deactivate" : "Activate"}</Button></>}><p className="confirm-copy">Change <strong>{dialog.record.name}</strong> from <strong>{dialog.record.status}</strong> to <strong>{dialog.record.status === "Active" ? "Inactive" : "Active"}</strong>?</p></Modal>}
      {dialog?.type === "orderDetails" && <Modal title={dialog.record.number} subtitle={`Purchase order for ${dialog.record.supplier}`} onClose={closeDialog} footer={<><Button variant="secondary" onClick={closeDialog}>Close</Button>{["Approved", "Partially Received"].includes(dialog.record.status) && <Button onClick={() => { closeDialog(); navigate(`/stock-receiving?order=${encodeURIComponent(dialog.record.number)}`); }}>Receive Stock</Button>}</>}><div className="detail-grid"><span>Supplier</span><strong>{dialog.record.supplier}</strong><span>Order date</span><strong>{dialog.record.date}</strong><span>Expected delivery</span><strong>{dialog.record.expectedDate}</strong><span>Total amount</span><strong>LKR {getPurchaseOrderTotal(dialog.record).toLocaleString("en-LK", { minimumFractionDigits: 2 })}</strong><span>Status</span><Badge>{dialog.record.status}</Badge><span>Notes</span><strong>{dialog.record.notes || "—"}</strong></div><Table columns={[{ key: "medicine", label: "MEDICINE" }, { key: "ordered", label: "ORDERED", render: (row) => row.ordered.toLocaleString() }, { key: "received", label: "RECEIVED", render: (row) => row.received.toLocaleString() }, { key: "unitPrice", label: "UNIT PRICE", render: (row) => `LKR ${row.unitPrice.toFixed(2)}` }, { key: "total", label: "LINE TOTAL", render: (row) => `LKR ${(row.ordered * row.unitPrice).toLocaleString("en-LK", { minimumFractionDigits: 2 })}` }]} rows={dialog.record.items} /></Modal>}
      {dialog?.type === "cancelOrder" && <Modal title="Cancel Purchase Order" subtitle="Cancelled orders remain available in purchase history." onClose={closeDialog} footer={<><Button variant="secondary" onClick={closeDialog}>Keep Order</Button><Button variant="danger" onClick={() => changeOrderStatus(dialog.record, "Cancelled")}>Confirm Cancellation</Button></>}><p className="confirm-copy">Cancel <strong>{dialog.record.number}</strong> from <strong>{dialog.record.supplier}</strong>?</p></Modal>}
      {dialog?.type === "alertDetails" && <Modal title={dialog.record.medicine} subtitle="Stock alert details" onClose={closeDialog} footer={<Button variant="secondary" onClick={closeDialog}>Close</Button>}><div className="detail-grid"><span>Medicine code</span><strong>{dialog.record.code}</strong><span>Current quantity</span><strong>{dialog.record.quantity.toLocaleString()} units</strong><span>Minimum stock</span><strong>{dialog.record.minimum} units</strong><span>Status</span><Badge>{dialog.record.stockStatus}</Badge></div></Modal>}
      {dialog?.type === "removeExpired" && <Modal title="Remove Expired Stock" subtitle="Confirm removal to log expired inventory." onClose={closeDialog} footer={<><Button variant="secondary" onClick={closeDialog}>Cancel</Button><Button variant="danger" onClick={() => removeExpiredStock(dialog.record)}>Confirm Removal</Button></>}><p className="confirm-copy">Remove <strong>{dialog.record.medicine}</strong> batch <strong>{dialog.record.number || dialog.record.batch}</strong> from available stock? The removed batch will remain in the expiry record.</p></Modal>}
      {toast && <div className="inventory-toast" role="status"><Check size={15} />{toast}<button type="button" aria-label="Dismiss notification" onClick={() => setToast("")}><X size={14} /></button></div>}
    </div>
  );
}
