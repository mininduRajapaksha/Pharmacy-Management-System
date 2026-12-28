import { prisma } from '../src/db.js';

try {
  await prisma.$queryRaw`SELECT 1`;
  const [roles, employees] = await Promise.all([prisma.role.count(), prisma.user.count()]);
  console.log(JSON.stringify({ connected: true, roles, employees }));
} catch (error) {
  console.error(`Database connection failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
