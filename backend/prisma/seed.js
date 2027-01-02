
import "dotenv/config";

import bcrypt from "bcryptjs";
import prisma from "../src/config/database.js";

// --------------------------------------------------
// MediPharm System Roles
// --------------------------------------------------

const roles = [
  {
    code: "ADMIN",
    name: "Pharmacy Owner / Super Admin",
    description:
      "Manage users, permissions, medicines, suppliers and system settings.",
    isSystem: true,
    isActive: true,
  },
  {
    code: "MANAGER",
    name: "Pharmacy Manager",
    description:
      "Manage daily operations, suppliers, purchases, reports and employees.",
    isSystem: false,
    isActive: true,
  },
  {
    code: "PHARMACIST",
    name: "Pharmacist",
    description:
      "Manage prescriptions and medicine sales.",
    isSystem: false,
    isActive: true,
  },
  {
    code: "CASHIER",
    name: "Cashier",
    description:
      "Manage purchases, payments, bills and returns.",
    isSystem: false,
    isActive: true,
  },
  {
    code: "INVENTORY_STAFF",
    name: "Inventory Staff",
    description:
      "Manage medicine batches, stock and expiry dates.",
    isSystem: false,
    isActive: true,
  },
  {
    code: "CUSTOMER",
    name: "Customer",
    description:
      "Access permitted product information and personal purchase history.",
    isSystem: false,
    isActive: true,
  },
];

// --------------------------------------------------
// Seed Roles
// --------------------------------------------------

const seedRoles = async (tx) => {
  for (const roleData of roles) {
    await tx.role.upsert({
      where: {
        code: roleData.code,
      },
      update: {
        name: roleData.name,
        description: roleData.description,
        isActive: roleData.isActive,
      },
      create: roleData,
    });
  }

  console.log("All six system roles seeded successfully.");
};

// --------------------------------------------------
// Seed Administrator
// --------------------------------------------------

const seedAdmin = async (tx) => {
  const email = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
  const displayName = process.env.ADMIN_SEED_DISPLAY_NAME?.trim();
  const password = process.env.ADMIN_SEED_PASSWORD;

  // Validate environment variables
  if (!email || !displayName || !password) {
    throw new Error(
      "Missing administrator seed environment variables."
    );
  }

  if (password.length < 8) {
    throw new Error(
      "Administrator password must contain at least 8 characters."
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  // Find the ADMIN role
  const adminRole = await tx.role.findUnique({
    where: {
      code: "ADMIN",
    },
  });

  if (!adminRole || !adminRole.isActive) {
    throw new Error("The ADMIN role is missing or inactive.");
  }

  // Check whether administrator already exists
  let admin = await tx.user.findUnique({
    where: {
      email,
    },
  });

  // Create administrator if not found
  if (!admin) {
    admin = await tx.user.create({
      data: {
        email,
        displayName,
        passwordHash,
        isActive: true,
      },
    });

    console.log("Administrator account created.");
  } else {
    console.log("Administrator account already exists.");
  }

  // Assign ADMIN role if not already assigned
  await tx.userRole.upsert({
    where: {
      userId_roleId: {
        userId: admin.id,
        roleId: adminRole.id,
      },
    },
    update: {},
    create: {
      userId: admin.id,
      roleId: adminRole.id,
    },
  });

  console.log("Administrator role assignment verified.");
  console.log(`Email: ${admin.email}`);
  console.log(`User ID: ${admin.id.toString()}`);
};

// --------------------------------------------------
// Main Seed Function
// --------------------------------------------------

const main = async () => {
  try {
    await prisma.$connect();

    console.log("Connected to MySQL.");

    await prisma.$transaction(async (tx) => {
      // 1. Seed all system roles
      await seedRoles(tx);

      // 2. Seed administrator account
      await seedAdmin(tx);
    });

    console.log("Database seeding completed successfully.");
  } catch (error) {
    console.error("Database seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

main();
