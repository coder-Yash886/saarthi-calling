import { NextRequest, NextResponse } from "next/server";

/**
 * Public self-signup is disabled (N01). Accounts are provisioned by an Admin via /api/users.
 */
export async function POST(_req?: NextRequest) {
  return NextResponse.json(
    {
      error:
        "Public signup is disabled. Please ask your administrator to create an account for you.",
    },
    { status: 403 },
  );
}
