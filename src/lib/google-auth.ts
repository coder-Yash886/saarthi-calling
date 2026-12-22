import { OAuth2Client } from "google-auth-library";

export interface GoogleProfile {
  googleId: string;
  email: string;
  name: string;
  emailVerified: boolean;
  picture?: string;
}

function resolveBaseUrl(requestOrigin?: string): string {
  const base = (requestOrigin || process.env.NEXT_PUBLIC_APP_URL || "").trim();
  return base.replace(/\/+$/, "");
}

function resolveRedirectUri(base: string): string {
  const derived = base ? `${base}/api/auth/google/callback` : "";
  const configured = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (!configured) return derived;
  if (!base) return configured;
  try {
    const configuredOrigin = new URL(configured).origin;
    const baseOrigin = new URL(base).origin;
    return configuredOrigin === baseOrigin ? configured : derived;
  } catch {
    return derived;
  }
}

export function getGoogleOAuthConfig(requestOrigin?: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || "";
  const base = resolveBaseUrl(requestOrigin);
  const redirectUri = resolveRedirectUri(base);

  return {
    clientId,
    clientSecret,
    redirectUri,
    isConfigured: Boolean(clientId && clientSecret && redirectUri),
  };
}

export function createGoogleOAuthClient(requestOrigin?: string): OAuth2Client {
  const { clientId, clientSecret, redirectUri } = getGoogleOAuthConfig(requestOrigin);
  if (!clientId || !clientSecret) {
    throw new Error("Google OAuth credentials are not configured in environment variables.");
  }
  if (!redirectUri) {
    throw new Error("Google OAuth redirect URI could not be resolved. Set NEXT_PUBLIC_APP_URL.");
  }
  return new OAuth2Client(clientId, clientSecret, redirectUri);
}

export function generateGoogleAuthUrl(state: string, requestOrigin?: string): string {
  const client = createGoogleOAuthClient(requestOrigin);
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "select_account",
    scope: ["openid", "email", "profile"],
    state,
  });
}

export async function verifyGoogleIdToken(idToken: string, requestOrigin?: string): Promise<GoogleProfile> {
  const { clientId } = getGoogleOAuthConfig(requestOrigin);
  if (!clientId) {
    throw new Error("GOOGLE_CLIENT_ID is not configured.");
  }
  const client = new OAuth2Client(clientId);
  const ticket = await client.verifyIdToken({
    idToken,
    audience: clientId,
  });
  const payload = ticket.getPayload();
  if (!payload || !payload.sub || !payload.email) {
    throw new Error("Invalid Google ID token payload.");
  }
  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    name: payload.name || payload.email.split("@")[0],
    emailVerified: Boolean(payload.email_verified),
    picture: payload.picture,
  };
}

export async function exchangeGoogleCodeForProfile(
  code: string,
  requestOrigin?: string,
): Promise<GoogleProfile> {
  const client = createGoogleOAuthClient(requestOrigin);
  const { tokens } = await client.getToken(code);
  if (!tokens.id_token) {
    throw new Error("Google did not return an ID token.");
  }
  return verifyGoogleIdToken(tokens.id_token, requestOrigin);
}
