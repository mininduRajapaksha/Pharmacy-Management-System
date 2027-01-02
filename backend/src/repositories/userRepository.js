import prisma from "../config/database.js";

// Fields safe to return in API responses.
// Never return passwordHash from the repository's user queries.
const userSelect = {
  id: true,
  email: true,
  displayName: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,

  userRoles: {
    select: {
      assignedAt: true,
      role: {
        select: {
          id: true,
          code: true,
          name: true,
          description: true,
          isActive: true,
        },
      },
    },
  },
};

const roleSelect = {
  id: true,
  code: true,
  name: true,
  description: true,
  isSystem: true,
  isActive: true,
};

const createUserRepository = (db = prisma) => {
  // --------------------------------------------------
  // Find User by ID
  // --------------------------------------------------

  const findById = async (id, client = db) => {
    return client.user.findUnique({
      where: {
        id: BigInt(id),
      },
      select: userSelect,
    });
  };

  // --------------------------------------------------
  // Find User by Email
  // --------------------------------------------------

  const findByEmail = async (email, client = db) => {
    return client.user.findUnique({
      where: {
        email: email.toLowerCase(),
      },
      select: {
        id: true,
        email: true,
        displayName: true,
        isActive: true,
      },
    });
  };

  // --------------------------------------------------
  // List Users
  // --------------------------------------------------

  const findUsers = async (
    { skip, take, where },
    client = db
  ) => {
    return client.user.findMany({
      where,
      skip,
      take,
      orderBy: {
        createdAt: "desc",
      },
      select: userSelect,
    });
  };

  // --------------------------------------------------
  // Count Users
  // --------------------------------------------------

  const countUsers = async (where = {}, client = db) => {
    return client.user.count({
      where,
    });
  };

  // Count accounts (rather than login events) whose latest login falls in a day.
  const countUsersLoggedInBetween = async (start, end, client = db) => {
    return client.user.count({
      where: {
        lastLoginAt: {
          gte: start,
          lt: end,
        },
      },
    });
  };

  // --------------------------------------------------
  // Find Roles by Codes
  // --------------------------------------------------

  const findRolesByCodes = async (roleCodes, client = db) => {
    return client.role.findMany({
      where: {
        code: {
          in: roleCodes,
        },
        isActive: true,
      },
      select: roleSelect,
    });
  };

  // --------------------------------------------------
  // Get All Active Roles
  // --------------------------------------------------

  const findActiveRoles = async (client = db) => {
    return client.role.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        name: "asc",
      },
      select: roleSelect,
    });
  };

  // --------------------------------------------------
  // Create User
  // --------------------------------------------------

  const createUser = async (data, client = db) => {
    return client.user.create({
      data,
      select: userSelect,
    });
  };

  // --------------------------------------------------
  // Create User Role Assignments
  // --------------------------------------------------

  const createUserRoles = async (assignments, client = db) => {
    return client.userRole.createMany({
      data: assignments,
    });
  };

  // --------------------------------------------------
  // Update User
  // --------------------------------------------------

  const updateUser = async (id, data, client = db) => {
    return client.user.update({
      where: {
        id: BigInt(id),
      },
      data,
      select: userSelect,
    });
  };

  // --------------------------------------------------
  // Deactivate User
  // --------------------------------------------------

  const deactivateUser = async (id, client = db) => {
    return client.user.update({
      where: {
        id: BigInt(id),
      },
      data: {
        isActive: false,
      },
      select: userSelect,
    });
  };

  // --------------------------------------------------
  // Activate user
  // --------------------------------------------------

  const activateUser = async (id, client = db) => {
    return client.user.update({
      where: { id: BigInt(id) },
      data: { isActive: true },
      select: userSelect,
    });
  };

  // --------------------------------------------------
  // Remove Existing User Role Assignments
  // --------------------------------------------------

  const deleteUserRoles = async (userId, client = db) => {
    return client.userRole.deleteMany({
      where: {
        userId: BigInt(userId),
      },
    });
  };

  // --------------------------------------------------
  // Count Active Administrators
  // --------------------------------------------------

  const countActiveAdministrators = async (client = db) => {
    return client.user.count({
      where: {
        isActive: true,
        userRoles: {
          some: {
            role: {
              code: "ADMIN",
              isActive: true,
            },
          },
        },
      },
    });
  };

  // Load only whether each schema-defined User reference exists. Even nullable
  // SetNull references block deletion so existing attribution and audit data stay intact.
  const findDeletionBlockers = async (id, client = db) => {
    const user = await client.user.findUnique({
      where: { id: BigInt(id) },
      select: {
        assignedUserRoles: { take: 1, select: { userId: true } },
        updatedSettings: { take: 1, select: { id: true } },
        auditLogs: { take: 1, select: { id: true } },
        createdMedicineBatches: { take: 1, select: { id: true } },
        stockMovements: { take: 1, select: { id: true } },
        acknowledgedInventoryAlerts: { take: 1, select: { id: true } },
        createdStockAdjustments: { take: 1, select: { id: true } },
        approvedStockAdjustments: { take: 1, select: { id: true } },
        createdPurchaseOrders: { take: 1, select: { id: true } },
        approvedPurchaseOrders: { take: 1, select: { id: true } },
        purchaseOrderChanges: { take: 1, select: { id: true } },
        receivedGoodsReceipts: { take: 1, select: { id: true } },
        createdPrescriptions: { take: 1, select: { id: true } },
        reviewedPrescriptions: { take: 1, select: { id: true } },
        uploadedPrescriptionDocuments: { take: 1, select: { id: true } },
        requestedSalesReturns: { take: 1, select: { id: true } },
        processedSalesReturns: { take: 1, select: { id: true } },
        processedSaleRefunds: { take: 1, select: { id: true } },
        salesAsCashier: { take: 1, select: { id: true } },
        recordedSalePayments: { take: 1, select: { id: true } },
      },
    });

    if (!user) return null;

    const labels = {
      assignedUserRoles: "role assignment history",
      updatedSettings: "system settings attribution",
      auditLogs: "audit logs",
      createdMedicineBatches: "medicine batches",
      stockMovements: "stock movements",
      acknowledgedInventoryAlerts: "inventory alert acknowledgements",
      createdStockAdjustments: "stock adjustments",
      approvedStockAdjustments: "stock adjustment approvals",
      createdPurchaseOrders: "purchase orders",
      approvedPurchaseOrders: "purchase order approvals",
      purchaseOrderChanges: "purchase order status history",
      receivedGoodsReceipts: "goods receipts",
      createdPrescriptions: "prescriptions",
      reviewedPrescriptions: "prescription reviews",
      uploadedPrescriptionDocuments: "prescription documents",
      requestedSalesReturns: "sales returns",
      processedSalesReturns: "processed sales returns",
      processedSaleRefunds: "sale refunds",
      salesAsCashier: "sales records",
      recordedSalePayments: "payment records",
    };

    return Object.entries(labels)
      .filter(([relation]) => user[relation].length > 0)
      .map(([, label]) => label);
  };

  const deleteUser = async (id, client = db) => {
    return client.user.delete({ where: { id: BigInt(id) } });
  };

// --------------------------------------------------
// Revoke Active User Sessions
// --------------------------------------------------

    const revokeActiveSessions = async (userId, client = db) => {
    return client.userSession.updateMany({
        where: {
        userId: BigInt(userId),
        revokedAt: null,
        },
        data: {
        revokedAt: new Date(),
        },
    });
};

  return {
    findById,
    findByEmail,
    findUsers,
    countUsers,
    countUsersLoggedInBetween,
    findRolesByCodes,
    findActiveRoles,
    createUser,
    createUserRoles,
    updateUser,
    deactivateUser,
    activateUser,
    deleteUserRoles,
    countActiveAdministrators,
    findDeletionBlockers,
    deleteUser,
    revokeActiveSessions,
  };
};

export default createUserRepository;
