/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();
const BCRYPT_ROUNDS = 12;

async function main() {
  const username = (process.env.ADMIN_USERNAME || "admin").trim();
  const password = process.env.ADMIN_PASSWORD || "";

  if (!username || username.length > 64) {
    throw new Error("Invalid ADMIN_USERNAME.");
  }
  if (password.length < 12) {
    throw new Error(
      "ADMIN_PASSWORD environment variable is required and must be at least 12 characters long.",
    );
  }

  const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const admin = await prisma.admin.upsert({
    where: { username },
    update: { password: hash },
    create: { username, password: hash },
  });
  console.log("Admin seeded successfully:", admin.username);
}

main()
  .catch((err) => {
    console.error("Failed to seed admin:", err.message || err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
