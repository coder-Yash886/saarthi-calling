export function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_ACCESS_SECRET?.trim();
  if (!secret) {
    throw new Error(
      "JWT_ACCESS_SECRET is not configured. Add it to your environment variables.",
    );
  }
  return new TextEncoder().encode(secret);
}
