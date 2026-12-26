import "dotenv/config";

import bcrypt from "bcryptjs";
import prisma from "../src/config/database.js";

const seedAdmin = async () => {
  const username = process.env.ADMIN_SEED_USERNAME;
  const email = process.env.ADMIN_SEED_EMAIL;
  const displayName = process.env.ADMIN_SEED_DISPLAY_NAME;
  const password = process.env.ADMIN_SEED_PASSWORD;

  // Validate environment variables
  if (!username || !email || !displayName || !password) {
    throw new Error(
      "Missing administrator seed environment variables."
    );
  }

  if (password.length < 8) {
    throw new Error(
      "Administrator password must contain at least 12 characters."
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.$transaction(async (tx) => {
    // 1. Create the ADMIN role if it doesn't exist
    const role = await tx.role.upsert({
      where: {
        code: "ADMIN",
      },
      update: {},
      create: {
        code: "ADMIN",
        name: "Administrator",
        description: "System administrator with administrative access",
        isSystem: true,
        isActive: true,
      },
    });

    if (!role.isActive) {
      throw new Error("The ADMIN role exists but is inactive.");
    }

    // 2. Check whether the administrator already exists
    let admin = await tx.user.findUnique({
      where: {
        username,
      },
    });

    // 3. Create administrator if not found
    if (!admin) {
      admin = await tx.user.create({
        data: {
          username,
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

    // 4. Assign ADMIN role if it hasn't already been assigned
    await tx.userRole.upsert({
      where: {
        userId_roleId: {
          userId: admin.id,
          roleId: role.id,
        },
      },
      update: {},
      create: {
        userId: admin.id,
        roleId: role.id,
      },
    });

    console.log("Administrator role assignment verified.");
    console.log(`Username: ${admin.username}`);
    console.log(`User ID: ${admin.id.toString()}`);
  });
};

const main = async () => {
  try {
    await prisma.$connect();

    console.log("Connected to MySQL.");

    await seedAdmin();

    console.log("Administrator seeding completed successfully.");
  } catch (error) {
    console.error("Administrator seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

main();