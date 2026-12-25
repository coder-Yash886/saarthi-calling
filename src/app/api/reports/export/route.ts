import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { isManagerOrAdmin } from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";

/**
 * Escapes CSV formula-injection characters (=, +, -, @, \t, \r) and wraps in quotes.
 */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isManagerOrAdmin(user)) {
      return NextResponse.json(
        { error: "Only managers or administrators can export reports." },
        { status: 403 },
      );
    }

    const leads = await prisma.lead.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 5000,
    });

    const header = [
      "Code",
      "Name",
      "Phone",
      "Email",
      "City",
      "Status",
      "Source",
      "Value",
      "AssignedTo",
      "Disposition",
      "LastContact",
      "Notes",
    ].join(",");

    const rows = leads.map((lead) =>
      [
        lead.code,
        lead.name,
        lead.phone,
        lead.email ?? "",
        lead.city,
        lead.status,
        lead.source,
        lead.value,
        lead.assignedTo,
        lead.disposition ?? "",
        lead.lastContact,
        lead.notes,
      ]
        .map(escapeCsvCell)
        .join(","),
    );

    const csv = [header, ...rows].join("\n");

    await writeAuditLog({
      actorId: user.id,
      action: "EXPORT",
      entity: "Lead",
      entityId: "csv-export",
      after: { rowCount: leads.length },
    });

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="saarthi-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (err) {
    console.error("GET /api/reports/export error:", err);
    return NextResponse.json({ error: "Failed to export report." }, { status: 500 });
  }
}
