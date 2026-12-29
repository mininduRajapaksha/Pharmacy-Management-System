import prisma from "../config/database.js";

const supplierSelect = {
  id: true,
  supplierCode: true,
  name: true,
  contactName: true,
  phone: true,
  email: true,
  address: true,
  registrationNumber: true,
  status: true,
  createdAt: true,
  updatedAt: true,
};

export const createSupplierRepository = (database = prisma) => ({
  async list({ search, status, skip, take }) {
    const where = {
      ...(status && { status }),
      ...(search && {
        OR: [
          { supplierCode: { contains: search } },
          { name: { contains: search } },
          { contactName: { contains: search } },
          { email: { contains: search } },
        ],
      }),
    };
    const [items, total] = await Promise.all([
      database.supplier.findMany({
        where,
        select: supplierSelect,
        orderBy: [{ name: "asc" }, { id: "asc" }],
        skip,
        take,
      }),
      database.supplier.count({ where }),
    ]);
    return { items, total };
  },

  findById(id) {
    return database.supplier.findUnique({
      where: { id },
      select: supplierSelect,
    });
  },

  create(data) {
    return database.supplier.create({
      data,
      select: supplierSelect,
    });
  },

  update(id, data) {
    return database.supplier.update({
      where: { id },
      data,
      select: supplierSelect,
    });
  },

  setStatus(id, status) {
    return database.supplier.update({
      where: { id },
      data: { status },
      select: supplierSelect,
    });
  },

  async purchaseHistory({ supplierId, skip, take }) {
    const where = { supplierId };
    const [items, total] = await Promise.all([
      database.purchaseOrder.findMany({
        where,
        select: {
          id: true,
          poNumber: true,
          orderDate: true,
          expectedDate: true,
          status: true,
          currency: true,
          subtotal: true,
          taxAmount: true,
          totalAmount: true,
          createdAt: true,
          goodsReceipts: {
            select: {
              id: true,
              receiptNumber: true,
              status: true,
              receivedAt: true,
            },
            orderBy: { receivedAt: "desc" },
          },
        },
        orderBy: [{ orderDate: "desc" }, { id: "desc" }],
        skip,
        take,
      }),
      database.purchaseOrder.count({ where }),
    ]);
    return { items, total };
  },
});

export default createSupplierRepository();