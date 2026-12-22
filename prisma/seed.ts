import { PrismaClient, AuthProvider } from "@prisma/client";
import bcrypt from "bcryptjs";
import { LEADS, FOLLOW_UPS, TEAM } from "../src/data/seed";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@karyasaarthi.com").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME || "Super Admin";
  const emailDomain = (process.env.SEED_EMAIL_DOMAIN || "karyasaarthi.com").toLowerCase();
  if (!adminPassword) {
    throw new Error("ADMIN_PASSWORD is required to seed the admin account.");
  }
  const demoPassword = process.env.DEMO_USER_PASSWORD || adminPassword;
  const adminHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      role: "Admin",
      passwordHash: adminHash,
      emailVerified: true,
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash: adminHash,
      role: "Admin",
      city: "Bengaluru",
      phone: "+91 98765 43210",
      avatar: "SA",
      authProvider: AuthProvider.LOCAL,
      emailVerified: true,
    },
  });

  const demoPasswordHash = await bcrypt.hash(demoPassword, 10);
  const userByName = new Map<string, string>();

  for (const member of TEAM) {
    const email = `${member.name.toLowerCase().replace(/\s+/g, ".")}@${emailDomain}`;
    const user = await prisma.user.upsert({
      where: { email },
      update: {
        name: member.name,
        role: member.role,
        passwordHash: demoPasswordHash,
        calls: member.calls,
        connects: member.connects,
        conversion: member.conversion,
        avatar: member.avatar,
      },
      create: {
        name: member.name,
        email,
        passwordHash: demoPasswordHash,
        role: member.role,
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
    const record = await prisma.lead.upsert({
      where: { code: lead.id },
      update: {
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
      create: {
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
    await prisma.followUp.upsert({
      where: { code: fu.id },
      update: {
        leadId: dbLeadId,
        leadName: fu.leadName,
        phone: fu.phone,
        type: fu.type,
        dueAt: fu.dueAt,
        status: fu.status,
        template: fu.template ?? null,
      },
      create: {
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

  console.log("Seeded Saarthi Calling database successfully.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
