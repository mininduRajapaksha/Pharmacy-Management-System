import { Router } from 'express';
import { asyncRoute } from '../errors.js';
import { decimal, dateRange, lowStockMedicines, expiryMedicines, medicineWiseSales, salesInRange, summarizeSales } from '../reporting.js';
import { prisma } from '../db.js';

export const reportsRouter = Router();

async function salesReport(request, period) {
  const { range, sales } = await salesInRange(request.query);
  const totalRevenue = sales.reduce((sum, sale) => sum + decimal(sale.total), 0);
  return { period, from: range.from, to: range.to, rows: summarizeSales(sales, period), sales, medicineWise: medicineWiseSales(sales), summary: { orderCount: sales.length, totalRevenue: Number(totalRevenue.toFixed(2)), averageOrderValue: sales.length ? Number((totalRevenue / sales.length).toFixed(2)) : 0 } };
}

reportsRouter.get('/sales', asyncRoute(async (request, response) => response.json({ data: await salesReport(request, ['daily', 'weekly', 'monthly'].includes(request.query.period) ? request.query.period : 'daily') })));
reportsRouter.get('/sales/daily', asyncRoute(async (request, response) => response.json({ data: await salesReport(request, 'daily') })));
reportsRouter.get('/sales/weekly', asyncRoute(async (request, response) => response.json({ data: await salesReport(request, 'weekly') })));
reportsRouter.get('/sales/monthly', asyncRoute(async (request, response) => response.json({ data: await salesReport(request, 'monthly') })));
reportsRouter.get('/sales/range', asyncRoute(async (request, response) => response.json({ data: await salesReport(request, request.query.period || 'daily') })));
reportsRouter.get('/sales/medicine-wise', asyncRoute(async (request, response) => response.json({ data: (await salesReport(request, 'daily')).medicineWise })));
reportsRouter.get('/sales/summary', asyncRoute(async (request, response) => response.json({ data: (await salesReport(request, 'daily')).summary })));

reportsRouter.get('/inventory', asyncRoute(async (_request, response) => {
  const medicines = await prisma.medicine.findMany({ include: { category: true, batches: { select: { quantity: true, expiryDate: true } } }, orderBy: { name: 'asc' } });
  response.json({ data: medicines.map((medicine) => ({ id: medicine.id, name: medicine.name, code: medicine.code, category: medicine.category.name, active: medicine.isActive, stockQuantity: medicine.batches.reduce((sum, batch) => sum + batch.quantity, 0), reorderLevel: medicine.reorderLevel, batchCount: medicine.batches.length })) });
}));
reportsRouter.get('/inventory/low-stock', asyncRoute(async (_request, response) => response.json({ data: await lowStockMedicines() })));
reportsRouter.get('/inventory/expiry', asyncRoute(async (request, response) => response.json({ data: await expiryMedicines(Number(request.query.days) || 30) })));

reportsRouter.get('/purchases', asyncRoute(async (request, response) => {
  const range = dateRange(request.query);
  const purchases = await prisma.purchase.findMany({ where: { orderedAt: { gte: range.from, lte: range.to } }, include: { supplier: true, items: true }, orderBy: { orderedAt: 'desc' } });
  response.json({ data: purchases.map((purchase) => ({ ...purchase, total: decimal(purchase.total), supplier: purchase.supplier.name, itemCount: purchase.items.length })), summary: { count: purchases.length, total: Number(purchases.reduce((sum, item) => sum + decimal(item.total), 0).toFixed(2)) } });
}));
reportsRouter.get('/returns', asyncRoute(async (request, response) => {
  const range = dateRange(request.query);
  const returns = await prisma.return.findMany({ where: { createdAt: { gte: range.from, lte: range.to } }, include: { sale: true, items: { include: { medicine: true } } }, orderBy: { createdAt: 'desc' } });
  response.json({ data: returns.map((item) => ({ ...item, total: decimal(item.total), invoiceNo: item.sale.invoiceNo })) });
}));
reportsRouter.get('/refunds', asyncRoute(async (request, response) => {
  const range = dateRange(request.query);
  const refunds = await prisma.return.findMany({ where: { createdAt: { gte: range.from, lte: range.to }, status: { in: ['COMPLETED', 'APPROVED'] } }, include: { sale: true }, orderBy: { createdAt: 'desc' } });
  response.json({ data: refunds.map((item) => ({ ...item, refundAmount: decimal(item.total), invoiceNo: item.sale.invoiceNo })) });
}));
reportsRouter.get('/summary', asyncRoute(async (request, response) => {
  const range = dateRange(request.query);
  const [sales, purchases, returns] = await Promise.all([salesReport(request, 'daily'), prisma.purchase.aggregate({ where: { orderedAt: { gte: range.from, lte: range.to } }, _sum: { total: true } }), prisma.return.aggregate({ where: { createdAt: { gte: range.from, lte: range.to } }, _sum: { total: true } })]);
  response.json({ data: { sales: sales.summary, purchaseTotal: decimal(purchases._sum.total), returnTotal: decimal(returns._sum.total) } });
}));
