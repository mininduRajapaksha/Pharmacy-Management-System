const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

const fallbackData = {
  dashboard: {
    kpis: [
      { label: "Today’s sales", value: "$12,480", delta: "+12.5%", tone: "positive", icon: "sales" },
      { label: "Total medicines", value: "1,248", delta: "+8 this week", tone: "positive", icon: "medicines" },
      { label: "Low-stock items", value: "24", delta: "Needs attention", tone: "warning", icon: "stock" },
      { label: "Expiring soon", value: "12", delta: "Next 30 days", tone: "danger", icon: "expiry" },
    ],
    sales: [4200, 5600, 4800, 7200, 6900, 8900, 12480],
    salesLabels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    lowStock: [
      { name: "Amoxicillin 500mg", category: "Antibiotic", stock: 18, reorder: 60 },
      { name: "Metformin 500mg", category: "Diabetes", stock: 24, reorder: 50 },
      { name: "Cetirizine 10mg", category: "Allergy", stock: 31, reorder: 45 },
      { name: "Omeprazole 20mg", category: "Gastro", stock: 35, reorder: 60 },
    ],
    expiring: [
      { name: "Paracetamol 500mg", batch: "B-1024", expires: "14 days", quantity: 200 },
      { name: "Azithromycin 250mg", batch: "B-0981", expires: "21 days", quantity: 80 },
      { name: "Insulin Glargine", batch: "B-1102", expires: "28 days", quantity: 24 },
    ],
    activity: [
      { text: "Sale #SL-1042 completed", detail: "Cashier: Nimal Perera", time: "2 min ago", tone: "success" },
      { text: "Purchase order PO-0031 received", detail: "5 medicines · 240 units", time: "18 min ago", tone: "info" },
      { text: "New employee registered", detail: "Amaya Fernando · Pharmacist", time: "1 hour ago", tone: "neutral" },
      { text: "Refund #RF-0204 processed", detail: "$45.00 · Visa ending 4242", time: "2 hours ago", tone: "warning" },
    ],
  },
  employees: [
    { id: 1, name: "Amaya Fernando", email: "amaya.fernando@medipharm.com", role: "Pharmacist", phone: "+94 77 123 4567", joined: "12 Jan 2024", status: "Active", initials: "AF" },
    { id: 2, name: "Nimal Perera", email: "nimal.perera@medipharm.com", role: "Cashier", phone: "+94 71 234 5678", joined: "04 Mar 2024", status: "Active", initials: "NP" },
    { id: 3, name: "Tharushi Silva", email: "tharushi.silva@medipharm.com", role: "Inventory Manager", phone: "+94 76 345 6789", joined: "19 Apr 2023", status: "Active", initials: "TS" },
    { id: 4, name: "Kasun Wijesinghe", email: "kasun.w@medipharm.com", role: "Pharmacist", phone: "+94 72 456 7890", joined: "02 Jun 2022", status: "Inactive", initials: "KW" },
    { id: 5, name: "Dinithi Jayawardena", email: "dinithi.j@medipharm.com", role: "Cashier", phone: "+94 75 567 8901", joined: "11 Sep 2024", status: "Active", initials: "DJ" },
  ],
  reports: {
    sales: {
      total: "$48,920",
      orders: "1,284",
      average: "$38.10",
      growth: "+18.2%",
      series: [3200, 4900, 4100, 5900, 6400, 7200, 6900, 8400, 7800, 9200, 8600, 10200],
      labels: ["1", "3", "5", "7", "9", "11", "13", "15", "17", "19", "21", "23"],
      medicines: [["Amoxicillin 500mg", 248, "$3,720"], ["Paracetamol 500mg", 221, "$2,210"], ["Metformin 500mg", 184, "$2,024"], ["Cetirizine 10mg", 146, "$1,168"]],
    },
    inventory: {
      total: "1,248",
      lowStock: "24",
      expiring: "12",
      value: "$186,420",
      inventory: [["Amoxicillin 500mg", "Antibiotic", 18, "Low stock"], ["Paracetamol 500mg", "Pain relief", 200, "Expiring soon"], ["Metformin 500mg", "Diabetes", 24, "Low stock"], ["Cetirizine 10mg", "Allergy", 31, "Healthy"], ["Omeprazole 20mg", "Gastro", 35, "Low stock"]],
    },
  },
};

export async function fetchPharmacyData(path, fallback) {
  if (!API_BASE_URL) return fallback;

  try {
    const response = await fetch(`${API_BASE_URL}${path}`);
    if (!response.ok) throw new Error(`Request failed with ${response.status}`);
    return await response.json();
  } catch (error) {
    console.warn(`Using local fallback for ${path}:`, error.message);
    return fallback;
  }
}

export const getDashboardData = () => fetchPharmacyData("/dashboard/summary", fallbackData.dashboard);
export const getEmployees = () => fetchPharmacyData("/employees", fallbackData.employees);
export const getReports = () => fetchPharmacyData("/reports", fallbackData.reports);

