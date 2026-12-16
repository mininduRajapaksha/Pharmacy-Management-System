import { useState } from "react";
import { Plus, X } from "lucide-react";
import { getBatchStatus, getTodayString } from "../inventoryData.js";

export function PageIntro({ title, subtitle, actions }) {
  return (
    <div className="inventory-page-heading">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function Button({ children, variant = "primary", onClick, icon: Icon, type = "button", disabled = false }) {
  return (
    <button className={`action-button button-${variant}`} type={type} onClick={onClick} disabled={disabled}>
      {Icon && <Icon size={14} strokeWidth={2} />}
      {children}
    </button>
  );
}

export function StatCards({ stats, plain = false }) {
  return (
    <section className={`inventory-stats ${plain ? "stats-plain" : ""} ${stats.length === 5 ? "stats-five" : ""}`} aria-label="Summary">
      {stats.map((stat) => {
        const Icon = stat.icon;
        const noteParts = stat.note?.split("|") ?? [];
        const badge = noteParts.length > 1 ? noteParts[0] : "";
        const note = noteParts.length > 1 ? noteParts[1] : noteParts[0];
        return (
          <article className={`inventory-stat stat-${stat.color}`} key={stat.label}>
            <div className="stat-copy">
              <span className="stat-label">{stat.label}</span>
              <strong>{stat.value}</strong>
              {stat.note && <small>{badge && <em>{badge}</em>}{note || badge}</small>}
            </div>
            {Icon && <span className="stat-icon"><Icon size={15} strokeWidth={2} /></span>}
          </article>
        );
      })}
    </section>
  );
}

export function Panel({ id, title, subtitle, action, children, className = "" }) {
  return (
    <section id={id} className={`inventory-panel ${className}`}>
      {(title || action) && (
        <div className="panel-heading">
          <div>
            {title && <h2>{title}</h2>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Badge({ children }) {
  const tone = String(children).toLowerCase().replaceAll(" ", "-");
  return <span className={`status-badge badge-${tone}`}><i />{children}</span>;
}

export function Table({ columns, rows, emptyText = "No matching records." }) {
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead><tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead>
        <tbody>
          {rows.length ? rows.map((row, index) => (
            <tr key={row.id || row.number || row.transaction || row.code || row.medicine || row.supplier || `${index}`}>
              {columns.map((column) => (
                <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>
              ))}
            </tr>
          )) : <tr><td className="empty-row" colSpan={columns.length}>{emptyText}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export function Modal({ title, subtitle, onClose, children, footer }) {
  return (
    <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="inventory-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <header className="dialog-heading">
          <div><h2 id="dialog-title">{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
          <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={18} /></button>
        </header>
        {children}
        {footer && <footer className="dialog-footer">{footer}</footer>}
      </section>
    </div>
  );
}

export function FormDialog({ title, subtitle, fields, onClose, onSave, submitLabel = "Save", initialValues = {} }) {
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState("");

  function submit(event) {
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
    if (values.expiry && values.expiry !== initialValues.expiry && values.expiry <= getTodayString()) {
      setError("Expiry date must be in the future.");
      return;
    }
    if (values.manufactured && values.expiry && values.manufactured >= values.expiry) {
      setError("Manufacturing date must be before the expiry date.");
      return;
    }
    const result = onSave(values);
    if (typeof result === "string") setError(result);
  }

  return (
    <Modal title={title} subtitle={subtitle} onClose={onClose}>
      <form className="dialog-form" onSubmit={submit}>
        <div className="dialog-fields">
          {fields.map((field) => (
            <label key={field.name} className={field.wide ? "field-wide" : ""}>
              <span>{field.label}{field.required !== false && <i>*</i>}</span>
              {field.options ? (
                <select required={field.required !== false} disabled={field.disabled} value={values[field.name] || ""} onChange={(event) => { setError(""); setValues({ ...values, [field.name]: event.target.value }); }}>
                  <option value="">{field.placeholder || `Select ${field.label.toLowerCase()}`}</option>
                  {field.options.map((option) => <option key={typeof option === "string" ? option : option.value} value={typeof option === "string" ? option : option.value}>{typeof option === "string" ? option : option.label}</option>)}
                </select>
              ) : field.type === "textarea" ? (
                <textarea required={field.required !== false} disabled={field.disabled} placeholder={field.placeholder || ""} value={values[field.name] || ""} onChange={(event) => { setError(""); setValues({ ...values, [field.name]: event.target.value }); }} />
              ) : (
                <input required={field.required !== false} disabled={field.disabled} type={field.type || "text"} min={field.min ?? (field.type === "number" ? "0" : undefined)} step={field.step} placeholder={field.placeholder || ""} value={values[field.name] || ""} onChange={(event) => { setError(""); setValues({ ...values, [field.name]: event.target.value }); }} />
              )}
            </label>
          ))}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <footer className="dialog-footer">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">{submitLabel}</Button>
        </footer>
      </form>
    </Modal>
  );
}

export function PurchaseOrderDialog({ onClose, onSave, suppliers, medicines, order, nextOrderNumber }) {
  const [supplier, setSupplier] = useState(order?.supplier || "");
  const [orderDate, setOrderDate] = useState(order?.date || getTodayString());
  const [expectedDate, setExpectedDate] = useState(order?.expectedDate || "");
  const [notes, setNotes] = useState(order?.notes || "");
  const [items, setItems] = useState(order?.items.map((item) => ({
    medicineCode: item.medicineCode,
    medicine: item.medicine,
    quantity: String(item.ordered),
    price: String(item.unitPrice),
  })) || [{ medicineCode: "", medicine: "", quantity: "", price: "" }]);
  const [error, setError] = useState("");
  const total = items.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.price || 0), 0);
  const totalQuantity = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  function updateItem(index, key, value) {
    setItems((current) => current.map((item, itemIndex) => {
      if (itemIndex !== index) return item;
      if (key !== "medicineCode") return { ...item, [key]: value };
      const selectedMedicine = medicines.find((medicine) => medicine.code === value);
      return {
        ...item,
        medicineCode: value,
        medicine: selectedMedicine?.name || "",
        price: selectedMedicine ? String(selectedMedicine.purchasePrice) : "",
      };
    }));
  }

  function submit(event, draft = false) {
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
    onSave({
      number: order?.number,
      supplier,
      date: orderDate,
      expectedDate,
      notes,
      items: items.map((item) => ({
        medicineCode: item.medicineCode,
        medicine: item.medicine,
        ordered: Number(item.quantity),
        received: order?.items.find((existing) => existing.medicineCode === item.medicineCode)?.received || 0,
        unitPrice: Number(item.price),
      })),
      total,
      draft,
    });
  }

  return (
    <Modal title={order ? `Edit ${order.number}` : "Create Purchase Order"} subtitle="Select a supplier and add the medicines to order." onClose={onClose}>
      <form className="dialog-form" onSubmit={(event) => submit(event)}>
        <div className="dialog-fields">
          <label><span>PO Number</span><input disabled value={order?.number || nextOrderNumber} /></label>
          <label><span>Supplier<i>*</i></span><select required value={supplier} onChange={(event) => setSupplier(event.target.value)}><option value="">Select supplier</option>{suppliers.filter((item) => item.status === "Active" || item.name === order?.supplier).map((item) => <option key={item.id}>{item.name}</option>)}</select></label>
          <label><span>Order Date<i>*</i></span><input required type="date" value={orderDate} onChange={(event) => setOrderDate(event.target.value)} /></label>
          <label><span>Expected Delivery<i>*</i></span><input required type="date" value={expectedDate} onChange={(event) => setExpectedDate(event.target.value)} /></label>
        </div>
        <div className="order-items-heading"><strong>Order Items</strong><button type="button" className="link-button" onClick={() => setItems([...items, { medicine: "", quantity: "", price: "" }])}><Plus size={13} /> Add medicine</button></div>
        {items.map((item, index) => <div className="order-item-fields" key={`order-item-${index}`}>
          <label><span>Medicine</span><select value={item.medicineCode} onChange={(event) => updateItem(index, "medicineCode", event.target.value)}><option value="">Select medicine</option>{medicines.filter((medicine) => medicine.status === "Active").map((medicine) => <option key={medicine.code} value={medicine.code}>{medicine.name}</option>)}</select></label>
          <label><span>Quantity</span><input type="number" min="1" value={item.quantity} onChange={(event) => updateItem(index, "quantity", event.target.value)} placeholder="0" /></label>
          <label><span>Unit price (LKR)</span><input type="number" min="0.01" step="0.01" value={item.price} onChange={(event) => updateItem(index, "price", event.target.value)} placeholder="0.00" /></label>
          {items.length > 1 && <button className="remove-line" type="button" aria-label="Remove item" onClick={() => setItems(items.filter((_, itemIndex) => itemIndex !== index))}><X size={14} /></button>}
        </div>)}
        <div className="order-total"><span>Total Quantity: <strong>{totalQuantity.toLocaleString()}</strong></span><strong>LKR {total.toLocaleString("en-LK", { minimumFractionDigits: 2 })}</strong></div>
        <label className="notes-field"><span>Order Notes</span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Optional notes..." /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <footer className="dialog-footer">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="secondary" onClick={(event) => submit(event, order?.status || true)}>{order ? "Save Changes" : "Save as Draft"}</Button>
          {!order?.status || order.status === "Draft" ? <Button type="submit">{order ? "Submit Order" : "Submit Purchase Order"}</Button> : null}
        </footer>
      </form>
    </Modal>
  );
}

export function InventoryAdjustmentDialog({ data, onClose, onSave }) {
  const [medicineCode, setMedicineCode] = useState(data.medicines[0]?.code || "");
  const eligibleBatches = data.batches.filter((batch) => batch.medicineCode === medicineCode && !["Expired", "Removed"].includes(getBatchStatus(batch, data.settings.expiryAlertDays)));
  const [batchNumber, setBatchNumber] = useState(eligibleBatches[0]?.number || "");
  const [direction, setDirection] = useState("Stock Removal (-)");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const batch = eligibleBatches.find((item) => item.number === batchNumber);
  const currentQuantity = batch?.quantity ?? 0;
  const change = Number(quantity || 0) * (direction === "Stock Addition (+)" ? 1 : -1);
  const updatedQuantity = Math.max(0, currentQuantity + change);

  function submit(event) {
    event.preventDefault();
    if (!batch || !reason || !quantity || Number(quantity) <= 0) {
      setError("Select an available batch, quantity, and reason for adjustment.");
      return;
    }
    if (direction === "Stock Removal (-)" && Number(quantity) > currentQuantity) {
      setError("Removal quantity cannot be greater than the batch's available quantity.");
      return;
    }
    const result = onSave({ medicineCode, batchNumber, direction, quantity: Number(quantity), reason, notes });
    if (typeof result === "string") setError(result);
  }

  return (
    <Modal title="Stock Adjustment" subtitle="Record a reasoned stock movement against a medicine batch." onClose={onClose}>
      <form className="dialog-form" onSubmit={submit}>
        <div className="dialog-fields adjustment-fields">
          <label><span>Medicine Name<i>*</i></span><select value={medicineCode} onChange={(event) => {
            const nextCode = event.target.value;
            const nextBatch = data.batches.find((item) => item.medicineCode === nextCode && !["Expired", "Removed"].includes(getBatchStatus(item, data.settings.expiryAlertDays)));
            setMedicineCode(nextCode);
            setBatchNumber(nextBatch?.number || "");
          }}>{data.medicines.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
          <label><span>Batch Number<i>*</i></span><select value={batchNumber} onChange={(event) => setBatchNumber(event.target.value)}>{eligibleBatches.length ? eligibleBatches.map((item) => <option key={item.number}>{item.number}</option>) : <option value="">No available batches</option>}</select></label>
          <label className="field-wide"><span>Adjustment Type<i>*</i></span><select value={direction} onChange={(event) => setDirection(event.target.value)}><option>Stock Removal (-)</option><option>Stock Addition (+)</option></select></label>
          <label><span>Current Qty</span><input disabled value={currentQuantity} /></label>
          <label><span>Adjustment Qty<i>*</i></span><input type="number" min="1" max={direction === "Stock Removal (-)" ? currentQuantity : undefined} value={quantity} onChange={(event) => setQuantity(event.target.value)} /></label>
          <label><span>New Qty</span><input disabled value={updatedQuantity} /></label>
          <label className="field-wide"><span>Reason for Adjustment<i>*</i></span><select value={reason} onChange={(event) => setReason(event.target.value)}><option value="">Select a reason</option><option>Damaged / Broken Packaging</option><option>Stock Count Correction</option><option>Return to Supplier</option><option>Other</option></select></label>
          <label className="field-wide"><span>Additional Notes</span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Optional notes..." /></label>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <footer className="dialog-footer"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit">Save Adjustment</Button></footer>
      </form>
    </Modal>
  );
}
