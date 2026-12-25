import { NextRequest, NextResponse } from "next/server";
import { AuthProvider, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { computeInitials, getCurrentUserFromRequest, hashPassword } from "@/lib/auth";
import { isAdmin, normalizeRole } from "@/lib/rbac";
import { validateCsrf } from "@/lib/csrf";
import { normalizePhone, sanitizeText } from "@/lib/phone";
import { writeAuditLog } from "@/lib/audit";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isAdmin(user)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        phone: true,
        city: true,
        avatar: true,
        authProvider: true,
        emailVerified: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ users });
  } catch (err) {
    console.error("GET /api/users error:", err);
    return NextResponse.json({ error: "Failed to fetch users." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const csrfError = validateCsrf(req);
  if (csrfError) return csrfError;

  try {
    const actor = await getCurrentUserFromRequest(req);
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isAdmin(actor)) {
      return NextResponse.json({ error: "Only administrators can create users." }, { status: 403 });
    }

    const body = await req.json();
    const name = sanitizeText(body.name, 100);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    const role = normalizeRole(typeof body.role === "string" ? body.role : "TELECALLER") as Role;
    const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
    const city = sanitizeText(body.city, 80) || null;

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Valid name and email are required." }, { status: 400 });
    }
    if (password && password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 },
      );
    }

    let phone: string | null = null;
    if (rawPhone) {
      phone = normalizePhone(rawPhone);
      if (!phone) {
        return NextResponse.json({ error: "Invalid phone number format." }, { status: 400 });
      }
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "A user with this email already exists." }, { status: 409 });
    }

    const passwordHash = password ? await hashPassword(password) : null;
    const created = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role,
        isActive: true,
        phone,
        city,
        avatar: computeInitials(name),
        authProvider: passwordHash ? AuthProvider.LOCAL : AuthProvider.GOOGLE,
        emailVerified: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        phone: true,
        city: true,
        avatar: true,
        createdAt: true,
      },
    });

    await writeAuditLog({
      actorId: actor.id,
      action: "CREATE",
      entity: "User",
      entityId: created.id,
      after: { email: created.email, role: created.role },
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/users error:", err);
    return NextResponse.json({ error: "Failed to create user." }, { status: 500 });
  }
}
