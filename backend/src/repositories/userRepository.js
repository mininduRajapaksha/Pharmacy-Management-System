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
    findRolesByCodes,
    findActiveRoles,
    createUser,
    createUserRoles,
    updateUser,
    deactivateUser,
    activateUser,
    deleteUserRoles,
    countActiveAdministrators,
    revokeActiveSessions,
  };
};

export default createUserRepository;
