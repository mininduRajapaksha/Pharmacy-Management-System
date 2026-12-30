import { z } from "zod";

// --------------------------------------------------
// Reusable validation fields
// --------------------------------------------------

const optionalUsername = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().trim().min(3, "Username must contain at least 3 characters.")
    .max(80, "Username cannot exceed 80 characters.")
    .optional()
);

const optionalEmail = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().trim().email("Please provide a valid email address.")
    .max(254, "Email cannot exceed 254 characters.")
    .transform((value) => value.toLowerCase())
    .optional()
);

const roleCodesSchema = z
  .array(
    z.string()
      .trim()
      .min(1, "Role code cannot be empty.")
      .transform((value) => value.toUpperCase())
  )
  .min(1, "At least one role must be assigned.")
  .refine(
    (codes) => new Set(codes).size === codes.length,
    "Duplicate role codes are not allowed."
  );

// --------------------------------------------------
// Create User
// POST /api/v1/users
// --------------------------------------------------

export const createUserSchema = z
  .object({
    username: optionalUsername,

    email: optionalEmail,

    displayName: z
      .string()
      .trim()
      .min(1, "Display name is required.")
      .max(160, "Display name cannot exceed 160 characters."),

    password: z
      .string()
      .min(8, "Password must contain at least 8 characters.")
      .max(128, "Password cannot exceed 128 characters."),

    roleCodes: roleCodesSchema,
  })
  .refine(
    (data) => Boolean(data.username || data.email),
    {
      message: "At least a username or email address is required.",
      path: ["username"],
    }
  );

// --------------------------------------------------
// Update User
// PUT /api/v1/users/:id
// --------------------------------------------------

export const updateUserSchema = z
  .object({
    username: optionalUsername,

    email: optionalEmail,

    displayName: z
      .string()
      .trim()
      .min(1, "Display name cannot be empty.")
      .max(160, "Display name cannot exceed 160 characters.")
      .optional(),
  })
  .refine(
    (data) =>
      data.username !== undefined ||
      data.email !== undefined ||
      data.displayName !== undefined,
    {
      message: "At least one field must be provided for an update.",
    }
  );

// --------------------------------------------------
// Assign / Replace User Roles
// PUT /api/v1/users/:id/roles
// --------------------------------------------------

export const assignUserRolesSchema = z.object({
  roleCodes: roleCodesSchema,
});

// --------------------------------------------------
// List Users
// GET /api/v1/users
// --------------------------------------------------

export const listUsersQuerySchema = z.object({
  page: z.coerce
    .number()
    .int("Page must be an integer.")
    .min(1, "Page must be at least 1.")
    .default(1),

  limit: z.coerce
    .number()
    .int("Limit must be an integer.")
    .min(1, "Limit must be at least 1.")
    .max(100, "Limit cannot exceed 100.")
    .default(10),

  search: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string().trim().max(160, "Search cannot exceed 160 characters.").optional()
  ),

  isActive: z.enum(["true", "false", "all"]).default("all"),

  roleCode: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string()
      .trim()
      .min(1, "Role code cannot be empty.")
      .transform((value) => value.toUpperCase())
      .optional()
  ),
});

// --------------------------------------------------
// User ID route parameter
// GET /api/v1/users/:id
// PUT /api/v1/users/:id
// PATCH /api/v1/users/:id/deactivate
// PUT /api/v1/users/:id/roles
// --------------------------------------------------

export const userIdParamSchema = z.object({
  id: z
    .string()
    .regex(/^[1-9]\d*$/, "User ID must be a positive integer."),
});
