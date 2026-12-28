import { Router } from 'express';
import { asyncRoute } from '../errors.js';
import { prisma } from '../db.js';

export const healthRouter = Router();

healthRouter.get('/', (_request, response) => {
  response.json({ status: 'ok', service: 'pharmacy-management-backend' });
});

healthRouter.get('/db', asyncRoute(async (_request, response) => {
  await prisma.$queryRaw`SELECT 1`;
  response.json({ status: 'ok', database: 'connected' });
}));
