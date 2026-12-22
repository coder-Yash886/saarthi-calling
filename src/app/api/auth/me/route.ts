import { NextRequest, NextResponse } from "next/server";
import { computeInitials, getCurrentUser, getCurrentUserFromToken, getSessionTokenFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const token = getSessionTokenFromRequest(req);
  const user = await getCurrentUserFromToken(token);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ user });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = typeof body.name === "string" && body.name.trim().length >= 2 ? body.name.trim() : user.name;
    const phone = typeof body.phone === "string" ? body.phone.trim() : user.phone;
    const city = typeof body.city === "string" ? body.city.trim() : user.city;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name,
        phone,
        city,
        avatar: computeInitials(name),
        callAlerts: typeof body.callAlerts === "boolean" ? body.callAlerts : user.callAlerts,
        followupReminders:
          typeof body.followupReminders === "boolean" ? body.followupReminders : user.followupReminders,
        dailySummary: typeof body.dailySummary === "boolean" ? body.dailySummary : user.dailySummary,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        city: true,
        avatar: true,
        callAlerts: true,
        followupReminders: true,
        dailySummary: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Update profile error:", err);
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}
