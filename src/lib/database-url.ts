const DATABASE_URL_KEYS = [
  "DATABASE_URL",
  "POSTGRES_PRISMA_URL",
  "POSTGRES_URL",
  "DATABASE_URL_UNPOOLED",
  "POSTGRES_URL_NON_POOLING",
  "NEON_DATABASE_URL",
  "DB_URL",
];

const DIRECT_URL_KEYS = [
  "DIRECT_URL",
  "DIRECT_DATABASE_URL",
  "DATABASE_URL_UNPOOLED",
  "POSTGRES_URL_NON_POOLING",
  ...DATABASE_URL_KEYS,
];

function stripWrapping(raw: string): string {
  return raw
    .replace(/^\uFEFF/, "")
    .replace(/[\u200B-\u200D\u2060]/g, "")
    .trim();
}

function stripSurroundingQuotes(value: string): string {
  const trimmed = value.trim();
  const pairs: Array<[string, string]> = [
    ['"', '"'],
    ["'", "'"],
    ["`", "`"],
  ];
  for (const [open, close] of pairs) {
    if (trimmed.startsWith(open) && trimmed.endsWith(close) && trimmed.length > 1) {
      return trimmed.slice(1, -1).trim();
    }
  }
  return trimmed;
}

function encodeUserInfoPart(part: string): string {
  let out = "";
  for (let i = 0; i < part.length; i++) {
    const ch = part[i];
    if (ch === "%" && /^[0-9A-Fa-f]{2}$/.test(part.slice(i + 1, i + 3))) {
      out += ch + part.slice(i + 1, i + 3);
      i += 2;
      continue;
    }
    if (/[A-Za-z0-9\-._~!$&'()*+,;=]/.test(ch)) {
      out += ch;
    } else {
      out += encodeURIComponent(ch);
    }
  }
  return out;
}

function encodeUserInfo(userInfo: string): string {
  const colonIndex = userInfo.indexOf(":");
  if (colonIndex === -1) {
    return encodeUserInfoPart(userInfo);
  }
  const username = userInfo.slice(0, colonIndex);
  const password = userInfo.slice(colonIndex + 1);
  return `${encodeUserInfoPart(username)}:${encodeUserInfoPart(password)}`;
}

function normalizeHostPort(rawHostPort: string): string | null {
  const hostPort = rawHostPort.trim().replace(/[\s<>"`\\]+/g, "");
  if (!hostPort) return null;

  if (hostPort.startsWith("[")) {
    const match = hostPort.match(/^(\[[0-9A-Fa-f:]+\])(?::(\d+))?$/);
    if (!match) return null;
    return match[2] ? `${match[1]}:${match[2]}` : match[1];
  }

  const colonIndex = hostPort.lastIndexOf(":");
  const hostPart = colonIndex === -1 ? hostPort : hostPort.slice(0, colonIndex);
  const portPart = colonIndex === -1 ? "" : hostPort.slice(colonIndex + 1).trim();
  const hostname = hostPart.replace(/[^A-Za-z0-9.-]/g, "").replace(/^\.+|\.+$/g, "");

  if (!hostname) return null;
  const looksLikeLocalhost =
    hostname === "localhost" || hostname === "127.0.0.1" || /^[A-Za-z0-9-]+$/.test(hostname) && hostname.length <= 63 && !rawHostPort.includes("<");
  if (!hostname.includes(".") && !looksLikeLocalhost) return null;
  if (hostname.includes("..")) return null;

  if (portPart) {
    if (!/^\d{1,5}$/.test(portPart)) return null;
    if (Number(portPart) < 1 || Number(portPart) > 65535) return null;
    return `${hostname}:${portPart}`;
  }
  return hostname;
}

/**
 * Sanitizes malformed Postgres connection strings coming from dashboard env vars.
 * Common issues handled: surrounding quotes/backticks, accidental `DATABASE_URL=`
 * prefix, stray whitespace/angle brackets in the hostname, spaces around `:port`,
 * and unescaped special characters in the password.
 */
export function sanitizePostgresUrl(raw: string | undefined): string | null {
  if (!raw) return null;

  let value = stripSurroundingQuotes(stripWrapping(raw));
  value = value.replace(/^export\s+/i, "");
  value = value.replace(/^[A-Za-z_][A-Za-z0-9_]*=/, "").trim();
  value = stripSurroundingQuotes(value);
  const extraEnvLine = value.search(/\r?\n[A-Za-z_][A-Za-z0-9_]*=/);
  if (extraEnvLine !== -1) {
    value = value.slice(0, extraEnvLine).trim();
  }
  value = value.replace(/;\s*$/, "").trim();

  const schemeMatch = value.match(/^(postgres(?:ql)?):\/\//i);
  if (!schemeMatch) return null;
  const scheme = `${schemeMatch[1].toLowerCase()}://`;
  const rest = value.slice(schemeMatch[0].length).trim();
  if (!rest) return null;

  const atIndex = rest.lastIndexOf("@");
  let userInfo = "";
  let hostAndSuffix = rest;
  if (atIndex !== -1) {
    userInfo = rest.slice(0, atIndex);
    hostAndSuffix = rest.slice(atIndex + 1);
  }

  const suffixMatch = hostAndSuffix.match(/^([^/?#]*)(.*)$/);
  if (!suffixMatch) return null;
  const hostPort = normalizeHostPort(suffixMatch[1]);
  if (!hostPort) return null;
  let suffix = suffixMatch[2] || "";
  if (suffix && !suffix.startsWith("/") && !suffix.startsWith("?")) {
    suffix = `/${suffix}`;
  }

  const normalizedUserInfo = userInfo ? `${encodeUserInfo(userInfo)}@` : "";
  const candidate = `${scheme}${normalizedUserInfo}${hostPort}${suffix}`;

  try {
    const parsed = new URL(candidate);
    if (!parsed.hostname) return null;
    if (!/^\[?[A-Za-z0-9.-]+\]?$/.test(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export interface ResolvedDatabaseConfig {
  url: string | null;
  directUrl: string | null;
  urlSource: string | null;
  directUrlSource: string | null;
  issues: string[];
}

function findValidUrl(
  env: Record<string, string | undefined>,
  keys: string[],
  issues: string[],
): { value: string; source: string } | null {
  for (const key of keys) {
    const raw = env[key];
    if (!raw || !raw.trim()) continue;
    const sanitized = sanitizePostgresUrl(raw);
    if (sanitized) {
      return { value: sanitized, source: key };
    }
    const issue = `${key} is set but is not a valid PostgreSQL connection URL`;
    if (!issues.includes(issue)) issues.push(issue);
  }
  return null;
}

function withDefaultSchema(url: string, schema: string): string {
  try {
    const parsed = new URL(url);
    if (!parsed.searchParams.has("schema")) {
      parsed.searchParams.set("schema", schema);
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

export function resolveDatabaseConfig(
  env: Record<string, string | undefined> = process.env,
  defaultSchema = env.DATABASE_SCHEMA?.trim() || "saarthi_calling",
): ResolvedDatabaseConfig {
  const issues: string[] = [];
  const primary = findValidUrl(env, DATABASE_URL_KEYS, issues);
  const direct = findValidUrl(env, DIRECT_URL_KEYS, issues);
  const primaryUrl = primary ? withDefaultSchema(primary.value, defaultSchema) : null;
  const directUrl = direct
    ? withDefaultSchema(direct.value, defaultSchema)
    : primaryUrl;

  return {
    url: primaryUrl,
    directUrl,
    urlSource: primary?.source ?? null,
    directUrlSource: direct?.source ?? primary?.source ?? null,
    issues: primary ? [] : issues,
  };
}
