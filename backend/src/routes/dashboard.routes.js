import { Router } from 'express';
import { prisma } from '../db.js';
import { asyncRoute } from '../errors.js';
import { dateRange, decimal, expiryMedicines, lowStockMedicines, salesInRange, summarizeSales } from '../reporting.js';

export const dashboardRouter = Router();

async function salesSummary(period, query = {}) {
  const { sales, range } = await salesInRange({ ...query, ...(period === 'daily' ? { from: query.from, to: query.to } : {}) });
  return { period, from: range.from, to: range.to, data: summarizeSales(sales, period), totalRevenue: Number(sales.reduce((sum, sale) => sum + decimal(sale.total), 0).toFixed(2)), totalSales: sales.length };
}

dashboardRouter.get('/', asyncRoute(async (_request, response) => {
  const data = await buildDashboardSummary(_request.query);
  response.json({ data });
}));

dashboardRouter.get('/summary', asyncRoute(async (request, response) => response.json({ data: await buildDashboardSummary(request.query) })));
dashboardRouter.get('/medicine-count', asyncRoute(async (_request, response) => response.json({ data: { count: await prisma.medicine.count({ where: { isActive: true } }) } })));
dashboardRouter.get('/sales-count', asyncRoute(async (_request, response) => response.json({ data: { count: await prisma.sale.count({ where: { status: { in: ['COMPLETED', 'PARTIALLY_REFUNDED'] } } }) } })));
dashboardRouter.get('/customer-count', asyncRoute(async (_request, response) => response.json({ data: { count: await prisma.customer.count() } })));
dashboardRouter.get('/sales/daily', asyncRoute(async (request, response) => response.json({ data: await salesSummary('daily', request.query) })));
dashboardRouter.get('/sales/weekly', asyncRoute(async (request, response) => response.json({ data: await salesSummary('weekly', request.query) })));
dashboardRouter.get('/sales/monthly', asyncRoute(async (request, response) => response.json({ data: await salesSummary('monthly', request.query) })));
dashboardRouter.get('/low-stock', asyncRoute(async (_request, response) => response.json({ data: await lowStockMedicines() })));
dashboardRouter.get('/near-expiry', asyncRoute(async (request, response) => response.json({ data: await expiryMedicines(Number(request.query.days) || 30) })));
dashboardRouter.get('/recent-activities', asyncRoute(async (request, response) => {
  const activities = await prisma.auditLog.findMany({ take: Math.min(Number(request.query.limit) || 10, 100), include: { user: { select: { id: true, firstName: true, lastName: true } } }, orderBy: { createdAt: 'desc' } });
  response.json({ data: activities });
}));

async function buildDashboardSummary(query) {
  const [{ count: medicineCount }, { count: salesCount }, { count: customerCount }, dailySales, weeklySales, monthlySales, lowStock, expiry, recentActivities] = await Promise.all([
    prisma.medicine.count({ where: { isActive: true } }),
    prisma.sale.count({ where: { status: { in: ['COMPLETED', 'PARTIALLY_REFUNDED'] } } }),
    prisma.customer.count(), salesSummary('daily', query), salesSummary('weekly', query), salesSummary('monthly', query), lowStockMedicines(), expiryMedicines(Number(query.days) || 30),
    prisma.auditLog.findMany({ take: 10, include: { user: { select: { id: true, firstName: true, lastName: true } } }, orderBy: { createdAt: 'desc' } }),
  ]);
  return { medicineCount, salesCount, customerCount, dailySales, weeklySales, monthlySales, lowStockMedicines: lowStock, nearExpiryMedicines: expiry, recentActivities };
}
