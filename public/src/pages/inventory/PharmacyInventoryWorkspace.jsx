import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Check } from "lucide-react";
import { PharmacyInventoryBadge, PharmacyInventoryButton, PharmacyInventoryFormDialog, PharmacyInventoryAdjustmentDialog, PharmacyInventoryModal, PharmacyInventoryPanel, PharmacyInventoryPurchaseOrderDialog, PharmacyInventoryTable } from "./components/PharmacyInventoryUI.jsx";
import ActionButton from "../../components/common/ActionButton";
import {
  batchFields,
  getBatchStatus,
  getPurchaseOrderTotal,
  supplierFields,
  thresholdFields,
} from "./PharmacyInventoryData.js";
import {
  inventoryApi,
  loadInventoryWorkspace,
  persistExpiryAlertDays,
} from "../../services/inventoryApi";
import PharmacyInventoryAlertsPage from "./pages/PharmacyInventoryAlertsPage.jsx";
import PharmacyInventoryBatchOverviewPage from "./pages/PharmacyInventoryBatchOverviewPage.jsx";
import PharmacyInventoryExpiryMonitoringPage from "./pages/PharmacyInventoryExpiryMonitoringPage.jsx";
import PharmacyInventoryPurchaseOrdersPage from "./pages/PharmacyInventoryPurchaseOrdersPage.jsx";
import PharmacyInventoryStockLevelsPage from "./pages/PharmacyInventoryStockLevelsPage.jsx";
import PharmacyInventoryStockReceivingPage from "./pages/PharmacyInventoryStockReceivingPage.jsx";
import PharmacyInventorySupplierDirectoryPage from "./pages/PharmacyInventorySupplierDirectoryPage.jsx";


function nextSequence(records, prefix, key) {
  const suffixes = records.map((record) => {
    const match = String(record[key] || "").match(/(\d+)$/);
    return match?.[1] || "";
  });
  const max = suffixes.reduce((highest, suffix) => Math.max(highest, Number(suffix) || 0), 0);
  const width = Math.max(3, ...suffixes.map((suffix) => suffix.length));
  return `${prefix}${String(max + 1).padStart(width, "0")}`;
}

export default function PharmacyInventoryWorkspace() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState({
    medicines: [],
    batches: [],
    suppliers: [],
    orders: [],
    receipts: [],
    movements: [],
    alerts: [],
    settings: { expiryAlertDays: 30 },
  });
  const [loadedPage, setLoadedPage] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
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
  const loading = refreshing || loadedPage !== page;

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);
  const fetchData = useCallback(
    () => loadInventoryWorkspace({ scanAlerts: page === "alerts" }),
    [page],
  );
  const refreshData = useCallback(async () => {
    setRefreshing(true);
    setLoadError("");
    try {
      setData(await fetchData());
      setLoadedPage(page);
    } catch (error) {
      setLoadError(error.message);
      setLoadedPage(page);
    } finally {
      setRefreshing(false);
    }
  }, [fetchData, page]);

  useEffect(() => {
    let active = true;
    fetchData()
      .then((nextData) => {
        if (active) {
          setData(nextData);
          setLoadError("");
          setLoadedPage(page);
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(error.message);
          setLoadedPage(page);
        }
      });
    return () => {
      active = false;
    };
  }, [fetchData, page]);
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

  async function saveBatch(values, editingNumber = null) {
    const medicine = data.medicines.find((item) => item.name === values.medicine);
    if (!medicine) return "Select an active medicine from the medicine list.";
    if (data.batches.some((batch) => batch.number.toLowerCase() === values.number.trim().toLowerCase() && batch.number !== editingNumber)) {
      return "That batch number is already registered.";
    }
    const body = {
      batchNumber: values.number.trim(),
      manufacturedOn: values.manufactured,
      expiryDate: values.expiry,
      purchasePrice: String(values.purchasePrice),
      quantity: String(values.quantity),
    };
    if (editingNumber) {
      const batch = data.batches.find((item) => item.number === editingNumber);
      await inventoryApi.request(`/batches/${batch.databaseId}`, {
        method: "PUT",
        body,
      });
    } else {
      await inventoryApi.request("/batches", {
        method: "POST",
        body: { ...body, medicineId: medicine.databaseId },
      });
    }
    await refreshData();
    setDialog(null);
    notify(editingNumber ? "Batch details updated." : "New medicine batch registered.");
  }

  async function saveSupplier(values, supplierCode = null) {
    const currentSupplier = data.suppliers.find((item) => item.id === supplierCode);
    const duplicate = data.suppliers.find((supplier) =>
      supplier.id !== supplierCode &&
      (supplier.name.toLowerCase() === values.name.trim().toLowerCase() ||
        (values.email && supplier.email.toLowerCase() === values.email.trim().toLowerCase())),
    );
    if (duplicate) return "A supplier with that name or email address already exists.";
    const body = {
      ...(currentSupplier ? {} : {
        supplierCode: nextSequence(data.suppliers, "SUP-", "id"),
      }),
      name: values.name.trim(),
      contactName: values.contact.trim() || null,
      phone: values.phone.trim() || null,
      email: values.email.trim() || null,
      address: values.address.trim() || null,
      registrationNumber: values.registrationNumber.trim() || null,
    };
    let supplier;
    if (currentSupplier) {
      supplier = await inventoryApi.request(
        `/suppliers/${currentSupplier.databaseId}`,
        { method: "PUT", body }
      );
    } else {
      supplier = await inventoryApi.request("/suppliers", {
        method: "POST",
        body,
      });
    }
    const wantedStatus = values.status === "Inactive" ? "INACTIVE" : "ACTIVE";
    if (supplier.status !== wantedStatus) {
      await inventoryApi.request(`/suppliers/${supplier.id}/status`, {
        method: "PATCH",
        body: { status: wantedStatus },
      });
    }
    await refreshData();
    setDialog(null);
    notify(currentSupplier ? "Supplier details updated." : "Supplier saved to the directory.");
  }

  async function savePurchase(values) {
    const supplier = data.suppliers.find((item) => item.name === values.supplier && item.status === "Active");
    if (!supplier) return "Select an active supplier before saving the purchase order.";
    if (values.items.some((item) => !data.medicines.some((medicine) => medicine.code === item.medicineCode && medicine.status === "Active"))) {
      return "All purchase order items must use active medicines.";
    }
    const editingOrder = data.orders.find((item) => item.number === values.number);
    const body = {
      supplierId: supplier.databaseId,
      orderDate: values.date,
      expectedDate: values.expectedDate || null,
      currency: "LKR",
      notes: values.notes.trim() || null,
      items: values.items.map((item) => ({
        medicineId: data.medicines.find(
          (medicine) => medicine.code === item.medicineCode
        ).databaseId,
        orderedQuantity: String(item.quantity),
        unitCost: String(item.unitPrice),
        taxRate: "0",
      })),
    };
    const order = editingOrder
      ? await inventoryApi.request(
          `/purchase-orders/${editingOrder.databaseId}`,
          { method: "PUT", body }
        )
      : await inventoryApi.request("/purchase-orders", {
          method: "POST",
          body,
        });
    const saveAsDraft = values.draft === true || values.draft === "Draft";
    if (!saveAsDraft && order.status === "DRAFT") {
      await inventoryApi.request(`/purchase-orders/${order.id}/submit`, {
        method: "POST",
        body: {},
      });
    }
    await refreshData();
    setDialog(null);
    notify(editingOrder ? "Purchase order updated." : saveAsDraft ? "Purchase order saved as a draft." : "Purchase order submitted and marked pending.");
  }

  async function changeOrderStatus(order, nextStatus) {
    const actions = {
      Pending: "submit",
      Approved: "approve",
      Cancelled: "cancel",
    };
    const action = actions[nextStatus];
    if (!action) {
      notify(`Cannot change ${order.number} to ${nextStatus}.`);
      return;
    }
    try {
      await inventoryApi.request(
        `/purchase-orders/${order.databaseId}/${action}`,
        { method: "POST", body: {} }
      );
      await refreshData();
      setDialog(null);
      notify(`${order.number} is now ${nextStatus.toLowerCase()}.`);
    } catch (error) {
      notify(error.message);
    }
  }

  async function saveAdjustment(values) {
    const batch = data.batches.find((item) => item.number === values.batchNumber);
    if (!batch) return "Select a registered batch.";
    const status = getBatchStatus(batch, data.settings.expiryAlertDays);
    if (status === "Expired" || status === "Removed") return "Expired or removed stock cannot be adjusted into available inventory.";
    const amount = Number(values.quantity);
    const currentQuantity = batch.saleableQuantity;
    if (!Number.isInteger(amount) || amount <= 0) return "Adjustment quantity must be a positive whole number.";
    if (values.direction === "Stock Removal (-)" && amount > currentQuantity) return "Removal quantity cannot exceed the batch's saleable quantity.";
    const countedQuantity = currentQuantity + (values.direction === "Stock Addition (+)" ? amount : -amount);
    const reason = `${values.reason}${values.notes ? ` — ${values.notes}` : ""}`;
    await inventoryApi.request("/stock/adjustments", {
      method: "POST",
      body: {
        reason,
        items: [{
          batchId: batch.databaseId,
          stockBucket: "SALEABLE",
          countedQuantity: String(countedQuantity),
        }],
      },
    });
    await refreshData();
    setDialog(null);
    notify("Stock adjustment recorded in batch stock and movement history.");
  }

  async function saveReceiving(orderNumber, lines, receiptDate, notes) {
    const order = data.orders.find((item) => item.number === orderNumber);
    if (!order || !["Approved", "Partially Received"].includes(order.status)) {
      throw new Error("Only approved purchase orders can be received.");
    }
    for (const line of lines) {
      const received = Number(line.quantity || 0);
      const damaged = Number(line.damaged || 0);
      if (!Number.isInteger(received) || received < 0 || received > line.ordered || !Number.isInteger(damaged) || damaged < 0 || damaged > received) {
        throw new Error(`Received or damaged quantity is invalid for ${line.medicine}.`);
      }
      if (received > 0 && (!line.batch.trim() || !line.manufactured || !line.expiry || line.manufactured >= line.expiry)) {
        throw new Error(`Valid batch and date details are required for ${line.medicine}.`);
      }
    }
    const receivedLines = lines.filter((line) => Number(line.quantity) > 0);
    if (!receivedLines.length) {
      throw new Error("Enter a received quantity for at least one medicine.");
    }
    const receipt = await inventoryApi.request("/goods-receipts", {
      method: "POST",
      body: {
        purchaseOrderId: order.databaseId,
        supplierDeliveryNumber: null,
        receivedAt: receiptDate,
        notes: notes.trim() || null,
        items: receivedLines.map((line) => ({
          purchaseOrderItemId: line.purchaseOrderItemId,
          batchNumber: line.batch.trim(),
          manufacturedOn: line.manufactured,
          expiryDate: line.expiry,
          receivedQuantity: String(line.quantity),
          damagedQuantity: String(line.damaged || 0),
          actualUnitCost: String(line.price),
        })),
      },
    });
    await inventoryApi.request(`/goods-receipts/${receipt.id}/confirm`, {
      method: "POST",
      body: {},
    });
    await refreshData();
    setDialog(null);
    notify("Receiving confirmed. Accepted stock, batches, purchase order status, and history were updated.");
  }

  async function saveThreshold(values) {
    const minimum = Number(values.minimum);
    const expiryAlertDays = Number(values.expiryDays);
    if (!Number.isInteger(minimum) || minimum < 1 || !Number.isInteger(expiryAlertDays) || expiryAlertDays < 1 || expiryAlertDays > 365) {
      return "Stock threshold and expiry alert days must be positive whole numbers.";
    }
    const medicine = data.medicines.find((item) => item.name === values.medicine);
    if (!medicine) return "Select a medicine from the inventory.";
    await inventoryApi.request(
      `/alerts/medicines/${medicine.databaseId}/minimum-stock`,
      {
        method: "PUT",
        body: { minimumStockLevel: String(minimum) },
      }
    );
    persistExpiryAlertDays(expiryAlertDays);
    await refreshData();
    setDialog(null);
    notify("Minimum stock and expiry alert settings saved.");
  }

  async function removeExpiredStock(batch) {
    const currentBatch = data.batches.find((item) => item.number === batch.number);
    if (!currentBatch || getBatchStatus(currentBatch, data.settings.expiryAlertDays) !== "Expired" || currentBatch.quantity <= 0) {
      notify("Only expired batches with remaining stock can be removed.");
      setDialog(null);
      return;
    }
    try {
      await inventoryApi.request(`/expiry/${currentBatch.databaseId}/remove`, {
        method: "POST",
        body: { reason: "Expired stock removed from active inventory" },
      });
      await refreshData();
    } catch (error) {
      notify(error.message);
      return;
    }
    setDialog(null);
    notify("Expired stock removed from available inventory; the removed batch remains in the expiry register.");
  }

  const closeDialog = () => setDialog(null);
  const toggleSupplierStatus = async (supplier) => {
    try {
      await saveSupplier(
        {
          ...supplier,
          status: supplier.status === "Active" ? "Inactive" : "Active",
        },
        supplier.id
      );
    } catch (error) {
      notify(error.message);
    }
  };
  const selectedThresholdMedicine = data.medicines.find((medicine) => medicine.name === dialog?.record?.medicine) || data.medicines[0];
  const nextOrderNumber = nextSequence(data.orders, "PO-2026-", "number");
  const nextBatchNumber = `BCH-2026-${String(data.batches.reduce((max, batch) => Math.max(max, Number(batch.number.slice(-3)) || 0), 0) + 1).padStart(3, "0")}`;

  return (
    <div className="flex min-w-0 flex-col gap-6 text-body-text">
      {loading ? (
        <div className="rounded-lg border border-divider bg-white p-6 text-sm text-muted" role="status">
          Loading inventory data from the pharmacy server...
        </div>
      ) : loadError ? (
        <div className="rounded-lg border border-danger/20 bg-danger-light p-6 text-sm text-danger" role="alert">
          <p>{loadError}</p>
          <button className="mt-3 font-semibold underline" type="button" onClick={refreshData}>Retry loading inventory</button>
        </div>
      ) : <>
      {page === "batches" && <PharmacyInventoryBatchOverviewPage data={data} onDialog={openDialog} notify={notify} />}
      {page === "expiry" && <PharmacyInventoryExpiryMonitoringPage key={searchParams.get("status") || "all"} data={data} onDialog={openDialog} initialStatus={searchParams.get("status") || ""} />}
      {page === "inventory" && <PharmacyInventoryStockLevelsPage data={data} onDialog={openDialog} />}
      {page === "suppliers" && <PharmacyInventorySupplierDirectoryPage data={data} onDialog={openDialog} />}
      {page === "purchases" && <PharmacyInventoryPurchaseOrdersPage data={data} onDialog={openDialog} navigate={navigate} onStatusChange={changeOrderStatus} />}
      {page === "receiving" && <PharmacyInventoryStockReceivingPage key={`${searchParams.get("order") || ""}-${data.orders.map((order) => `${order.number}:${order.status}:${order.items.map((item) => item.received).join(",")}`).join("|")}`} data={data} selectedOrderNumber={searchParams.get("order") || ""} onSelectOrder={(number) => setSearchParams(number ? { order: number } : {})} onReceive={saveReceiving} notify={notify} />}
      {page === "alerts" && <PharmacyInventoryAlertsPage data={data} onDialog={openDialog} search={searchParams.get("q") || ""} />}
      {dialog?.type === "batch" && <PharmacyInventoryFormDialog title="Register New Batch" subtitle="Record medicine, purchase price, quantity, and expiry details." fields={batchFields(data)} initialValues={{ number: nextBatchNumber }} onClose={closeDialog} onSave={(values) => saveBatch(values)} submitLabel="Save Batch" />}
      {dialog?.type === "editBatch" && <PharmacyInventoryFormDialog key={dialog.record.number} title="Edit Batch" subtitle="Update registered batch and purchase price details." fields={batchFields(data)} initialValues={{ ...dialog.record, quantity: String(dialog.record.quantity), purchasePrice: String(dialog.record.purchasePrice) }} onClose={closeDialog} onSave={(values) => saveBatch(values, dialog.record.number)} submitLabel="Save Changes" />}
      {dialog?.type === "supplier" && <PharmacyInventoryFormDialog title="Add New Supplier" subtitle="Register a supplier and their primary contact details." fields={supplierFields} initialValues={{ status: "Active" }} onClose={closeDialog} onSave={(values) => saveSupplier(values)} submitLabel="Save Supplier" />}
      {dialog?.type === "editSupplier" && <PharmacyInventoryFormDialog key={dialog.record.id} title="Edit Supplier" subtitle="Update supplier contact details and status." fields={supplierFields} initialValues={dialog.record} onClose={closeDialog} onSave={(values) => saveSupplier(values, dialog.record.id)} submitLabel="Save Changes" />}
      {dialog?.type === "adjust" && <PharmacyInventoryAdjustmentDialog data={data} onClose={closeDialog} onSave={saveAdjustment} />}
      {dialog?.type === "threshold" && <PharmacyInventoryFormDialog title="Minimum Stock Settings" subtitle="Set reorder and expiry notification thresholds." fields={thresholdFields(data)} initialValues={{ medicine: selectedThresholdMedicine?.name || "", minimum: String(selectedThresholdMedicine?.minimum || 1), expiryDays: String(data.settings.expiryAlertDays) }} onClose={closeDialog} onSave={saveThreshold} submitLabel="Save Settings" />}
      {dialog?.type === "purchase" && <PharmacyInventoryPurchaseOrderDialog suppliers={data.suppliers} medicines={data.medicines} nextOrderNumber={nextOrderNumber} onClose={closeDialog} onSave={savePurchase} />}
      {dialog?.type === "editOrder" && <PharmacyInventoryPurchaseOrderDialog key={dialog.record.number} suppliers={data.suppliers} medicines={data.medicines} order={dialog.record} onClose={closeDialog} onSave={savePurchase} />}
      {dialog?.type === "batchDetails" && <PharmacyInventoryModal title={dialog.record.number} subtitle="Medicine batch details" onClose={closeDialog} footer={<PharmacyInventoryButton variant="secondary" onClick={closeDialog}>Close</PharmacyInventoryButton>}><div className="grid grid-cols-[minmax(110px,1fr)_2fr] gap-x-4 gap-y-3 px-6 py-4 text-sm [&>span]:text-label [&>span]:text-muted [&>strong]:font-medium [&>strong]:text-body-text"><span>Medicine</span><strong>{dialog.record.medicine}</strong><span>Supplier</span><strong>{dialog.record.supplier || "—"}</strong><span>Manufacturing date</span><strong>{dialog.record.manufactured}</strong><span>Expiry date</span><strong>{dialog.record.expiry}</strong><span>Purchase price</span><strong>LKR {Number(dialog.record.purchasePrice).toFixed(2)}</strong><span>Selling price</span><strong>LKR {Number(dialog.record.sellingPrice).toFixed(2)}</strong><span>Quantity</span><strong>{Number(dialog.record.quantity).toLocaleString()}</strong><span>Status</span><PharmacyInventoryBadge>{getBatchStatus(dialog.record, data.settings.expiryAlertDays)}</PharmacyInventoryBadge></div></PharmacyInventoryModal>}
      {dialog?.type === "medicineDetails" && <PharmacyInventoryModal title={dialog.record.name} subtitle={`Medicine code: ${dialog.record.code}`} onClose={closeDialog} footer={<PharmacyInventoryButton variant="secondary" onClick={closeDialog}>Close</PharmacyInventoryButton>}><div className="grid grid-cols-[minmax(110px,1fr)_2fr] gap-x-4 gap-y-3 px-6 py-4 text-sm [&>span]:text-label [&>span]:text-muted [&>strong]:font-medium [&>strong]:text-body-text"><span>Category</span><strong>{dialog.record.category}</strong><span>Purchase price</span><strong>LKR {Number(dialog.record.purchasePrice).toFixed(2)}</strong><span>Selling price</span><strong>LKR {Number(dialog.record.sellingPrice).toFixed(2)}</strong><span>Available quantity</span><strong>{dialog.record.quantity.toLocaleString()} units</strong><span>Minimum stock</span><strong>{dialog.record.minimum} units</strong><span>Medicine status</span><PharmacyInventoryBadge>{dialog.record.status}</PharmacyInventoryBadge><span>Stock status</span><PharmacyInventoryBadge>{dialog.record.stockStatus}</PharmacyInventoryBadge></div><PharmacyInventoryPanel title="Batch Stock"><PharmacyInventoryTable columns={[{ key: "number", label: "BATCH NUMBER" }, { key: "expiry", label: "EXPIRY DATE" }, { key: "quantity", label: "QTY", render: (row) => row.quantity.toLocaleString() }, { key: "status", label: "STATUS", render: (row) => <PharmacyInventoryBadge>{getBatchStatus(row, data.settings.expiryAlertDays)}</PharmacyInventoryBadge> }]} rows={data.batches.filter((batch) => batch.medicineCode === dialog.record.code)} emptyText="No batches registered for this medicine." /></PharmacyInventoryPanel></PharmacyInventoryModal>}
      {dialog?.type === "supplierDetails" && <PharmacyInventoryModal title={dialog.record.name} subtitle={`Supplier ID: ${dialog.record.id}`} onClose={closeDialog} footer={<PharmacyInventoryButton variant="secondary" onClick={closeDialog}>Close</PharmacyInventoryButton>}><div className="grid grid-cols-[minmax(110px,1fr)_2fr] gap-x-4 gap-y-3 px-6 py-4 text-sm [&>span]:text-label [&>span]:text-muted [&>strong]:font-medium [&>strong]:text-body-text"><span>Contact person</span><strong>{dialog.record.contact}</strong><span>Phone</span><strong>{dialog.record.phone}</strong><span>Email</span><strong>{dialog.record.email}</strong><span>Address</span><strong>{dialog.record.address}</strong><span>Registration number</span><strong>{dialog.record.registrationNumber || "—"}</strong><span>Status</span><PharmacyInventoryBadge>{dialog.record.status}</PharmacyInventoryBadge></div></PharmacyInventoryModal>}
      {dialog?.type === "supplierHistory" && <PharmacyInventoryModal title={`${dialog.record.name} Purchase History`} subtitle={`Purchase orders from supplier ${dialog.record.id}`} onClose={closeDialog} footer={<PharmacyInventoryButton variant="secondary" onClick={closeDialog}>Close</PharmacyInventoryButton>}><PharmacyInventoryTable columns={[{ key: "number", label: "PO NUMBER" }, { key: "date", label: "ORDER DATE" }, { key: "items", label: "ITEMS", render: (row) => row.items.length }, { key: "total", label: "TOTAL", render: (row) => `LKR ${getPurchaseOrderTotal(row).toLocaleString("en-LK", { minimumFractionDigits: 2 })}` }, { key: "status", label: "STATUS", render: (row) => <PharmacyInventoryBadge>{row.status}</PharmacyInventoryBadge> }]} rows={data.orders.filter((order) => order.supplier === dialog.record.name)} emptyText="No purchase orders recorded for this supplier." /></PharmacyInventoryModal>}
      {dialog?.type === "toggleSupplier" && <PharmacyInventoryModal title={`${dialog.record.status === "Active" ? "Deactivate" : "Activate"} Supplier`} subtitle="Supplier purchase history will remain available." onClose={closeDialog} footer={<><PharmacyInventoryButton variant="secondary" onClick={closeDialog}>Cancel</PharmacyInventoryButton><PharmacyInventoryButton variant={dialog.record.status === "Active" ? "danger" : "primary"} onClick={() => toggleSupplierStatus(dialog.record)}>{dialog.record.status === "Active" ? "Deactivate" : "Activate"}</PharmacyInventoryButton></>}><p className="px-6 py-3 text-body leading-6 text-muted [&_strong]:text-body-text">Change <strong>{dialog.record.name}</strong> from <strong>{dialog.record.status}</strong> to <strong>{dialog.record.status === "Active" ? "Inactive" : "Active"}</strong>?</p></PharmacyInventoryModal>}
      {dialog?.type === "orderDetails" && <PharmacyInventoryModal title={dialog.record.number} subtitle={`Purchase order for ${dialog.record.supplier}`} onClose={closeDialog} footer={<><PharmacyInventoryButton variant="secondary" onClick={closeDialog}>Close</PharmacyInventoryButton>{["Approved", "Partially Received"].includes(dialog.record.status) && <PharmacyInventoryButton onClick={() => { closeDialog(); navigate(`/stock-receiving?order=${encodeURIComponent(dialog.record.number)}`); }}>Receive Stock</PharmacyInventoryButton>}</>}><div className="grid grid-cols-[minmax(110px,1fr)_2fr] gap-x-4 gap-y-3 px-6 py-4 text-sm [&>span]:text-label [&>span]:text-muted [&>strong]:font-medium [&>strong]:text-body-text"><span>Supplier</span><strong>{dialog.record.supplier}</strong><span>Order date</span><strong>{dialog.record.date}</strong><span>Expected delivery</span><strong>{dialog.record.expectedDate}</strong><span>Total amount</span><strong>LKR {getPurchaseOrderTotal(dialog.record).toLocaleString("en-LK", { minimumFractionDigits: 2 })}</strong><span>Status</span><PharmacyInventoryBadge>{dialog.record.status}</PharmacyInventoryBadge><span>Notes</span><strong>{dialog.record.notes || "—"}</strong></div><PharmacyInventoryTable columns={[{ key: "medicine", label: "MEDICINE" }, { key: "ordered", label: "ORDERED", render: (row) => row.ordered.toLocaleString() }, { key: "received", label: "RECEIVED", render: (row) => row.received.toLocaleString() }, { key: "unitPrice", label: "UNIT PRICE", render: (row) => `LKR ${row.unitPrice.toFixed(2)}` }, { key: "total", label: "LINE TOTAL", render: (row) => `LKR ${(row.ordered * row.unitPrice).toLocaleString("en-LK", { minimumFractionDigits: 2 })}` }]} rows={dialog.record.items} /></PharmacyInventoryModal>}
      {dialog?.type === "cancelOrder" && <PharmacyInventoryModal title="Cancel Purchase Order" subtitle="Cancelled orders remain available in purchase history." onClose={closeDialog} footer={<><PharmacyInventoryButton variant="secondary" onClick={closeDialog}>Keep Order</PharmacyInventoryButton><PharmacyInventoryButton variant="danger" onClick={() => changeOrderStatus(dialog.record, "Cancelled")}>Confirm Cancellation</PharmacyInventoryButton></>}><p className="px-6 py-3 text-body leading-6 text-muted [&_strong]:text-body-text">Cancel <strong>{dialog.record.number}</strong> from <strong>{dialog.record.supplier}</strong>?</p></PharmacyInventoryModal>}
      {dialog?.type === "alertDetails" && <PharmacyInventoryModal title={dialog.record.medicine} subtitle="Stock alert details" onClose={closeDialog} footer={<PharmacyInventoryButton variant="secondary" onClick={closeDialog}>Close</PharmacyInventoryButton>}><div className="grid grid-cols-[minmax(110px,1fr)_2fr] gap-x-4 gap-y-3 px-6 py-4 text-sm [&>span]:text-label [&>span]:text-muted [&>strong]:font-medium [&>strong]:text-body-text"><span>Medicine code</span><strong>{dialog.record.code}</strong><span>Current quantity</span><strong>{dialog.record.quantity.toLocaleString()} units</strong><span>Minimum stock</span><strong>{dialog.record.minimum} units</strong><span>Status</span><PharmacyInventoryBadge>{dialog.record.stockStatus}</PharmacyInventoryBadge></div></PharmacyInventoryModal>}
      {dialog?.type === "removeExpired" && <PharmacyInventoryModal title="Remove Expired Stock" subtitle="Confirm removal to log expired inventory." onClose={closeDialog} footer={<><PharmacyInventoryButton variant="secondary" onClick={closeDialog}>Cancel</PharmacyInventoryButton><PharmacyInventoryButton variant="danger" onClick={() => removeExpiredStock(dialog.record)}>Confirm Removal</PharmacyInventoryButton></>}><p className="px-6 py-3 text-body leading-6 text-muted [&_strong]:text-body-text">Remove <strong>{dialog.record.medicine}</strong> batch <strong>{dialog.record.number || dialog.record.batch}</strong> from available stock? The removed batch will remain in the expiry record.</p></PharmacyInventoryModal>}
      </>}
      {toast && <div className="fixed bottom-4 right-4 z-[90] flex items-center gap-3 rounded-lg bg-success px-4 py-3 text-sm text-white shadow-lg" role="status"><Check size={15} />{toast}<ActionButton action="dismiss" label="Dismiss notification" className="!size-7 !bg-white/10 !text-white enabled:hover:!bg-white/20" onClick={() => setToast("")} /></div>}
    </div>
  );
}


