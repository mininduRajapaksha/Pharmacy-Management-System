import {
  Archive,
  ArrowDownToLine,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  Clock3,
  SlidersHorizontal,
  ShoppingCart,
  Truck,
} from "lucide-react";

export const medicines = [
  { code: "MED-1001", name: "Paracetamol 500mg", category: "Analgesics", minimum: 500, purchasePrice: 4.5, sellingPrice: 6.8, status: "Active" },
  { code: "MED-1002", name: "Amoxicillin 500mg", category: "Antibiotics", minimum: 400, purchasePrice: 18, sellingPrice: 26, status: "Active" },
  { code: "MED-1008", name: "Azithromycin 250mg", category: "Antibiotics", minimum: 200, purchasePrice: 22, sellingPrice: 32, status: "Active" },
  { code: "MED-1010", name: "Vitamin C 500mg", category: "Vitamins", minimum: 300, purchasePrice: 7, sellingPrice: 12, status: "Active" },
  { code: "MED-1011", name: "Omeprazole 20mg", category: "Gastrointestinal", minimum: 150, purchasePrice: 14.5, sellingPrice: 21, status: "Active" },
  { code: "MED-1012", name: "Metformin 500mg", category: "Antidiabetics", minimum: 250, purchasePrice: 8.25, sellingPrice: 11, status: "Active" },
];

export const initialData = {
  batches: [
    { number: "BCH-2026-044", medicineCode: "MED-1010", medicine: "Vitamin C 500mg", supplier: "State Pharmaceuticals Corp", manufactured: "2026-01-05", expiry: "2028-01-05", purchasePrice: 7, sellingPrice: 12, quantity: 3100, status: "Active" },
    { number: "BCH-2026-041", medicineCode: "MED-1001", medicine: "Paracetamol 500mg", supplier: "State Pharmaceuticals Corp", manufactured: "2025-11-10", expiry: "2027-11-10", purchasePrice: 4.5, sellingPrice: 6.8, quantity: 2400, status: "Active" },
    { number: "BCH-2026-038", medicineCode: "MED-1002", medicine: "Amoxicillin 500mg", supplier: "Lanka Meds Distributors", manufactured: "2025-02-15", expiry: "2026-12-22", purchasePrice: 18, sellingPrice: 26, quantity: 320, status: "Near Expiry" },
    { number: "BCH-2025-112", medicineCode: "MED-1011", medicine: "Omeprazole 20mg", supplier: "Lanka Meds Distributors", manufactured: "2024-11-01", expiry: "2026-11-15", purchasePrice: 14.5, sellingPrice: 21, quantity: 180, status: "Expired" },
    { number: "BCH-2026-036", medicineCode: "MED-1008", medicine: "Azithromycin 250mg", supplier: "Kandy Healthcare Supplies", manufactured: "2025-03-16", expiry: "2027-03-16", purchasePrice: 22, sellingPrice: 32, quantity: 1020, status: "Active" },
    { number: "BCH-2026-029", medicineCode: "MED-1012", medicine: "Metformin 500mg", supplier: "State Pharmaceuticals Corp", manufactured: "2025-09-10", expiry: "2027-09-10", purchasePrice: 8.25, sellingPrice: 11, quantity: 1860, status: "Active" },
  ],
  medicines,
  movements: [
    { transaction: "TXN-2026-8841", date: "2026-12-02 09:15", medicineCode: "MED-1010", medicine: "Vitamin C 500mg", batch: "BCH-2026-044", type: "Stock Received", change: 1500, quantity: 3100, reason: "Purchase order receiving", employee: "Imasha Ariyasingha" },
    { transaction: "TXN-2026-8839", date: "2026-12-01 16:40", medicineCode: "MED-1002", medicine: "Amoxicillin 500mg", batch: "BCH-2026-038", type: "Stock Adjustment", change: -20, quantity: 320, reason: "Damaged packaging", employee: "Kasun Perera" },
    { transaction: "TXN-2026-8834", date: "2026-12-01 13:20", medicineCode: "MED-1001", medicine: "Paracetamol 500mg", batch: "BCH-2026-041", type: "Sale", change: -40, quantity: 2400, reason: "Sale", employee: "Imasha Ariyasingha" },
  ],
  suppliers: [
    { id: "SUP-001", name: "State Pharmaceuticals Corp", contact: "Nimal Jayawardena", phone: "+94 11 269 4210", email: "orders@spc.lk", address: "Colombo 10", registrationNumber: "SPC-001", status: "Active" },
    { id: "SUP-002", name: "Lanka Meds Distributors", contact: "Sanduni Fernando", phone: "+94 11 285 9033", email: "supply@lankameds.lk", address: "Nugegoda", registrationNumber: "LMD-002", status: "Active" },
    { id: "SUP-003", name: "Kandy Healthcare Supplies", contact: "Ruwan Bandara", phone: "+94 81 222 4812", email: "sales@kandyhealth.lk", address: "Peradeniya Rd, Kandy", registrationNumber: "", status: "Inactive" },
  ],
  orders: [
    {
      number: "PO-2026-0089",
      supplier: "State Pharmaceuticals Corp",
      date: "2026-12-01",
      expectedDate: "2026-12-20",
      notes: "",
      items: [
        { medicineCode: "MED-1001", medicine: "Paracetamol 500mg", ordered: 2000, received: 0, unitPrice: 4.5 },
        { medicineCode: "MED-1010", medicine: "Vitamin C 500mg", ordered: 1500, received: 0, unitPrice: 7 },
      ],
      status: "Pending",
    },
    {
      number: "PO-2026-0088",
      supplier: "Lanka Meds Distributors",
      date: "2026-11-28",
      expectedDate: "2026-12-18",
      notes: "",
      items: [
        { medicineCode: "MED-1001", medicine: "Paracetamol 500mg", ordered: 2000, received: 0, unitPrice: 4.5 },
        { medicineCode: "MED-1002", medicine: "Amoxicillin 500mg", ordered: 1000, received: 0, unitPrice: 18 },
      ],
      status: "Approved",
    },
    {
      number: "PO-2026-0085",
      supplier: "State Pharmaceuticals Corp",
      date: "2026-11-22",
      expectedDate: "2026-12-05",
      notes: "",
      items: [
        { medicineCode: "MED-1008", medicine: "Azithromycin 250mg", ordered: 800, received: 800, unitPrice: 22 },
      ],
      status: "Received",
    },
  ],
  receipts: [],
  settings: { expiryAlertDays: 30 },
};

export const numberStats = {
  batches: [
    { label: "Total Batches", color: "blue", icon: Archive },
    { label: "Active Batches", color: "green", icon: CheckCircle2 },
    { label: "Near-Expiry Batches", color: "orange", icon: Clock3 },
    { label: "Expired Batches", color: "red", icon: CircleAlert },
  ],
  inventory: [
    { label: "Total Medicines", color: "blue", icon: ClipboardList },
    { label: "Total Stock Quantity", color: "green", icon: ArrowDownToLine },
    { label: "Low-Stock Medicines", color: "orange", icon: SlidersHorizontal },
    { label: "Out-of-Stock Medicines", color: "red", icon: ShoppingCart },
  ],
  suppliers: [
    { label: "Total Suppliers", color: "blue", icon: Truck },
    { label: "Active Suppliers", color: "green", icon: CheckCircle2 },
    { label: "Inactive Suppliers", color: "slate", icon: CircleAlert },
    { label: "Total Purchase Orders", color: "blue", icon: ClipboardList },
  ],
  purchases: [
    { label: "Total Purchase Orders", color: "blue", icon: ClipboardList },
    { label: "Pending Orders", color: "blue", icon: Clock3 },
    { label: "Approved Orders", color: "teal", icon: Truck },
    { label: "Received Orders", color: "green", icon: CheckCircle2 },
  ],
  alerts: [
    { label: "Total Active Alerts", color: "blue" },
    { label: "Low-Stock Alerts", color: "orange" },
    { label: "Out-of-Stock Alerts", color: "red" },
    { label: "Near-Expiry Alerts", color: "orange" },
    { label: "Expired Batch Alerts", color: "red" },
  ],
};

export const medicineNames = medicines.map((medicine) => medicine.name);
export const batchFields = (data) => [
  { label: "Medicine Name", name: "medicine", options: data.medicines.filter((medicine) => medicine.status === "Active").map((medicine) => medicine.name) },
  { label: "Batch Number", name: "number", placeholder: "e.g. BCH-2026-048" },
  { label: "Initial Quantity", name: "quantity", type: "number", min: 1 },
  { label: "Supplier", name: "supplier", options: data.suppliers.filter((supplier) => supplier.status === "Active").map((supplier) => supplier.name) },
  { label: "Manufacturing Date", name: "manufactured", type: "date" },
  { label: "Expiry Date", name: "expiry", type: "date" },
  { label: "Purchase Price (LKR)", name: "purchasePrice", type: "number", min: 0.01, step: "0.01" },
  { label: "Selling Price (LKR)", name: "sellingPrice", type: "number", min: 0.01, step: "0.01" },
];
export const supplierFields = [
  { label: "Supplier Name", name: "name" },
  { label: "Contact Person", name: "contact" },
  { label: "Phone Number", name: "phone", type: "tel" },
  { label: "Email Address", name: "email", type: "email" },
  { label: "Business Address", name: "address", wide: true },
  { label: "Registration No.", name: "registrationNumber", required: false },
  { label: "Status", name: "status", options: ["Active", "Inactive"] },
];
export const thresholdFields = (data) => [
  { label: "Medicine", name: "medicine", options: data.medicines.map((medicine) => medicine.name) },
  { label: "Minimum Stock Level", name: "minimum", type: "number", min: 1 },
  { label: "Expiry Alert (Days)", name: "expiryDays", type: "number", min: 1 },
];

export function getBatchStatus(batch, expiryAlertDays = 30) {
  if (batch.status === "Removed") return "Removed";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiryDate = new Date(`${batch.expiry}T00:00:00`);
  if (expiryDate < today) return "Expired";
  const daysUntilExpiry = Math.ceil((expiryDate - today) / 86400000);
  return daysUntilExpiry <= expiryAlertDays ? "Near Expiry" : "Active";
}

export function getAvailableQuantity(medicineCode, batches, expiryAlertDays = 30) {
  return batches.reduce((total, batch) => {
    const status = getBatchStatus(batch, expiryAlertDays);
    return batch.medicineCode === medicineCode && status !== "Expired" && status !== "Removed"
      ? total + Number(batch.quantity)
      : total;
  }, 0);
}

export function getMedicineStock(data) {
  return data.medicines.map((medicine) => {
    const quantity = getAvailableQuantity(medicine.code, data.batches, data.settings.expiryAlertDays);
    return {
      ...medicine,
      quantity,
      stockStatus: quantity === 0 ? "Out of Stock" : quantity < medicine.minimum ? "Low Stock" : "In Stock",
    };
  });
}

export function getPurchaseOrderTotal(order) {
  return order.items.reduce((total, item) => total + item.ordered * item.unitPrice, 0);
}

export function getSupplierPurchaseHistory(supplierName, orders) {
  return orders.filter((order) => order.supplier === supplierName);
}

export function getTodayString() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}
