import { readFile } from "node:fs/promises";
import { authorized } from "@/lib/calling-auth";

export async function GET() {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.LOCAL_PROFILE_PHOTO !== "true" ||
    !(await authorized())
  ) {
    return new Response(null, { status: 404 });
  }
  const image = await readFile(".local-profile/avatar.jpg").catch(() => null);
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, no-store",
    },
  });
}
