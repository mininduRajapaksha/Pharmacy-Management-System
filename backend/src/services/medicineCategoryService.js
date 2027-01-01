import medicineCategoryRepository from "../repositories/medicineCategoryRepository.js";

// --------------------------------------------------
// Custom service error
// --------------------------------------------------
const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// --------------------------------------------------
// Create Medicine Category
// --------------------------------------------------
const createCategory = async (data) => {
  const existingCategory =
    await medicineCategoryRepository.findByName(data.name);

  if (existingCategory) {
    throw createError(
      "A medicine category with this name already exists.",
      409
    );
  }

  return medicineCategoryRepository.create({
    name: data.name,
    description: data.description ?? null,
    sortOrder: data.sortOrder,
  });
};

// --------------------------------------------------
// Get All Medicine Categories
// --------------------------------------------------
const getAllCategories = async (query) => {
  const { page, limit, search, isActive } = query;

  const [categories, total] = await Promise.all([
    medicineCategoryRepository.findMany({
      page,
      limit,
      search,
      isActive,
    }),
    medicineCategoryRepository.count({
      search,
      isActive,
    }),
  ]);

  return {
    categories,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// --------------------------------------------------
// Get Medicine Category By ID
// --------------------------------------------------
const getCategoryById = async (id) => {
  const category = await medicineCategoryRepository.findById(id);

  if (!category) {
    throw createError("Medicine category not found.", 404);
  }

  return category;
};

// --------------------------------------------------
// Get medicines assigned to a specific category
// --------------------------------------------------
const getCategoryMedicines = async (id, query) => {
  // Check whether the category exists
  const category = await medicineCategoryRepository.findById(id);

  if (!category) {
    throw createError("Medicine category not found.", 404);
  }

  const { page, limit, search, isActive } = query;

  // Retrieve medicines and total count simultaneously
  const [medicines, total] = await Promise.all([
    medicineCategoryRepository.findMedicinesByCategory({
      categoryId: id,
      page,
      limit,
      search,
      isActive,
    }),

    medicineCategoryRepository.countMedicinesByCategory({
      categoryId: id,
      search,
      isActive,
    }),
  ]);

  return {
    medicines,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// --------------------------------------------------
// Update Medicine Category
// --------------------------------------------------
const updateCategory = async (id, data) => {
  const category = await medicineCategoryRepository.findById(id);

  if (!category) {
    throw createError("Medicine category not found.", 404);
  }

  if (data.name && data.name !== category.name) {
    const existingCategory =
      await medicineCategoryRepository.findByName(data.name);

    if (existingCategory) {
      throw createError(
        "A medicine category with this name already exists.",
        409
      );
    }
  }

  return medicineCategoryRepository.update(id, data);
};

// --------------------------------------------------
// Deactivate Medicine Category
// --------------------------------------------------
const deactivateCategory = async (id) => {
  const category = await medicineCategoryRepository.findById(id);

  if (!category) {
    throw createError("Medicine category not found.", 404);
  }

  if (!category.isActive) {
    throw createError("Medicine category is already inactive.", 400);
  }

  // Check whether active medicines are assigned
  const activeMedicineCount =
    await medicineCategoryRepository.countActiveMedicinesByCategory(id);

  if (activeMedicineCount > 0) {
    throw createError(
      "Cannot deactivate this category because it has active medicines assigned.",
      409
    );
  }

  return medicineCategoryRepository.deactivate(id);
};

// --------------------------------------------------
// Activate Medicine Category
// --------------------------------------------------
const activateCategory = async (id) => {
  const category = await medicineCategoryRepository.findById(id);

  if (!category) {
    throw createError("Medicine category not found.", 404);
  }

  if (category.isActive) {
    throw createError(
      "Medicine category is already active.",
      400
    );
  }

  return medicineCategoryRepository.activate(id);
};

// --------------------------------------------------
// Export Service
// --------------------------------------------------
const medicineCategoryService = {
  createCategory,
  getAllCategories,
  getCategoryById,
  getCategoryMedicines,
  updateCategory,
  deactivateCategory,
  activateCategory,
};

export default medicineCategoryService;