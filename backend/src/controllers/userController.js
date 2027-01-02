import userService from "../services/userService.js";
import serializeBigInt from "../utils/serializeBigInt.js";

import {
  createUserSchema,
  updateUserSchema,
  assignUserRolesSchema,
  listUsersQuerySchema,
  userIdParamSchema,
} from "../validators/userValidator.js";

// --------------------------------------------------
// Validation Helper
// --------------------------------------------------

const validateRequest = (schema, data, res) => {
  const result = schema.safeParse(data);

  if (!result.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });

    return null;
  }

  return result.data;
};

// --------------------------------------------------
// Create User
// POST /api/v1/users
// --------------------------------------------------

export const createUserController = async (req, res) => {
  const data = validateRequest(createUserSchema, req.body, res);

  if (!data) return;

  const user = await userService.createUser(data, req.user.id);

  return res.status(201).json({
    success: true,
    message: "User created successfully.",
    data: serializeBigInt(user),
  });
};

// --------------------------------------------------
// List Users
// GET /api/v1/users
// --------------------------------------------------

export const listUsersController = async (req, res) => {
  const query = validateRequest(listUsersQuerySchema, req.query, res);

  if (!query) return;

  const result = await userService.listUsers(query);

  return res.status(200).json({
    success: true,
    message: "Users retrieved successfully.",
    data: serializeBigInt(result),
  });
};

// --------------------------------------------------
// Get User by ID
// GET /api/v1/users/:id
// --------------------------------------------------

export const getUserByIdController = async (req, res) => {
  const params = validateRequest(userIdParamSchema, req.params, res);

  if (!params) return;

  const user = await userService.getUserById(params.id);

  return res.status(200).json({
    success: true,
    message: "User retrieved successfully.",
    data: serializeBigInt(user),
  });
};

// --------------------------------------------------
// Update User
// PUT /api/v1/users/:id
// --------------------------------------------------

export const updateUserController = async (req, res) => {
  const params = validateRequest(userIdParamSchema, req.params, res);

  if (!params) return;

  const data = validateRequest(updateUserSchema, req.body, res);

  if (!data) return;

  const user = await userService.updateUser(params.id, data);

  return res.status(200).json({
    success: true,
    message: "User updated successfully.",
    data: serializeBigInt(user),
  });
};

// --------------------------------------------------
// Deactivate User
// PATCH /api/v1/users/:id/deactivate
// --------------------------------------------------

export const deactivateUserController = async (req, res) => {
  const params = validateRequest(userIdParamSchema, req.params, res);

  if (!params) return;

  const user = await userService.deactivateUser(
    params.id,
    req.user.id
  );

  return res.status(200).json({
    success: true,
    message: "User deactivated successfully.",
    data: serializeBigInt(user),
  });
};

// --------------------------------------------------
// Activate User
// PATCH /api/v1/users/:id/activate
// --------------------------------------------------

export const activateUserController = async (req, res) => {
  const params = validateRequest(userIdParamSchema, req.params, res);

  if (!params) return;

  const user = await userService.activateUser(params.id);

  return res.status(200).json({
    success: true,
    message: "User activated successfully.",
    data: serializeBigInt(user),
  });
};

// --------------------------------------------------
// Assign / Replace User Roles
// PUT /api/v1/users/:id/roles
// --------------------------------------------------

export const assignUserRolesController = async (req, res) => {
  const params = validateRequest(userIdParamSchema, req.params, res);

  if (!params) return;

  const data = validateRequest(assignUserRolesSchema, req.body, res);

  if (!data) return;

  const user = await userService.assignUserRoles(
    params.id,
    data.roleCodes,
    req.user.id
  );

  return res.status(200).json({
    success: true,
    message: "User roles updated successfully.",
    data: serializeBigInt(user),
  });
};

// --------------------------------------------------
// Get Available Active Roles
// GET /api/v1/users/roles
// --------------------------------------------------

export const getActiveRolesController = async (req, res) => {
  const roles = await userService.getActiveRoles();

  return res.status(200).json({
    success: true,
    message: "Available roles retrieved successfully.",
    data: serializeBigInt(roles),
  });
};

// --------------------------------------------------
// User Statistics
// GET /api/v1/users/statistics
// --------------------------------------------------

export const getUserStatisticsController = async (req, res) => {
  const statistics = await userService.getStatistics();

  return res.status(200).json({
    success: true,
    message: "User statistics retrieved successfully.",
    data: statistics,
  });
};

// --------------------------------------------------
// Permanently Delete User
// DELETE /api/v1/users/:id
// --------------------------------------------------

export const deleteUserController = async (req, res) => {
  const params = validateRequest(userIdParamSchema, req.params, res);

  if (!params) return;

  const result = await userService.permanentlyDeleteUser(params.id, req.user.id);

  return res.status(200).json({
    success: true,
    message: "User permanently deleted successfully.",
    data: result,
  });
};
