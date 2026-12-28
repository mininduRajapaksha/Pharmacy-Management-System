import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { prisma } from '../db.js';
import { asyncRoute, badRequest, notFound } from '../errors.js';
import { employeeCreateSchema, employeeUpdateSchema, parse } from '../middleware/validation.js';
import { serializeEmployee } from '../serializers.js';

export const employeesRouter = Router();
const employeeInclude = { role: true };

async function getRole(roleName) {
  const role = await prisma.role.findUnique({ where: { name: roleName } });
  if (!role) throw badRequest(`Role ${roleName} does not exist. Run the seed first.`);
  return role;
}

employeesRouter.post('/', asyncRoute(async (request, response) => {
  const input = parse(employeeCreateSchema, request.body);
  const role = await getRole(input.role);
  const employee = await prisma.user.create({
    data: {
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      phone: input.phone || null,
      passwordHash: await bcrypt.hash(input.password, 12),
      status: input.status,
      roleId: role.id,
    },
    include: employeeInclude,
  });
  response.status(201).json({ data: serializeEmployee(employee) });
}));

employeesRouter.get('/', asyncRoute(async (request, response) => {
  const { search, role, status } = request.query;
  const where = {
    ...(status ? { status: String(status).toUpperCase() } : {}),
    ...(role ? { role: { name: String(role).toUpperCase() } } : {}),
    ...(search ? {
      OR: [
        { firstName: { contains: String(search) } },
        { lastName: { contains: String(search) } },
        { email: { contains: String(search) } },
      ],
    } : {}),
  };
  const employees = await prisma.user.findMany({ where, include: employeeInclude, orderBy: [{ createdAt: 'desc' }] });
  response.json({ data: employees.map(serializeEmployee), count: employees.length });
}));

employeesRouter.get('/:id', asyncRoute(async (request, response) => {
  const employee = await prisma.user.findUnique({ where: { id: Number(request.params.id) }, include: employeeInclude });
  if (!employee) throw notFound('Employee not found');
  response.json({ data: serializeEmployee(employee) });
}));

employeesRouter.patch('/:id', asyncRoute(async (request, response) => {
  const input = parse(employeeUpdateSchema, request.body);
  const existing = await prisma.user.findUnique({ where: { id: Number(request.params.id) } });
  if (!existing) throw notFound('Employee not found');
  const role = input.role ? await getRole(input.role) : null;
  const employee = await prisma.user.update({
    where: { id: existing.id },
    data: {
      ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
      ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.password ? { passwordHash: await bcrypt.hash(input.password, 12) } : {}),
      ...(role ? { roleId: role.id } : {}),
    },
    include: employeeInclude,
  });
  response.json({ data: serializeEmployee(employee) });
}));

employeesRouter.patch('/:id/status', asyncRoute(async (request, response) => {
  const status = request.body?.status;
  if (!['ACTIVE', 'INACTIVE'].includes(status)) throw badRequest('status must be ACTIVE or INACTIVE');
  const employee = await prisma.user.update({ where: { id: Number(request.params.id) }, data: { status }, include: employeeInclude }).catch((error) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw notFound('Employee not found');
    throw error;
  });
  response.json({ data: serializeEmployee(employee) });
}));

employeesRouter.patch('/:id/role', asyncRoute(async (request, response) => {
  if (!request.body?.role) throw badRequest('role is required');
  const role = await getRole(String(request.body.role).toUpperCase());
  const employee = await prisma.user.update({ where: { id: Number(request.params.id) }, data: { roleId: role.id }, include: employeeInclude }).catch((error) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw notFound('Employee not found');
    throw error;
  });
  response.json({ data: serializeEmployee(employee) });
}));

employeesRouter.delete('/:id', asyncRoute(async (request, response) => {
  await prisma.user.delete({ where: { id: Number(request.params.id) } }).catch((error) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw notFound('Employee not found');
    throw error;
  });
  response.status(204).send();
}));
