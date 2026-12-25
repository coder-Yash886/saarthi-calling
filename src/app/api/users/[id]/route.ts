import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromRequest, hashPassword } from "@/lib/auth";
import { isAdmin, normalizeRole } from "@/lib/rbac";
import { validateCsrf } from "@/lib/csrf";
import { normalizePhone, sanitizeText } from "@/lib/phone";
import { writeAuditLog } from "@/lib/audit";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const csrfError = validateCsrf(req);
  if (csrfError) return csrfError;

  try {
    const actor = await getCurrentUserFromRequest(req);
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isAdmin(actor)) {
      return NextResponse.json({ error: "Only administrators can manage users." }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const body = await req.json();
    const updates: Record<string, unknown> = {};
    let shouldBumpSession = false;

    if (typeof body.name === "string" && body.name.trim().length >= 2) {
      updates.name = sanitizeText(body.name, 100);
    }
    if (typeof body.city === "string") {
      updates.city = sanitizeText(body.city, 80) || null;
    }
    if (typeof body.phone === "string") {
      const raw = body.phone.trim();
      if (!raw) {
        updates.phone = null;
      } else {
        const normalized = normalizePhone(raw);
        if (!normalized) {
          return NextResponse.json({ error: "Invalid phone number." }, { status: 400 });
        }
        updates.phone = normalized;
      }
    }
    if (typeof body.role === "string") {
      const nextRole = normalizeRole(body.role) as Role;
      if (nextRole !== existing.role) {
        updates.role = nextRole;
        shouldBumpSession = true;
      }
    }
    if (typeof body.isActive === "boolean") {
      if (existing.id === actor.id && body.isActive === false) {
        return NextResponse.json(
          { error: "You cannot deactivate your own account." },
          { status: 400 },
        );
      }
      if (body.isActive !== existing.isActive) {
        updates.isActive = body.isActive;
        shouldBumpSession = true;
      }
    }
    if (typeof body.resetPassword === "string" && body.resetPassword.length > 0) {
      if (body.resetPassword.length < 8) {
        return NextResponse.json(
          { error: "New password must be at least 8 characters." },
          { status: 400 },
        );
      }
      updates.passwordHash = await hashPassword(body.resetPassword);
      shouldBumpSession = true;
    }

    if (shouldBumpSession) {
      updates.sessionVersion = { increment: 1 };
    }

    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: updates,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        phone: true,
        city: true,
        avatar: true,
        sessionVersion: true,
      },
    });

    await writeAuditLog({
      actorId: actor.id,
      action: "UPDATE",
      entity: "User",
      entityId: existing.id,
      before: { role: existing.role, isActive: existing.isActive },
      after: { role: updated.role, isActive: updated.isActive, passwordReset: Boolean(body.resetPassword) },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("PATCH /api/users/[id] error:", err);
    return NextResponse.json({ error: "Failed to update user." }, { status: 500 });
  }
}
