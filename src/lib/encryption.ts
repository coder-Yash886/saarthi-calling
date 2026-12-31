import crypto from "crypto";

const PREFIX = "enc:v1:";

function getEncryptionKey(): Buffer | null {
  const raw = process.env.PHONE_ENCRYPTION_KEY?.trim();
  if (!raw) return null;

  // Support 32-byte base64 or 64-char hex
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  const buf = Buffer.from(raw, "base64");
  if (buf.length === 32) return buf;
  // Derive 32-byte key deterministically if a passphrase was provided
  return crypto.createHash("sha256").update(raw).digest();
}

export function isPhoneEncryptionConfigured(): boolean {
  return getEncryptionKey() !== null;
}

export function encryptPhone(plaintext: string): string {
  if (!plaintext) return plaintext;
  if (plaintext.startsWith(PREFIX)) return plaintext;
  const key = getEncryptionKey();
  if (!key) return plaintext;

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptPhone(value: string): string {
  if (!value || !value.startsWith(PREFIX)) return value;
  const key = getEncryptionKey();
  if (!key) return value;

  const parts = value.slice(PREFIX.length).split(":");
  if (parts.length !== 3) return value;

  const [ivB64, tagB64, dataB64] = parts;
  const iv = Buffer.from(ivB64, "base64");
  const tag = Buffer.from(tagB64, "base64");
  const data = Buffer.from(dataB64, "base64");

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

/**
 * Keyed HMAC-SHA256 hash for exact duplicate detection & lookup when phones are encrypted.
 */
export function hashPhoneForLookup(normalizedPhone: string): string {
  const secret =
    process.env.PHONE_ENCRYPTION_KEY?.trim() ||
    process.env.JWT_ACCESS_SECRET?.trim() ||
    "saarthi-phone-lookup-fallback";
  return crypto.createHmac("sha256", secret).update(normalizedPhone).digest("hex");
}
