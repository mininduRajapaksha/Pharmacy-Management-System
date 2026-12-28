import { prisma } from './db.js';

export async function recordAudit({ request, action, target, category, result = 'Success', metadata = null }) {
  const rawUserId = request.get('x-user-id');
  const userId = rawUserId && Number.isInteger(Number(rawUserId)) ? Number(rawUserId) : null;
  return prisma.auditLog.create({ data: { action, target: String(target), category, result, metadata, userId } });
}
