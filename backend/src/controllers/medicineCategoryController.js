import medicineCategoryService from "../services/medicineCategoryService.js";
import serializeBigInt from "../utils/serializeBigInt.js";

// --------------------------------------------------
// Create Medicine Category
// POST /api/v1/medicine-categories
// --------------------------------------------------
export const createCategoryController = async (req, res, next) => {
  try {
    const category = await medicineCategoryService.createCategory(
      req.body
    );

    res.status(201).json({
      success: true,
      message: "Medicine category created successfully.",
      data: serializeBigInt(category),
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Get All Medicine Categories
// GET /api/v1/medicine-categories
// --------------------------------------------------
export const getAllCategoriesController = async (req, res, next) => {
  try {
    const result = await medicineCategoryService.getAllCategories(
      req.validatedQuery
    );

    res.status(200).json({
      success: true,
      message: "Medicine categories retrieved successfully.",
      data: serializeBigInt(result.categories),
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Get Medicine Category By ID
// GET /api/v1/medicine-categories/:id
// --------------------------------------------------
export const getCategoryByIdController = async (req, res, next) => {
  try {
    const category = await medicineCategoryService.getCategoryById(
      req.validatedParams.id
    );

    res.status(200).json({
      success: true,
      message: "Medicine category retrieved successfully.",
      data: serializeBigInt(category),
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Update Medicine Category
// PUT /api/v1/medicine-categories/:id
// --------------------------------------------------
export const updateCategoryController = async (req, res, next) => {
  try {
    const category = await medicineCategoryService.updateCategory(
      req.validatedParams.id,
      req.validatedBody
    );

    res.status(200).json({
      success: true,
      message: "Medicine category updated successfully.",
      data: serializeBigInt(category),
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Deactivate Medicine Category
// PATCH /api/v1/medicine-categories/:id/deactivate
// --------------------------------------------------
export const deactivateCategoryController = async (req, res, next) => {
  try {
    const category = await medicineCategoryService.deactivateCategory(
      req.validatedParams.id
    );

    res.status(200).json({
      success: true,
      message: "Medicine category deactivated successfully.",
      data: serializeBigInt(category),
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Activate Medicine Category
// PATCH /api/v1/medicine-categories/:id/activate
// --------------------------------------------------
export const activateCategoryController = async (req, res, next) => {
  try {
    const category = await medicineCategoryService.activateCategory(
      req.validatedParams.id
    );

    res.status(200).json({
      success: true,
      message: "Medicine category activated successfully.",
      data: serializeBigInt(category),
    });
  } catch (error) {
    next(error);
  }
};

// Get medicines assigned to a category
// PATCH /api/v1/medicine-categories/:id/medicines
export const getCategoryMedicinesController = async (req, res, next) => {
  try {
    const result = await medicineCategoryService.getCategoryMedicines(
      req.validatedParams.id,
      req.validatedQuery
    );

    res.status(200).json({
      success: true,
      message: "Medicines in this category retrieved successfully.",
      data: serializeBigInt(result.medicines),
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};