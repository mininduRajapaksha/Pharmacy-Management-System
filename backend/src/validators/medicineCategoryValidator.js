
import { z } from "zod";

// --------------------------------------------------
// Create Medicine Category
// POST /api/v1/medicine-categories
// --------------------------------------------------

export const createMedicineCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must contain at least 2 characters.")
    .max(100, "Category name cannot exceed 100 characters."),

  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters.")
    .nullable()
    .optional(),

  sortOrder: z
    .number()
    .int("Sort order must be an integer.")
    .min(0, "Sort order cannot be negative.")
    .default(0),
});

// --------------------------------------------------
// Update Medicine Category
// PUT /api/v1/medicine-categories/:id
// --------------------------------------------------

export const updateMedicineCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Category name must contain at least 2 characters.")
      .max(100, "Category name cannot exceed 100 characters.")
      .optional(),

    description: z
      .string()
      .trim()
      .max(500, "Description cannot exceed 500 characters.")
      .nullable()
      .optional(),

    sortOrder: z
      .number()
      .int("Sort order must be an integer.")
      .min(0, "Sort order cannot be negative.")
      .optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided for an update.",
    }
  );

// --------------------------------------------------
// List Medicine Categories
// GET /api/v1/medicine-categories
// --------------------------------------------------

export const listMedicineCategoriesQuerySchema = z.object({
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
    z.string()
      .trim()
      .max(100, "Search cannot exceed 100 characters.")
      .optional()
  ),

  isActive: z.enum(["true", "false", "all"]).default("all"),
});

// --------------------------------------------------
// Medicine Category ID
// --------------------------------------------------

export const medicineCategoryIdParamSchema = z.object({
  id: z
    .string()
    .regex(
      /^[1-9]\d*$/,
      "Category ID must be a positive integer."
    ),
});

// List medicines assigned to a category
export const listCategoryMedicinesQuerySchema = z.object({
  page: z.coerce.number()
    .int("Page must be an integer.")
    .min(1, "Page must be at least 1.")
    .default(1),

  limit: z.coerce.number()
    .int("Limit must be an integer.")
    .min(1, "Limit must be at least 1.")
    .max(100, "Limit cannot exceed 100.")
    .default(10),

  search: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string()
      .trim()
      .max(200, "Search cannot exceed 200 characters.")
      .optional()
  ),

  isActive: z.enum(["true", "false", "all"]).default("all"),
});