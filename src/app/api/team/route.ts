import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromToken, getSessionTokenFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const token = getSessionTokenFromRequest(req);
  try {
    const user = await getCurrentUserFromToken(token);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const members = await prisma.user.findMany({
      where: { role: { not: "Admin" } },
      select: {
        id: true,
        name: true,
        role: true,
        calls: true,
        connects: true,
        conversion: true,
        avatar: true,
      },
      orderBy: { calls: "desc" },
    });

    const membersWithConversion = members.map((member) => ({
      ...member,
      conversion:
        member.calls > 0
          ? Math.round((member.connects / member.calls) * 100)
          : member.conversion,
    }));

    return NextResponse.json({ members: membersWithConversion });
  } catch (err) {
    console.error("GET /api/team error:", err);
    return NextResponse.json({ error: "Failed to fetch team analytics." }, { status: 500 });
  }
}
