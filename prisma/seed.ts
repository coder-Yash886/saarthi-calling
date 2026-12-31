import { PrismaClient, AuthProvider, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { LEADS, FOLLOW_UPS, TEAM } from "../src/data/seed";

const prisma = new PrismaClient();

function mapSeedRole(role: string): Role {
  const upper = role.trim().toUpperCase();
  if (upper === "ADMIN") return Role.ADMIN;
  if (upper === "MANAGER") return Role.MANAGER;
  return Role.TELECALLER;
}

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "true") {
    throw new Error("Refusing to run demo seed in production. Use prisma:seed:admin instead.");
  }

  const emailDomain = (process.env.SEED_EMAIL_DOMAIN || "karyasaarthi.com").toLowerCase();
  const demoPassword = process.env.DEMO_USER_PASSWORD;
  if (!demoPassword || demoPassword.length < 8) {
    throw new Error("DEMO_USER_PASSWORD (min 8 chars) is required for demo seed.");
  }

  const demoPasswordHash = await bcrypt.hash(demoPassword, 10);
  const userByName = new Map<string, string>();

  for (const member of TEAM) {
    const email = `${member.name.toLowerCase().replace(/\s+/g, ".")}@${emailDomain}`;
    const existing = await prisma.user.findUnique({ where: { email } });
    const user = existing
      ? existing
      : await prisma.user.create({
          data: {
            name: member.name,
            email,
            passwordHash: demoPasswordHash,
            role: mapSeedRole(member.role),
            isActive: true,
            calls: member.calls,
            connects: member.connects,
            conversion: member.conversion,
            avatar: member.avatar,
            authProvider: AuthProvider.LOCAL,
            emailVerified: true,
          },
        });
    userByName.set(member.name, user.id);
  }

  const leadIdByCode = new Map<string, string>();
  for (const lead of LEADS) {
    const existing = await prisma.lead.findUnique({ where: { code: lead.id } });
    const record = existing
      ? existing
      : await prisma.lead.create({
          data: {
            code: lead.id,
            name: lead.name,
            phone: lead.phone,
            email: lead.email,
            status: lead.status,
            source: lead.source,
            value: lead.value,
            lastContact: lead.lastContact,
            nextFollowUp: lead.nextFollowUp,
            disposition: lead.disposition,
            assignedTo: lead.assignedTo,
            assignedUserId: userByName.get(lead.assignedTo) ?? null,
            notes: lead.notes,
            city: lead.city,
          },
        });
    leadIdByCode.set(lead.id, record.id);
  }

  for (const fu of FOLLOW_UPS) {
    const dbLeadId = leadIdByCode.get(fu.leadId);
    if (!dbLeadId) continue;
    const existing = await prisma.followUp.findUnique({ where: { code: fu.id } });
    if (!existing) {
      await prisma.followUp.create({
        data: {
          code: fu.id,
          leadId: dbLeadId,
          leadName: fu.leadName,
          phone: fu.phone,
          type: fu.type,
          dueAt: fu.dueAt,
          status: fu.status,
          template: fu.template ?? null,
        },
      });
    }
  }

  console.log("Seeded Saarthi Calling demo dataset successfully.");
}

main()
  .catch((err) => {
    console.error("Demo seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
