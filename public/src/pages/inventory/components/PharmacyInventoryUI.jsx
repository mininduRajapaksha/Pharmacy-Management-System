import { useState } from "react";
import { Plus } from "lucide-react";
import Button from "../../../components/common/Button";
import ActionButton from "../../../components/common/ActionButton";
import InputField from "../../../components/common/InputField";
import Select from "../../../components/common/Select";
import StatusBadge from "../../../components/common/StatusBadge";
import SharedTable from "../../../components/common/Table";
import { Modal as SharedModal } from "../../../components/common/Overlays";
import Textarea from "../../../components/common/Textarea";
import { getBatchStatus, getTodayString } from "../PharmacyInventoryData.js";

export function PharmacyInventoryPageIntro({ title, subtitle, actions }) {
  return (
    <div className="flex min-h-11 flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-main-heading font-semibold text-body-text">{title}</h1>
        {subtitle && <p className="mt-1 text-body text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function PharmacyInventoryButton({ children, variant = "primary", onClick, icon: Icon, type = "button", disabled = false, className = "" }) {
  const buttonVariant = variant === "success" ? "success" : variant;
  return (
    <Button type={type} variant={buttonVariant} onClick={onClick} disabled={disabled} className={className} icon={Icon ? <Icon size={16} strokeWidth={2} /> : undefined}>
      {children}
    </Button>
  );
}

export function PharmacyInventoryStatCards({ stats, plain = false }) {
  const colors = {
    blue: "border-primary/50 bg-white",
    green: "border-success/50 bg-white",
    orange: "border-warning/60 bg-white",
    red: "border-danger/50 bg-white",
    slate: "border-divider bg-white",
    teal: "border-primary/40 bg-white",
  };

  return (
    <section className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${stats.length === 5 ? "xl:grid-cols-5" : "xl:grid-cols-4"}`} aria-label="Summary">
      {stats.map((stat) => {
        const Icon = stat.icon;
        const noteParts = stat.note?.split("|") ?? [];
        const badge = noteParts.length > 1 ? noteParts[0] : "";
        const note = noteParts.length > 1 ? noteParts[1] : noteParts[0];
        return (
          <article className={`flex min-h-[96px] items-start justify-between gap-3 rounded-lg border p-4 ${colors[stat.color] || colors.slate} ${plain ? "min-h-[76px]" : ""}`} key={stat.label}>
            <div className="flex min-w-0 flex-col">
              <span className="text-label font-medium text-muted">{stat.label}</span>
              <strong className="mt-1 text-2xl font-semibold text-body-text">{stat.value}</strong>
              {stat.note && <small className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">{badge && <span className="rounded-full bg-success/10 px-2 py-0.5 font-medium text-success">{badge}</span>}{note || badge}</small>}
            </div>
            {Icon && <span className={`inline-flex size-8 shrink-0 items-center justify-center rounded-md ${stat.color === "green" ? "bg-success/10 text-success" : stat.color === "orange" ? "bg-warning/10 text-warning" : stat.color === "red" ? "bg-danger-light text-danger" : stat.color === "slate" ? "bg-table-header text-muted" : "bg-primary-light text-primary"}`}><Icon size={17} strokeWidth={2} /></span>}
          </article>
        );
      })}
    </section>
  );
}

export function PharmacyInventoryPanel({ id, title, subtitle, action, children, className = "" }) {
  return (
    <section id={id} className={`min-w-0 overflow-hidden rounded-xl border border-divider bg-white ${className}`}>
      {(title || action) && (
        <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-3">
          <div>
            {title && <h2 className="text-section-heading font-semibold text-body-text">{title}</h2>}
            {subtitle && <p className="mt-1 text-body text-muted">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function PharmacyInventoryBadge({ children }) {
  const tone = String(children).toLowerCase();
  const variant = /expired|out of stock|cancelled|removed/.test(tone)
    ? "error"
    : /near expiry|low stock|partially received/.test(tone)
      ? "warning"
      : /pending|draft|approved|adjustment/.test(tone)
        ? "info"
        : /inactive/.test(tone)
          ? "neutral"
          : "success";
  return <StatusBadge variant={variant} label={children} />;
}

export function PharmacyInventoryTable({ columns, rows, emptyText = "No matching records." }) {
  const sharedColumns = columns.map((column) => ({
    ...column,
    headerClassName: "bg-table-header text-xs uppercase tracking-wide",
    cellClassName: "text-sm",
  }));
  return (
    <SharedTable
      columns={sharedColumns}
      data={rows}
      rowKey={(row, index) => row.id || row.number || row.transaction || row.code || row.medicine || row.supplier || String(index)}
      emptyTitle={emptyText}
      emptyDescription=""
      className="rounded-none border-0"
    />
  );
}

export function PharmacyInventoryModal({ title, subtitle, onClose, children, footer }) {
  return (
    <SharedModal isOpen onClose={onClose} title={title} size="lg" footer={footer}>
      {subtitle && <p className="mb-4 text-body text-muted">{subtitle}</p>}
      {children}
    </SharedModal>
  );
}

export function PharmacyInventoryFormDialog({ title, subtitle, fields, onClose, onSave, submitLabel = "Save", initialValues = {} }) {
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const requiredField = fields.find((field) => field.required !== false && !String(values[field.name] || "").trim());
    if (requiredField) {
      setError(`${requiredField.label} is required.`);
      return;
    }
    const invalidNumber = fields.find((field) => field.type === "number" && (Number.isNaN(Number(values[field.name])) || Number(values[field.name]) < Number(field.min || 0)));
    if (invalidNumber) {
      setError(`${invalidNumber.label} must be at least ${invalidNumber.min || 0}.`);
      return;
    }
    if (values.manufactured && values.expiry && values.manufactured >= values.expiry) {
      setError("Manufacturing date must be before the expiry date.");
      return;
    }
    setSaving(true);
    try {
      const result = await onSave(values);
      if (typeof result === "string") setError(result);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <PharmacyInventoryModal title={title} subtitle={subtitle} onClose={onClose}>
      <form className="space-y-5" onSubmit={submit}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {fields.map((field) => {
            const commonProps = {
              label: field.label,
              required: field.required !== false,
              disabled: field.disabled,
              value: values[field.name] || "",
              onChange: (value) => { setError(""); setValues((previous) => ({ ...previous, [field.name]: value })); },
              className: field.wide ? "sm:col-span-2" : "",
            };
            if (field.options) {
              return <Select key={field.name} {...commonProps} options={field.options} placeholder={field.placeholder || `Select ${field.label.toLowerCase()}`} />;
            }
            if (field.type === "textarea") {
              return <Textarea key={field.name} {...commonProps} rows={3} placeholder={field.placeholder || ""} />;
            }
            return <InputField key={field.name} {...commonProps} type={field.type || "text"} min={field.min ?? (field.type === "number" ? "0" : undefined)} step={field.step} placeholder={field.placeholder || ""} />;
          })}
        </div>
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <footer className="flex justify-end gap-3 border-t border-divider pt-4">
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving ? "Saving..." : submitLabel}</Button>
        </footer>
      </form>
    </PharmacyInventoryModal>
  );
}

export function PharmacyInventoryPurchaseOrderDialog({ onClose, onSave, suppliers, medicines, order, nextOrderNumber }) {
  const [supplier, setSupplier] = useState(order?.supplier || "");
  const [orderDate, setOrderDate] = useState(order?.date || getTodayString());
  const [expectedDate, setExpectedDate] = useState(order?.expectedDate || "");
  const [notes, setNotes] = useState(order?.notes || "");
  const [items, setItems] = useState(order?.items.map((item) => ({ medicineCode: item.medicineCode, medicine: item.medicine, quantity: String(item.ordered), price: String(item.unitPrice) })) || [{ medicineCode: "", medicine: "", quantity: "", price: "" }]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const total = items.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.price || 0), 0);
  const totalQuantity = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  function updateItem(index, key, value) {
    setItems((current) => current.map((item, itemIndex) => {
      if (itemIndex !== index) return item;
      if (key !== "medicineCode") return { ...item, [key]: value };
      const selectedMedicine = medicines.find((medicine) => medicine.code === value);
      return { ...item, medicineCode: value, medicine: selectedMedicine?.name || "", price: selectedMedicine ? String(selectedMedicine.purchasePrice) : "" };
    }));
  }

  async function submit(event, draft = false) {
    event.preventDefault();
    if (!supplier || !orderDate || !expectedDate || !items.length || items.some((item) => !item.medicineCode || !item.quantity || Number(item.quantity) <= 0 || !item.price || Number(item.price) <= 0)) {
      setError("Choose a supplier, both dates, and complete every medicine item with a positive quantity and price.");
      return;
    }
    if (expectedDate < orderDate) {
      setError("Expected delivery date cannot be before the order date.");
      return;
    }
    if (new Set(items.map((item) => item.medicineCode)).size !== items.length) {
      setError("Each medicine can only appear once. Update its existing line instead.");
      return;
    }
    setSaving(true);
    try {
      const result = await onSave({
        number: order?.number,
        supplier,
        date: orderDate,
        expectedDate,
        notes,
        items: items.map((item) => ({ medicineCode: item.medicineCode, medicine: item.medicine, quantity: Number(item.quantity), ordered: Number(item.quantity), received: order?.items.find((existing) => existing.medicineCode === item.medicineCode)?.received || 0, unitPrice: Number(item.price) })),
        total,
        draft,
      });
      if (typeof result === "string") setError(result);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <PharmacyInventoryModal title={order ? `Edit ${order.number}` : "Create Purchase Order"} subtitle="Select a supplier and add the medicines to order." onClose={onClose}>
      <form className="space-y-5" onSubmit={(event) => submit(event)}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField label="PO Number" value={order?.number || nextOrderNumber} disabled />
          <Select label="Supplier" required value={supplier} onChange={setSupplier} placeholder="Select supplier" options={suppliers.filter((item) => item.status === "Active" || item.name === order?.supplier).map((item) => item.name)} />
          <InputField label="Order Date" type="date" required value={orderDate} onChange={setOrderDate} />
          <InputField label="Expected Delivery" type="date" required value={expectedDate} onChange={setExpectedDate} />
        </div>
        <div className="flex items-center justify-between gap-3"><h3 className="text-section-heading font-semibold text-body-text">Order Items</h3><Button variant="secondary" icon={<Plus size={15} />} onClick={() => setItems((current) => [...current, { medicineCode: "", medicine: "", quantity: "", price: "" }])}>Add medicine</Button></div>
        <div className="space-y-3">
          {items.map((item, index) => <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(100px,.8fr)_minmax(130px,1fr)_36px]" key={`order-item-${index}`}>
            <Select label="Medicine" value={item.medicineCode} onChange={(value) => updateItem(index, "medicineCode", value)} placeholder="Select medicine" options={medicines.filter((medicine) => medicine.status === "Active").map((medicine) => ({ value: medicine.code, label: medicine.name }))} />
            <InputField label="Quantity" type="number" min="1" value={item.quantity} onChange={(value) => updateItem(index, "quantity", value)} placeholder="0" />
            <InputField label="Unit price (LKR)" type="number" min="0.01" step="0.01" value={item.price} onChange={(value) => updateItem(index, "price", value)} placeholder="0.00" />
            {items.length > 1 ? <ActionButton className="mb-0.5" action="remove" label={`Remove medicine line ${index + 1}`} onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))} /> : <span />}
          </div>)}
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-divider pt-3 text-sm text-muted"><span>Total Quantity: <strong className="text-body-text">{totalQuantity.toLocaleString()}</strong></span><strong className="text-body-text">LKR {total.toLocaleString("en-LK", { minimumFractionDigits: 2 })}</strong></div>
        <Textarea label="Order Notes" value={notes} onChange={setNotes} placeholder="Optional notes..." rows={3} />
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <footer className="flex flex-wrap justify-end gap-3 border-t border-divider pt-4">
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button variant="secondary" disabled={saving} onClick={(event) => submit(event, true)}>{saving ? "Saving..." : order ? "Save Changes" : "Save as Draft"}</Button>
          {!order?.status || order.status === "Draft" ? <Button type="submit" disabled={saving}>{saving ? "Submitting..." : order ? "Submit Order" : "Submit Purchase Order"}</Button> : null}
        </footer>
      </form>
    </PharmacyInventoryModal>
  );
}

export function PharmacyInventoryAdjustmentDialog({ data, onClose, onSave }) {
  const [medicineCode, setMedicineCode] = useState(data.medicines[0]?.code || "");
  const eligibleBatches = data.batches.filter((batch) => batch.medicineCode === medicineCode && !["Expired", "Removed"].includes(getBatchStatus(batch, data.settings.expiryAlertDays)));
  const [batchNumber, setBatchNumber] = useState(eligibleBatches[0]?.number || "");
  const [direction, setDirection] = useState("Stock Removal (-)");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const batch = eligibleBatches.find((item) => item.number === batchNumber);
  const currentQuantity = Number(batch?.saleableQuantity ?? batch?.quantity ?? 0);
  const change = Number(quantity || 0) * (direction === "Stock Addition (+)" ? 1 : -1);
  const updatedQuantity = Math.max(0, currentQuantity + change);

  async function submit(event) {
    event.preventDefault();
    if (!batch || !reason || !quantity || Number(quantity) <= 0) {
      setError("Select an available batch, quantity, and reason for adjustment.");
      return;
    }
    if (direction === "Stock Removal (-)" && Number(quantity) > currentQuantity) {
      setError("Removal quantity cannot be greater than the batch's available quantity.");
      return;
    }
    setSaving(true);
    try {
      const result = await onSave({ medicineCode, batchNumber, direction, quantity: Number(quantity), reason, notes });
      if (typeof result === "string") setError(result);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <PharmacyInventoryModal title="Stock Adjustment" subtitle="Record a reasoned stock movement against a medicine batch." onClose={onClose}>
      <form className="space-y-5" onSubmit={submit}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select label="Medicine Name" required value={medicineCode} onChange={(value) => {
            const nextBatch = data.batches.find((item) => item.medicineCode === value && !["Expired", "Removed"].includes(getBatchStatus(item, data.settings.expiryAlertDays)));
            setMedicineCode(value);
            setBatchNumber(nextBatch?.number || "");
          }} options={data.medicines.map((item) => ({ value: item.code, label: item.name }))} />
          <Select label="Batch Number" required value={batchNumber} onChange={setBatchNumber} options={eligibleBatches.length ? eligibleBatches.map((item) => item.number) : [{ value: "", label: "No available batches" }]} />
          <Select className="sm:col-span-2" label="Adjustment Type" required value={direction} onChange={setDirection} options={["Stock Removal (-)", "Stock Addition (+)"]} />
          <InputField label="Current Qty" value={String(currentQuantity)} disabled />
          <InputField label="Adjustment Qty" type="number" min="1" max={direction === "Stock Removal (-)" ? currentQuantity : undefined} value={quantity} onChange={setQuantity} required />
          <InputField label="New Qty" value={String(updatedQuantity)} disabled />
          <Select className="sm:col-span-2" label="Reason for Adjustment" required value={reason} onChange={setReason} placeholder="Select a reason" options={["Damaged / Broken Packaging", "Stock Count Correction", "Return to Supplier", "Other"]} />
          <Textarea className="sm:col-span-2" label="Additional Notes" value={notes} onChange={setNotes} placeholder="Optional notes..." rows={3} />
        </div>
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <footer className="flex justify-end gap-3 border-t border-divider pt-4"><Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Adjustment"}</Button></footer>
      </form>
    </PharmacyInventoryModal>
  );
}
