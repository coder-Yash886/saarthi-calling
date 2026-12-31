/**
 * Normalizes Indian mobile numbers to +91XXXXXXXXXX and preserves valid E.164 foreign numbers.
 * Returns null if the input is not a valid phone number.
 */
export function normalizePhone(input: string | null | undefined): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Reject inputs with letters
  if (/[a-zA-Z]/.test(trimmed)) return null;

  const cleaned = trimmed.replace(/[\s\-().]/g, "");

  // Indian 10-digit mobile number starting with 6-9
  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }

  // Indian number with leading 0
  if (/^0[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned.slice(1)}`;
  }

  // Indian number with 91 prefix (with or without +)
  if (/^\+?91[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned.slice(-10)}`;
  }

  // Valid foreign E.164 number (+ followed by 8 to 15 digits, not starting with 0)
  if (/^\+[1-9]\d{7,14}$/.test(cleaned)) {
    return cleaned;
  }

  return null;
}

export function isValidPhone(input: string | null | undefined): boolean {
  return normalizePhone(input) !== null;
}

/**
 * Trims and strips ASCII control characters, enforcing a maximum length.
 */
export function sanitizeText(input: unknown, maxLen = 500): string {
  if (typeof input !== "string") return "";
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}
