import bcrypt from 'bcryptjs';
import { PrismaClient, RoleName, UserStatus, PurchaseStatus, SaleStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const roles = [
    ['SUPER_ADMIN', 'Full system access'],
    ['ADMIN', 'Administrative access'],
    ['PHARMACIST', 'Pharmacy operations and prescriptions'],
    ['CASHIER', 'Point of sale operations'],
    ['PHARMACY_MANAGER', 'Pharmacy management and reporting'],
  ];
  for (const [name, description] of roles) {
    await prisma.role.upsert({ where: { name }, update: { description }, create: { name, description } });
  }

  const adminRole = await prisma.role.findUniqueOrThrow({ where: { name: RoleName.SUPER_ADMIN } });
  const admin = await prisma.user.upsert({
    where: { email: 'admin@medipharm.local' },
    update: { status: UserStatus.ACTIVE, roleId: adminRole.id },
    create: {
      firstName: 'System', lastName: 'Administrator', email: 'admin@medipharm.local',
      passwordHash: await bcrypt.hash('Admin123!', 12), status: UserStatus.ACTIVE, roleId: adminRole.id,
    },
  });

  const categories = await Promise.all(['Antibiotic', 'Pain Relief', 'Diabetes', 'Allergy', 'Gastro'].map((name) =>
    prisma.category.upsert({ where: { name }, update: {}, create: { name } })));
  const categoryByName = new Map(categories.map((category) => [category.name, category]));
  const medicineInputs = [
    ['Amoxicillin 500mg', 'Amoxicillin', 'AMX-500', 'Antibiotic', 8.5],
    ['Paracetamol 500mg', 'Paracetamol', 'PCM-500', 'Pain Relief', 3.25],
    ['Metformin 500mg', 'Metformin', 'MET-500', 'Diabetes', 5.75],
    ['Cetirizine 10mg', 'Cetirizine', 'CET-010', 'Allergy', 4.1],
    ['Omeprazole 20mg', 'Omeprazole', 'OMP-020', 'Gastro', 6.4],
  ];
  const medicines = [];
  for (const [name, genericName, sku, category, unitPrice] of medicineInputs) {
    medicines.push(await prisma.medicine.upsert({
      where: { sku }, update: {}, create: { name, genericName, code: sku, sku, manufacturer: 'MediPharm Labs', unitPrice, sellingPrice: unitPrice, categoryId: categoryByName.get(category).id, reorderLevel: 30, isActive: true, requiresPrescription: category === 'Antibiotic' || category === 'Diabetes' },
    }));
  }
  for (const [index, medicine] of medicines.entries()) {
    await prisma.batch.upsert({
      where: { medicineId_batchNumber: { medicineId: medicine.id, batchNumber: `B-${1001 + index}` } },
      update: {}, create: { medicineId: medicine.id, batchNumber: `B-${1001 + index}`, expiryDate: new Date(`2027-0${index + 2}-15`), quantity: 120 - index * 12, costPrice: Number(medicine.unitPrice) * 0.65 },
    });
  }

  const customer = await prisma.customer.upsert({ where: { email: 'customer@example.com' }, update: {}, create: { firstName: 'Amaya', lastName: 'Fernando', phone: '+94771234567', email: 'customer@example.com' } });
  const supplier = await prisma.supplier.findFirst({ where: { name: 'MediSupply Lanka' } }) || await prisma.supplier.create({ data: { name: 'MediSupply Lanka', contactName: 'Nimal Perera', email: 'sales@medisupply.local', phone: '+94112345678', address: 'Colombo, Sri Lanka' } });
  const sale = await prisma.sale.upsert({
    where: { invoiceNo: 'SL-SEED-001' }, update: {}, create: { invoiceNo: 'SL-SEED-001', status: SaleStatus.COMPLETED, total: 11.75, customerId: customer.id, cashierId: admin.id, items: { create: [{ medicineId: medicines[0].id, quantity: 1, unitPrice: medicines[0].unitPrice }, { medicineId: medicines[1].id, quantity: 1, unitPrice: medicines[1].unitPrice }] } },
  });
  await prisma.purchase.upsert({
    where: { orderNo: 'PO-SEED-001' }, update: {}, create: { orderNo: 'PO-SEED-001', status: PurchaseStatus.RECEIVED, total: 425, supplierId: supplier.id, createdById: admin.id, receivedAt: new Date(), items: { create: [{ medicineId: medicines[0].id, quantity: 50, unitCost: 5.5 }, { medicineId: medicines[1].id, quantity: 100, unitCost: 2.1 }] } },
  });
  await prisma.auditLog.create({ data: { action: 'Seeded sample data', target: sale.invoiceNo, category: 'System', result: 'Success', userId: admin.id } });
  await prisma.pharmacySettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1, pharmacyName: 'MediPharm Pharmacy', legalName: 'MediPharm Pharmacy (Pvt) Ltd', address: 'Colombo, Sri Lanka', phone: '+94112345678', email: 'info@medipharm.local', currency: 'USD', receiptHeader: 'Thank you for choosing MediPharm', receiptFooter: 'No returns without receipt', invoicePrefix: 'INV-', taxRate: 0 } });
  console.log('Seed complete: roles, super admin, categories, medicines, batches, customer, supplier, sale, purchase, and audit log created.');
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
