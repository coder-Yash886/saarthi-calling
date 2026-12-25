import crypto from "crypto";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function getSarvamConfig() {
  const apiKey = process.env.SARVAM_API_KEY?.trim() || "";
  const baseUrl = (
    process.env.SARVAM_BASE_URL?.trim() || "https://apps.sarvam.ai/api/app-authoring/v1"
  ).replace(/\/+$/, "");
  const webhookSecret = process.env.SARVAM_WEBHOOK_SECRET?.trim() || "";
  return {
    apiKey,
    baseUrl,
    webhookSecret,
    isConfigured: Boolean(apiKey),
  };
}

/**
 * TRAI default calling window: 10:00 to 21:00 IST.
 */
export function isWithinTraiCallingWindow(now = new Date()): boolean {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const hour = ist.getUTCHours();
  return hour >= 10 && hour < 21;
}

export function verifySarvamWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
): boolean {
  const { webhookSecret } = getSarvamConfig();
  if (!webhookSecret || !signatureHeader) return false;

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const provided = signatureHeader.replace(/^sha256=/i, "").trim();
  if (provided.length !== expected.length) return false;

  try {
    return crypto.timingSafeEqual(
      Buffer.from(provided, "utf8"),
      Buffer.from(expected, "utf8"),
    );
  } catch {
    return false;
  }
}

export function mapSarvamStatusToDisposition(status: string): {
  disposition: string;
  connected: boolean;
} {
  const s = status.trim().toLowerCase();
  if (s === "answered" || s === "completed") {
    return { disposition: "answered", connected: true };
  }
  if (s === "busy") return { disposition: "busy", connected: false };
  if (s === "no-answer" || s === "no_answer") {
    return { disposition: "no-answer", connected: false };
  }
  if (s === "voicemail") return { disposition: "voicemail", connected: false };
  return { disposition: "failed", connected: false };
}
