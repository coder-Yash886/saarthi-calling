import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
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

    return NextResponse.json({ members });
  } catch (err) {
    console.error("GET /api/team error:", err);
    return NextResponse.json({ error: "Failed to fetch team analytics." }, { status: 500 });
  }
}
