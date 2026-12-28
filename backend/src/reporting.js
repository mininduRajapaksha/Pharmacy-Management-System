import { prisma } from './db.js';

export function dateRange(query = {}, fallbackDays = 30) {
  const to = query.to ? new Date(`${query.to}T23:59:59.999Z`) : new Date();
  const from = query.from ? new Date(`${query.from}T00:00:00.000Z`) : new Date(to.getTime() - fallbackDays * 86400000);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    const error = new Error('from and to must be valid ISO dates');
    error.status = 400;
    throw error;
  }
  if (from > to) {
    const error = new Error('from must be before to');
    error.status = 400;
    throw error;
  }
  return { from, to };
}

export function decimal(value) {
  return Number(value || 0);
}

export function dateKey(date, period) {
  const value = new Date(date);
  if (period === 'monthly') return value.toISOString().slice(0, 7);
  if (period === 'weekly') {
    const day = value.getUTCDay() || 7;
    const monday = new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate() - day + 1));
    return monday.toISOString().slice(0, 10);
  }
  return value.toISOString().slice(0, 10);
}

export function summarizeSales(sales, period = 'daily') {
  const groups = new Map();
  for (const sale of sales) {
    const key = dateKey(sale.soldAt, period);
    const current = groups.get(key) || { period: key, orderCount: 0, revenue: 0 };
    current.orderCount += 1;
    current.revenue += decimal(sale.total);
    groups.set(key, current);
  }
  return [...groups.values()].sort((a, b) => a.period.localeCompare(b.period)).map((item) => ({ ...item, revenue: Number(item.revenue.toFixed(2)) }));
}

export async function salesInRange(query) {
  const range = dateRange(query);
  const sales = await prisma.sale.findMany({
    where: { soldAt: { gte: range.from, lte: range.to }, status: { in: ['COMPLETED', 'PARTIALLY_REFUNDED'] } },
    include: { items: { include: { medicine: { select: { id: true, name: true, code: true } } } }, cashier: { select: { id: true, firstName: true, lastName: true } }, customer: true },
    orderBy: { soldAt: 'asc' },
  });
  return { range, sales };
}

export async function lowStockMedicines() {
  const medicines = await prisma.medicine.findMany({ where: { isActive: true }, include: { category: true, batches: { select: { quantity: true } } }, orderBy: { name: 'asc' } });
  return medicines.map((medicine) => ({ ...medicine, stockQuantity: medicine.batches.reduce((total, batch) => total + batch.quantity, 0) })).filter((medicine) => medicine.stockQuantity <= medicine.reorderLevel);
}

export async function expiryMedicines(days = 30) {
  const now = new Date();
  const until = new Date(now.getTime() + days * 86400000);
  return prisma.batch.findMany({ where: { quantity: { gt: 0 }, expiryDate: { gte: now, lte: until } }, include: { medicine: { select: { id: true, name: true, code: true, category: true } } }, orderBy: { expiryDate: 'asc' } });
}

export function medicineWiseSales(sales) {
  const groups = new Map();
  for (const sale of sales) for (const item of sale.items) {
    const key = item.medicineId;
    const current = groups.get(key) || { medicineId: key, medicine: item.medicine.name, code: item.medicine.code, quantity: 0, revenue: 0 };
    current.quantity += item.quantity;
    current.revenue += item.quantity * decimal(item.unitPrice);
    groups.set(key, current);
  }
  return [...groups.values()].sort((a, b) => b.revenue - a.revenue).map((item) => ({ ...item, revenue: Number(item.revenue.toFixed(2)) }));
}
