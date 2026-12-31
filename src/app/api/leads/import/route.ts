import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { isManagerOrAdmin } from "@/lib/rbac";
import { validateCsrf } from "@/lib/csrf";
import { normalizePhone, sanitizeText } from "@/lib/phone";
import { isValidLeadStatus } from "@/lib/crm-enums";
import { generateLeadCode, withUniqueCode } from "@/lib/codes";
import { writeAuditLog } from "@/lib/audit";

interface ImportRow {
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  city?: unknown;
  source?: unknown;
  status?: unknown;
  value?: unknown;
  notes?: unknown;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCsvText(csv: string): ImportRow[] {
  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const rows: ImportRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = cols[idx] ?? "";
    });
    rows.push(row);
  }
  return rows;
}

export async function POST(req: NextRequest) {
  const csrfError = validateCsrf(req);
  if (csrfError) return csrfError;

  try {
    const user = await getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isManagerOrAdmin(user)) {
      return NextResponse.json(
        { error: "Only managers or administrators can import leads." },
        { status: 403 },
      );
    }

    const body = await req.json();
    const filename = sanitizeText(body.filename, 120) || "import.csv";
    const rows: ImportRow[] = Array.isArray(body.rows)
      ? body.rows
      : typeof body.csv === "string"
        ? parseCsvText(body.csv)
        : [];

    if (rows.length === 0) {
      return NextResponse.json({ error: "No rows provided to import." }, { status: 400 });
    }
    if (rows.length > 2000) {
      return NextResponse.json({ error: "Maximum 2000 rows per import batch." }, { status: 400 });
    }

    const seenPhones = new Set<string>();
    const normalizedCandidates: string[] = [];
    for (const row of rows) {
      const norm = normalizePhone(typeof row.phone === "string" ? row.phone : "");
      if (norm) normalizedCandidates.push(norm);
    }

    const existingLeads =
      normalizedCandidates.length > 0
        ? await prisma.lead.findMany({
            where: { phoneNormalized: { in: normalizedCandidates }, deletedAt: null },
            select: { phoneNormalized: true },
          })
        : [];
    const existingPhones = new Set(
      existingLeads.map((l) => l.phoneNormalized).filter((p): p is string => Boolean(p)),
    );

    let importedCount = 0;
    let duplicateCount = 0;
    const errors: { row: number; reason: string }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const name = sanitizeText(row.name, 100);
      const rawPhone = sanitizeText(row.phone, 24);
      const phoneNormalized = normalizePhone(rawPhone);

      if (name.length < 2 || !phoneNormalized) {
        errors.push({ row: i + 1, reason: "Missing valid name or phone number" });
        continue;
      }

      if (existingPhones.has(phoneNormalized) || seenPhones.has(phoneNormalized)) {
        duplicateCount++;
        continue;
      }
      seenPhones.add(phoneNormalized);

      const rawStatus = sanitizeText(row.status, 32) || "new";
      const status = isValidLeadStatus(rawStatus) ? rawStatus : "new";
      const email = sanitizeText(row.email, 160).toLowerCase() || null;
      const city = sanitizeText(row.city, 80) || "India";
      const source = sanitizeText(row.source, 60) || "Import";
      const value = Number.isFinite(Number(row.value)) ? Math.max(0, Number(row.value)) : 0;
      const notes = sanitizeText(row.notes, 2000);

      await withUniqueCode(generateLeadCode, (code) =>
        prisma.lead.create({
          data: {
            code,
            name,
            phone: phoneNormalized,
            phoneNormalized,
            email,
            city,
            source,
            status,
            value,
            notes,
            assignedTo: user.name,
            assignedUserId: user.id,
          },
        }),
      );
      importedCount++;
    }

    const batch = await prisma.importBatch.create({
      data: {
        uploadedById: user.id,
        filename,
        totalRows: rows.length,
        importedCount,
        duplicateCount,
        errorCount: errors.length,
        errors,
      },
    });

    await writeAuditLog({
      actorId: user.id,
      action: "IMPORT",
      entity: "ImportBatch",
      entityId: batch.id,
      after: {
        filename,
        totalRows: rows.length,
        importedCount,
        duplicateCount,
        errorCount: errors.length,
      },
    });

    return NextResponse.json(
      {
        batchId: batch.id,
        totalRows: rows.length,
        importedCount,
        duplicateCount,
        errorCount: errors.length,
        errors: errors.slice(0, 50),
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("POST /api/leads/import error:", err);
    return NextResponse.json({ error: "Failed to import leads." }, { status: 500 });
  }
}
