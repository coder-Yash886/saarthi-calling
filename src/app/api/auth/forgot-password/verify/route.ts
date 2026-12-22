import { NextRequest, NextResponse } from "next/server";
import { verifyOtpForIdentifier } from "@/lib/otp";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = typeof body.identifier === "string" ? body.identifier.trim() : "";
    const otp = typeof body.otp === "string" ? body.otp.trim() : "";

    if (!identifier || !/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { error: "Enter the 6-digit verification code." },
        { status: 400 },
      );
    }

    const result = await verifyOtpForIdentifier(identifier, otp, "PASSWORD_RESET", false);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Forgot password verify error:", err);
    return NextResponse.json({ error: "Failed to verify code." }, { status: 500 });
  }
}
