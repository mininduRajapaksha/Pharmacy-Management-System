import "dotenv/config";
import bcrypt from "bcryptjs";

import prisma from "../src/config/database.js";

const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const displayName = process.env.ADMIN_DISPLAY_NAME?.trim() || "Pharmacy Admin";
  const username =
    process.env.ADMIN_USERNAME?.trim() || email?.split("@")[0];

  if (!email || !username || !password) {
    throw new Error(
      "Set ADMIN_EMAIL, ADMIN_USERNAME (optional), and ADMIN_PASSWORD before seeding the admin user"
    );
  }
  if (Buffer.byteLength(password, "utf8") < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("ADMIN_PASSWORD must be between 12 and 72 UTF-8 bytes");
  }

  const role = await prisma.role.upsert({
    where: { code: "ADMIN" },
    create: {
      code: "ADMIN",
      name: "Administrator",
      description: "Full pharmacy system administration",
      isSystem: true,
      isActive: true,
    },
    update: { isActive: true },
  });

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  const user = existingUser
    ? await prisma.user.update({
        where: { id: existingUser.id },
        data: { displayName, isActive: true },
      })
    : await prisma.user.create({
        data: {
          email,
          username,
          displayName,
          passwordHash: await bcrypt.hash(password, 12),
          isActive: true,
        },
      });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: user.id,
        roleId: role.id,
      },
    },
    create: {
      userId: user.id,
      roleId: role.id,
    },
    update: {},
  });

  console.log(`Administrator account ready for ${email}.`);
};

seedAdmin()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
