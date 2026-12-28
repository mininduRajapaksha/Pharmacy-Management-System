import { Router } from 'express';
import { prisma } from '../db.js';
import { asyncRoute, badRequest } from '../errors.js';
import { requireRoles } from '../middleware/permissions.js';
import { recordAudit } from '../audit.js';

export const auditRouter = Router();
const authenticatedRoles = ['SUPER_ADMIN', 'ADMIN', 'PHARMACIST', 'CASHIER', 'PHARMACY_MANAGER'];
const auditReaders = ['SUPER_ADMIN', 'ADMIN', 'PHARMACY_MANAGER'];

async function recordTypedActivity(request, response, category, defaultAction) {
  const { action = defaultAction, target, result = 'Success', metadata } = request.body || {};
  if (!target) throw badRequest('target is required');
  const activity = await recordAudit({ request, action, target, category, result, metadata });
  response.status(201).json({ data: activity });
}

auditRouter.post('/', requireRoles(...authenticatedRoles), asyncRoute(async (request, response) => recordTypedActivity(request, response, request.body?.category || 'System', request.body?.action || 'User activity')));
auditRouter.post('/medicine-update', requireRoles(...authenticatedRoles), asyncRoute(async (request, response) => recordTypedActivity(request, response, 'Inventory', 'Updated medicine')));
auditRouter.post('/stock-adjustment', requireRoles(...authenticatedRoles), asyncRoute(async (request, response) => recordTypedActivity(request, response, 'Inventory', 'Adjusted stock')));
auditRouter.post('/sale', requireRoles(...authenticatedRoles), asyncRoute(async (request, response) => recordTypedActivity(request, response, 'Sales', 'Completed sale')));
auditRouter.post('/purchase', requireRoles(...authenticatedRoles), asyncRoute(async (request, response) => recordTypedActivity(request, response, 'Purchases', 'Created purchase')));

auditRouter.get('/', requireRoles(...auditReaders), asyncRoute(async (request, response) => {
  const page = Math.max(Number(request.query.page) || 1, 1);
  const pageSize = Math.min(Math.max(Number(request.query.pageSize) || 25, 1), 100);
  const dateWhere = {};
  if (request.query.from) dateWhere.gte = new Date(`${request.query.from}T00:00:00.000Z`);
  if (request.query.to) dateWhere.lte = new Date(`${request.query.to}T23:59:59.999Z`);
  const where = {
    ...(Object.keys(dateWhere).length ? { createdAt: dateWhere } : {}),
    ...(request.query.userId ? { userId: Number(request.query.userId) } : {}),
    ...(request.query.action ? { action: { contains: String(request.query.action) } } : {}),
    ...(request.query.category ? { category: String(request.query.category) } : {}),
    ...(request.query.result ? { result: String(request.query.result) } : {}),
    ...(request.query.search ? { OR: [{ action: { contains: String(request.query.search) } }, { target: { contains: String(request.query.search) } }] } : {}),
  };
  const [data, total] = await Promise.all([
    prisma.auditLog.findMany({ where, include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.auditLog.count({ where }),
  ]);
  response.json({ data, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } });
}));
