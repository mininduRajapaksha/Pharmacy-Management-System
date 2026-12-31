import bcrypt from "bcryptjs";

import prisma from "../config/database.js";
import createUserRepository from "../repositories/userRepository.js";

const userRepository = createUserRepository(prisma);

// --------------------------------------------------
// Error Helper
// --------------------------------------------------

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// --------------------------------------------------
// User Service
// --------------------------------------------------

const createUserService = (repository = userRepository, db = prisma) => {

  // --------------------------------------------------
  // Validate Active Roles
  // --------------------------------------------------

  const validateRoles = async (roleCodes, client = db) => {
    const roles = await repository.findRolesByCodes(roleCodes, client);

    if (roles.length !== roleCodes.length) {
      throw createError(
        "One or more selected roles do not exist or are inactive.",
        400
      );
    }

    return roles;
  };

  // --------------------------------------------------
  // Create User
  // --------------------------------------------------

  const createUser = async (data, assignedByUserId) => {
    const existingUser = await repository.findByEmail(data.email);

    if (existingUser) {
      throw createError("An account with this email already exists.", 409);
    }

    const roles = await validateRoles(data.roleCodes);

    const passwordHash = await bcrypt.hash(data.password, 12);

    return db.$transaction(async (tx) => {
      const user = await repository.createUser(
        {
          email: data.email,
          displayName: data.displayName,
          passwordHash,
        },
        tx
      );

      await repository.createUserRoles(
        roles.map((role) => ({
          userId: user.id,
          roleId: role.id,
          assignedByUserId: BigInt(assignedByUserId),
        })),
        tx
      );

      return repository.findById(user.id, tx);
    });
  };

  // --------------------------------------------------
  // List Users
  // --------------------------------------------------

  const listUsers = async ({ page, limit, search, isActive, roleCode }) => {
    const where = {};

    if (search) {
      where.OR = [
        {
          email: {
            contains: search,
          },
        },
        {
          displayName: {
            contains: search,
          },
        },
      ];
    }

    if (isActive !== "all") {
      where.isActive = isActive === "true";
    }

    if (roleCode) {
      where.userRoles = {
        some: {
          role: {
            code: roleCode,
          },
        },
      };
    }

    const skip = (page - 1) * limit;

    const [users, totalUsers] = await Promise.all([
      repository.findUsers({ skip, take: limit, where }),
      repository.countUsers(where),
    ]);

    return {
      users,
      pagination: {
        currentPage: page,
        pageSize: limit,
        totalUsers,
        totalPages: Math.ceil(totalUsers / limit),
      },
    };
  };

  // --------------------------------------------------
  // Get User by ID
  // --------------------------------------------------

  const getUserById = async (id) => {
    const user = await repository.findById(id);

    if (!user) {
      throw createError("User not found.", 404);
    }

    return user;
  };

  // --------------------------------------------------
  // Update User
  // --------------------------------------------------

  const updateUser = async (id, data) => {
    const existingUser = await repository.findById(id);

    if (!existingUser) {
      throw createError("User not found.", 404);
    }

    if (data.email && data.email !== existingUser.email) {
      const emailOwner = await repository.findByEmail(data.email);

      if (emailOwner) {
        throw createError("This email address is already in use.", 409);
      }
    }

    return repository.updateUser(id, data);
  };

  // --------------------------------------------------
  // Deactivate User
  // --------------------------------------------------

  const deactivateUser = async (id, requestingUserId) => {
    if (String(id) === String(requestingUserId)) {
      throw createError("You cannot deactivate your own account.", 400);
    }

    const user = await repository.findById(id);

    if (!user) {
      throw createError("User not found.", 404);
    }

    if (!user.isActive) {
      throw createError("This user is already inactive.", 400);
    }

    const isAdministrator = user.userRoles.some(
      ({ role }) => role.code === "ADMIN" && role.isActive
    );

    return db.$transaction(async (tx) => {
      if (isAdministrator) {
        const adminCount = await repository.countActiveAdministrators(tx);

        if (adminCount <= 1) {
          throw createError(
            "The last active administrator cannot be deactivated.",
            400
          );
        }
      }

      await repository.deactivateUser(id, tx);
      await repository.revokeActiveSessions(id, tx);

      return repository.findById(id, tx);
    });
  };

  // --------------------------------------------------
  // Activate user
  // --------------------------------------------------
  const activateUser = async (id) => {
    const user = await repository.findById(id);

    if (!user) {
      throw createError("User not found.", 404);
    }

    if (user.isActive) {
      throw createError("This user is already active.", 400);
    }

    return repository.activateUser(id);
  };

  // --------------------------------------------------
  // Replace User Roles
  // PUT /api/v1/users/:id/roles
  // --------------------------------------------------

  const assignUserRoles = async (id, roleCodes, assignedByUserId) => {
    const user = await repository.findById(id);

    if (!user) {
      throw createError("User not found.", 404);
    }

    const roles = await validateRoles(roleCodes);

    const currentlyAdministrator = user.userRoles.some(
      ({ role }) => role.code === "ADMIN" && role.isActive
    );

    const willBeAdministrator = roles.some(
      (role) => role.code === "ADMIN"
    );

    return db.$transaction(async (tx) => {
      if (
        user.isActive &&
        currentlyAdministrator &&
        !willBeAdministrator
      ) {
        const adminCount = await repository.countActiveAdministrators(tx);

        if (adminCount <= 1) {
          throw createError(
            "The ADMIN role cannot be removed from the last active administrator.",
            400
          );
        }
      }

      await repository.deleteUserRoles(id, tx);

      await repository.createUserRoles(
        roles.map((role) => ({
          userId: BigInt(id),
          roleId: role.id,
          assignedByUserId: BigInt(assignedByUserId),
        })),
        tx
      );

      return repository.findById(id, tx);
    });
  };

  // --------------------------------------------------
  // Get Available Roles
  // --------------------------------------------------

  const getActiveRoles = async () => {
    return repository.findActiveRoles();
  };

  return {
    createUser,
    listUsers,
    getUserById,
    updateUser,
    deactivateUser,
    activateUser,
    assignUserRoles,
    getActiveRoles,
  };
};

export default createUserService();
