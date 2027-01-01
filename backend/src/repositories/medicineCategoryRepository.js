import prisma from "../config/database.js";

// --------------------------------------------------
// Find category by ID
// --------------------------------------------------
const findById = async (id) => {
  return prisma.medicineCategory.findUnique({
    where: {
      id: BigInt(id),
    },
  });
};

// --------------------------------------------------
// Find category by name
// Used to check duplicate category names
// --------------------------------------------------
const findByName = async (name) => {
  return prisma.medicineCategory.findUnique({
    where: {
      name,
    },
  });
};

// --------------------------------------------------
// Get categories with pagination and filters
// --------------------------------------------------
const findMany = async ({
  page = 1,
  limit = 10,
  search,
  isActive = "all",
}) => {
  const where = {};

  if (search) {
    where.name = {
      contains: search,
    };
  }

  if (isActive !== "all") {
    where.isActive = isActive === "true";
  }

  return prisma.medicineCategory.findMany({
    where,
    skip: (page - 1) * limit,
    take: limit,
    orderBy: [
      {
        sortOrder: "asc",
      },
      {
        name: "asc",
      },
    ],
  });
};

// --------------------------------------------------
// Count categories using the same filters
// Used for pagination metadata
// --------------------------------------------------
const count = async ({ search, isActive = "all" }) => {
  const where = {};

  if (search) {
    where.name = {
      contains: search,
    };
  }

  if (isActive !== "all") {
    where.isActive = isActive === "true";
  }

  return prisma.medicineCategory.count({
    where,
  });
};

// Find medicines assigned to a category
const findMedicinesByCategory = async ({
  categoryId,
  page = 1,
  limit = 10,
  search,
  isActive = "all",
}) => {
  const where = {
    categoryId: BigInt(categoryId),
  };

  // Search by medicine name, code, or generic name
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { code: { contains: search } },
      { genericName: { contains: search } },
    ];
  }

  // Filter by active status
  if (isActive !== "all") {
    where.isActive = isActive === "true";
  }

  return prisma.medicine.findMany({
    where,
    skip: (page - 1) * limit,
    take: limit,
    orderBy: {
      name: "asc",
    },
  });
};

// --------------------------------------------------
// Count medicines assigned to a category
// --------------------------------------------------
const countMedicinesByCategory = async ({
  categoryId,
  search,
  isActive = "all",
}) => {
  const where = {
    categoryId: BigInt(categoryId),
  };

  if (search) {
    where.OR = [
      { name: { contains: search } },
      { code: { contains: search } },
      { genericName: { contains: search } },
    ];
  }

  if (isActive !== "all") {
    where.isActive = isActive === "true";
  }

  return prisma.medicine.count({ where });
};

// --------------------------------------------------
// Create category
// --------------------------------------------------
const create = async (data) => {
  return prisma.medicineCategory.create({
    data,
  });
};

// --------------------------------------------------
// Update category details
// --------------------------------------------------
const update = async (id, data) => {
  return prisma.medicineCategory.update({
    where: {
      id: BigInt(id),
    },
    data,
  });
};

// --------------------------------------------------
// Count active medicines assigned to a category
// --------------------------------------------------
const countActiveMedicinesByCategory = async (categoryId) => {
  return prisma.medicine.count({
    where: {
      categoryId: BigInt(categoryId),
      isActive: true,
    },
  });
};

// --------------------------------------------------
// Deactivate category
// --------------------------------------------------
const deactivate = async (id) => {
  return prisma.medicineCategory.update({
    where: {
      id: BigInt(id),
    },
    data: {
      isActive: false,
    },
  });
};

// --------------------------------------------------
// Activate category
// --------------------------------------------------
const activate = async (id) => {
  return prisma.medicineCategory.update({
    where: {
      id: BigInt(id),
    },
    data: {
      isActive: true,
    },
  });
};

const medicineCategoryRepository = {
  findById,
  findByName,
  findMany,
  count,
  create,
  update,
  deactivate,
  activate,
  countActiveMedicinesByCategory,
  countMedicinesByCategory,
  findMedicinesByCategory,
};

export default medicineCategoryRepository;
