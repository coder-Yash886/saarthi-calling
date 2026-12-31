import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/**
 * Validates same-origin CSRF protections on mutating cookie-authenticated requests.
 * Rejects requests with Sec-Fetch-Site: cross-site or mismatched Origin/Referer headers.
 */
export function validateCsrf(req: NextRequest): NextResponse | null {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return null;
  }

  const secFetchSite = req.headers.get("sec-fetch-site");
  if (secFetchSite === "cross-site") {
    return NextResponse.json({ error: "Cross-site request rejected." }, { status: 403 });
  }

  const expectedOrigin = req.nextUrl.origin;
  const appUrlOrigin = (() => {
    const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
    if (!raw) return null;
    try {
      return new URL(raw).origin;
    } catch {
      return null;
    }
  })();

  const origin = req.headers.get("origin");
  if (origin) {
    if (origin !== expectedOrigin && origin !== appUrlOrigin) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    return null;
  }

  const referer = req.headers.get("referer");
  if (referer) {
    try {
      const refererOrigin = new URL(referer).origin;
      if (refererOrigin !== expectedOrigin && refererOrigin !== appUrlOrigin) {
        return NextResponse.json({ error: "Invalid request referer." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid request referer." }, { status: 403 });
    }
  }

  return null;
}
