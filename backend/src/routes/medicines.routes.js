import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../db.js';
import { asyncRoute, badRequest, notFound } from '../errors.js';
import { medicineCreateSchema, medicineUpdateSchema, parse } from '../middleware/validation.js';
import { serializeMedicine } from '../serializers.js';
import { recordAudit } from '../audit.js';

export const medicinesRouter = Router();
const medicineInclude = { category: true, batches: { select: { quantity: true } } };

function medicineData(input) {
  return {
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.genericName !== undefined ? { genericName: input.genericName || null } : {}),
    ...(input.code !== undefined ? { code: input.code } : {}),
    ...(input.manufacturer !== undefined ? { manufacturer: input.manufacturer || null } : {}),
    ...(input.description !== undefined ? { description: input.description || null } : {}),
    ...(input.sellingPrice !== undefined ? { sellingPrice: input.sellingPrice, unitPrice: input.sellingPrice } : {}),
    ...(input.reorderLevel !== undefined ? { reorderLevel: input.reorderLevel } : {}),
    ...(input.requiresPrescription !== undefined ? { requiresPrescription: input.requiresPrescription } : {}),
    ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
  };
}

medicinesRouter.post('/', asyncRoute(async (request, response) => {
  const input = parse(medicineCreateSchema, request.body);
  const medicine = await prisma.medicine.create({ data: { ...medicineData(input), sku: input.code }, include: medicineInclude });
  await recordAudit({ request, action: 'Created medicine', target: medicine.name, category: 'Inventory', metadata: { medicineId: medicine.id } });
  response.status(201).json({ data: serializeMedicine(medicine) });
}));

medicinesRouter.get('/', asyncRoute(async (request, response) => {
  const page = Math.max(Number(request.query.page) || 1, 1);
  const pageSize = Math.min(Math.max(Number(request.query.pageSize) || 20, 1), 100);
  const search = String(request.query.search || '').trim();
  const categoryId = request.query.categoryId ? Number(request.query.categoryId) : undefined;
  const stockAvailable = request.query.stockAvailable;
  const where = {
    ...(request.query.isActive !== undefined ? { isActive: String(request.query.isActive) !== 'false' } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(stockAvailable !== undefined ? (String(stockAvailable) === 'true' ? { batches: { some: { quantity: { gt: 0 } } } } : { batches: { every: { quantity: { lte: 0 } } } }) : {}),
    ...(search ? { OR: [{ name: { contains: search } }, { code: { contains: search } }, { sku: { contains: search } }, { category: { name: { contains: search } } }] } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.medicine.findMany({ where, include: medicineInclude, orderBy: { name: 'asc' }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.medicine.count({ where }),
  ]);
  response.json({ data: items.map(serializeMedicine), pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } });
}));

medicinesRouter.get('/:id', asyncRoute(async (request, response) => {
  const medicine = await prisma.medicine.findUnique({ where: { id: Number(request.params.id) }, include: medicineInclude });
  if (!medicine) throw notFound('Medicine not found');
  response.json({ data: serializeMedicine(medicine) });
}));

medicinesRouter.patch('/:id', asyncRoute(async (request, response) => {
  const input = parse(medicineUpdateSchema, request.body);
  const existing = await prisma.medicine.findUnique({ where: { id: Number(request.params.id) } });
  if (!existing) throw notFound('Medicine not found');
  const medicine = await prisma.medicine.update({ where: { id: existing.id }, data: medicineData(input), include: medicineInclude });
  await recordAudit({ request, action: 'Updated medicine', target: medicine.name, category: 'Inventory', metadata: { medicineId: medicine.id } });
  response.json({ data: serializeMedicine(medicine) });
}));

medicinesRouter.patch('/:id/status', asyncRoute(async (request, response) => {
  if (typeof request.body?.isActive !== 'boolean') throw badRequest('isActive must be a boolean');
  const medicine = await prisma.medicine.update({ where: { id: Number(request.params.id) }, data: { isActive: request.body.isActive }, include: medicineInclude }).catch((error) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw notFound('Medicine not found');
    throw error;
  });
  await recordAudit({ request, action: medicine.isActive ? 'Activated medicine' : 'Deactivated medicine', target: medicine.name, category: 'Inventory', metadata: { medicineId: medicine.id } });
  response.json({ data: serializeMedicine(medicine) });
}));
