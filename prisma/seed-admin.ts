import { PrismaClient, AuthProvider, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@karyasaarthi.com").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME || "Super Admin";

  if (!adminPassword || adminPassword.length < 8) {
    throw new Error("ADMIN_PASSWORD (min 8 chars) is required to seed the admin account.");
  }

  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (existing) {
    console.log(`Admin user ${adminEmail} already exists; skipping without overwriting.`);
    return;
  }

  const adminHash = await bcrypt.hash(adminPassword, 10);
  await prisma.user.create({
    data: {
      name: adminName,
      email: adminEmail,
      passwordHash: adminHash,
      role: Role.ADMIN,
      isActive: true,
      city: "Bengaluru",
      phone: "+919876543210",
      avatar: "SA",
      authProvider: AuthProvider.LOCAL,
      emailVerified: true,
    },
  });

  console.log(`Created initial admin user ${adminEmail}.`);
}

main()
  .catch((err) => {
    console.error("Admin seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
