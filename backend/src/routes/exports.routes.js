import { Router } from 'express';
import { asyncRoute, badRequest } from '../errors.js';
import { requireRoles } from '../middleware/permissions.js';
import { toCsv, toPdf } from '../exports.js';
import { salesInRange, summarizeSales, lowStockMedicines, expiryMedicines, decimal } from '../reporting.js';
import { prisma } from '../db.js';

export const exportsRouter = Router();
const allowedReports = ['sales', 'inventory', 'low-stock', 'expiry', 'purchases', 'returns', 'refunds'];

async function reportRows(type, query) {
  if (type === 'sales') {
    const { sales } = await salesInRange(query);
    return summarizeSales(sales, query.period || 'daily');
  }
  if (type === 'low-stock') return (await lowStockMedicines()).map((item) => ({ medicine: item.name, code: item.code, stockQuantity: item.stockQuantity, reorderLevel: item.reorderLevel }));
  if (type === 'expiry') return (await expiryMedicines(Number(query.days) || 30)).map((item) => ({ medicine: item.medicine.name, code: item.medicine.code, batchNumber: item.batchNumber, expiryDate: item.expiryDate, quantity: item.quantity }));
  if (type === 'inventory') {
    const medicines = await prisma.medicine.findMany({ include: { category: true, batches: { select: { quantity: true } } } });
    return medicines.map((item) => ({ medicine: item.name, code: item.code, category: item.category.name, stockQuantity: item.batches.reduce((sum, batch) => sum + batch.quantity, 0), reorderLevel: item.reorderLevel, active: item.isActive }));
  }
  const range = query.from || query.to ? query : { ...query, from: new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10), to: new Date().toISOString().slice(0, 10) };
  if (type === 'purchases') {
    const purchases = await prisma.purchase.findMany({ where: { orderedAt: { gte: new Date(`${range.from}T00:00:00.000Z`), lte: new Date(`${range.to}T23:59:59.999Z`) } }, include: { supplier: true } });
    return purchases.map((item) => ({ orderNo: item.orderNo, supplier: item.supplier.name, status: item.status, total: decimal(item.total), orderedAt: item.orderedAt }));
  }
  const returns = await prisma.return.findMany({ where: { createdAt: { gte: new Date(`${range.from}T00:00:00.000Z`), lte: new Date(`${range.to}T23:59:59.999Z`) } }, include: { sale: true } });
  return returns.filter((item) => type !== 'refunds' || ['APPROVED', 'COMPLETED'].includes(item.status)).map((item) => ({ returnNo: item.returnNo, invoiceNo: item.sale.invoiceNo, status: item.status, total: decimal(item.total), createdAt: item.createdAt }));
}

exportsRouter.get('/:reportType/:format', requireRoles('SUPER_ADMIN', 'ADMIN', 'PHARMACY_MANAGER'), asyncRoute(async (request, response) => {
  const { reportType, format } = request.params;
  if (!allowedReports.includes(reportType)) throw badRequest(`Unsupported report type: ${reportType}`);
  if (!['csv', 'pdf'].includes(format)) throw badRequest('format must be csv or pdf');
  const rows = await reportRows(reportType, request.query);
  const title = `${reportType.replaceAll('-', ' ')} report`;
  const filename = `${reportType}-report-${new Date().toISOString().slice(0, 10)}.${format}`;
  response.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  if (format === 'csv') {
    response.type('text/csv').send(toCsv(title, rows));
  } else {
    response.type('application/pdf').send(toPdf(title, rows));
  }
}));
