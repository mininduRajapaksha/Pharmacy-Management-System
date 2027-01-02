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

const DEFAULT_APPLICATION_TIME_ZONE = "Asia/Colombo";

const zonedMidnightToUtc = (year, month, day, timeZone) => {
  const targetLocalEpoch = Date.UTC(year, month - 1, day);
  let timestamp = targetLocalEpoch;
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  // Correct the UTC guess using the timezone's represented wall-clock time.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = Object.fromEntries(
      formatter.formatToParts(new Date(timestamp))
        .filter(({ type }) => type !== "literal")
        .map(({ type, value }) => [type, Number(value)]),
    );
    const representedLocalEpoch = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
    );
    const correction = targetLocalEpoch - representedLocalEpoch;
    timestamp += correction;
    if (correction === 0) break;
  }

  return new Date(timestamp);
};

export const getCalendarDayBounds = (
  now = new Date(),
  timeZone = process.env.APP_TIME_ZONE || DEFAULT_APPLICATION_TIME_ZONE,
) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(now)
      .filter(({ type }) => type !== "literal")
      .map(({ type, value }) => [type, Number(value)]),
  );
  const nextDay = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + 1));

  return {
    start: zonedMidnightToUtc(parts.year, parts.month, parts.day, timeZone),
    end: zonedMidnightToUtc(
      nextDay.getUTCFullYear(),
      nextDay.getUTCMonth() + 1,
      nextDay.getUTCDate(),
      timeZone,
    ),
  };
};

// --------------------------------------------------
// User Service
// --------------------------------------------------

export const createUserService = (repository = userRepository, db = prisma) => {

  // --------------------------------------------------
  // Validate Active Roles
  // --------------------------------------------------

  const validateRoles = async (roleCodes, client = db) => {
    if (!Array.isArray(roleCodes) || roleCodes.length !== 1) {
      throw createError("Exactly one role must be assigned to a user.", 400);
    }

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

  // --------------------------------------------------
  // Signed-in-today user statistic
  // --------------------------------------------------

  const getStatistics = async (now = new Date()) => {
    const { start, end } = getCalendarDayBounds(now);
    const signedInToday = await repository.countUsersLoggedInBetween(start, end);
    return { signedInToday };
  };

  // --------------------------------------------------
  // Permanently delete an unreferenced user account
  // --------------------------------------------------

  const permanentlyDeleteUser = async (id, requestingUserId) => {
    if (String(id) === String(requestingUserId)) {
      throw createError("You cannot permanently delete your own account.", 403);
    }

    try {
      return await db.$transaction(async (tx) => {
        const user = await repository.findById(id, tx);
        if (!user) throw createError("User not found.", 404);

        const isActiveAdministrator = user.isActive && user.userRoles.some(
          ({ role }) => role.code === "ADMIN" && role.isActive,
        );
        if (isActiveAdministrator) {
          const adminCount = await repository.countActiveAdministrators(tx);
          if (adminCount <= 1) {
            throw createError(
              "The last active administrator cannot be permanently deleted.",
              409,
            );
          }
        }

        const blockers = await repository.findDeletionBlockers(id, tx);
        if (blockers === null) throw createError("User not found.", 404);
        if (blockers.length) {
          throw createError(
            `This user cannot be permanently deleted because existing records reference the account: ${blockers.join(", ")}.`,
            409,
          );
        }

        await repository.deleteUser(id, tx);
        return { id: String(id) };
      }, { isolationLevel: "Serializable" });
    } catch (error) {
      if (error.statusCode) throw error;
      if (error.code === "P2003") {
        throw createError(
          "This user cannot be deleted because a protected record references the account.",
          409,
        );
      }
      if (error.code === "P2034") {
        throw createError(
          "The account changed while deletion was being checked. Refresh the user list and try again.",
          409,
        );
      }
      throw error;
    }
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
    getStatistics,
    permanentlyDeleteUser,
  };
};

export default createUserService();
