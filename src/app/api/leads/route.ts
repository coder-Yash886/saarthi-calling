import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const search = req.nextUrl.searchParams.get("search")?.trim() || "";
    const status = req.nextUrl.searchParams.get("status")?.trim() || "";

    const leads = await prisma.lead.findMany({
      where: {
        ...(status && status !== "all" ? { status } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { phone: { contains: search, mode: "insensitive" } },
                { city: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ leads });
  } catch (err) {
    console.error("GET /api/leads error:", err);
    return NextResponse.json({ error: "Failed to fetch leads." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const city = typeof body.city === "string" ? body.city.trim() : "India";
    const status = typeof body.status === "string" && body.status.trim() ? body.status.trim() : "new";
    const source = typeof body.source === "string" && body.source.trim() ? body.source.trim() : "Website";
    const value = Number.isFinite(Number(body.value)) ? Number(body.value) : 0;
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";

    if (!name || !phone) {
      return NextResponse.json({ error: "Name and phone are required." }, { status: 400 });
    }

    const count = await prisma.lead.count();
    const code = `L-${1001 + count + Math.floor(Math.random() * 100)}`;

    const lead = await prisma.lead.create({
      data: {
        code,
        name,
        phone,
        email: email || null,
        city,
        status,
        source,
        value,
        notes,
        assignedTo: user.name,
        assignedUserId: user.id,
      },
    });

    return NextResponse.json({ lead }, { status: 201 });
  } catch (err) {
    console.error("POST /api/leads error:", err);
    return NextResponse.json({ error: "Failed to create lead." }, { status: 500 });
  }
}
