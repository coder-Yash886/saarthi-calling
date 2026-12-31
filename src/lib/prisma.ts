import { PrismaClient } from "@prisma/client";
import { resolveDatabaseConfig } from "@/lib/database-url";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const databaseConfig = resolveDatabaseConfig();

if (databaseConfig.url) {
  process.env.DATABASE_URL = databaseConfig.url;
}
if (databaseConfig.directUrl) {
  process.env.DIRECT_URL = databaseConfig.directUrl;
}

if (!databaseConfig.url && databaseConfig.issues.length > 0) {
  console.error("Database configuration error:", databaseConfig.issues.join("; "));
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(databaseConfig.url ? { datasourceUrl: databaseConfig.url } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
