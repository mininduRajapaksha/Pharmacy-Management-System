import { Router } from 'express';
import { prisma } from '../db.js';
import { asyncRoute } from '../errors.js';
import { requireRoles, optionalRole } from '../middleware/permissions.js';
import { parse, settingsSchema, settingsUpdateSchema } from '../middleware/validation.js';

export const settingsRouter = Router();
const settingsRoles = ['SUPER_ADMIN', 'ADMIN', 'PHARMACY_MANAGER'];

settingsRouter.get('/', requireRoles(...settingsRoles), asyncRoute(async (_request, response) => {
  const settings = await prisma.pharmacySettings.findUnique({ where: { id: 1 } });
  response.json({ data: settings });
}));

settingsRouter.put('/', requireRoles('SUPER_ADMIN', 'ADMIN'), asyncRoute(async (request, response) => {
  const input = parse(settingsSchema, request.body);
  const settings = await prisma.pharmacySettings.upsert({
    where: { id: 1 },
    update: { ...input, updatedById: request.body.updatedById || null },
    create: { id: 1, ...input, updatedById: request.body.updatedById || null },
  });
  response.json({ data: settings, updatedByRole: optionalRole(request) });
}));

settingsRouter.patch('/', requireRoles('SUPER_ADMIN', 'ADMIN'), asyncRoute(async (request, response) => {
  const input = parse(settingsUpdateSchema, request.body);
  const settings = await prisma.pharmacySettings.update({ where: { id: 1 }, data: { ...input, updatedById: request.body.updatedById || null } });
  response.json({ data: settings, updatedByRole: optionalRole(request) });
}));
