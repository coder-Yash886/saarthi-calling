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
  for (let i = 0; i < part.length; ) {
    const ch = part[i];
    if (ch === "%" && /^[0-9A-Fa-f]{2}$/.test(part.slice(i + 1, i + 3))) {
      out += ch + part.slice(i + 1, i + 3);
      i += 3;
      continue;
    }
    if (ch === "%") {
      out += "%25";
      i += 1;
      continue;
    }
    if (/[A-Za-z0-9\-._~!$&'()*+,;=]/.test(ch)) {
      out += ch;
      i += 1;
      continue;
    }
    const code = part.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < part.length) {
      const next = part.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        out += encodeURIComponent(part.slice(i, i + 2));
        i += 2;
        continue;
      }
    }
    if (code >= 0xd800 && code <= 0xdfff) {
      out += "%EF%BF%BD";
      i += 1;
      continue;
    }
    out += encodeURIComponent(ch);
    i += 1;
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

function cleanPortPart(rawPort: string): string {
  return rawPort.trim().replace(/^[^0-9]+|[^0-9]+$/g, "");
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
  const portPart = cleanPortPart(
    colonIndex === -1 ? "" : hostPort.slice(colonIndex + 1),
  );
  const hostname = hostPart
    .replace(/[^A-Za-z0-9.-]/g, "")
    .replace(/^\.+|\.+$/g, "")
    .replace(/\.{2,}/g, ".");

  if (!hostname) return null;
  const looksLikeLocalhost =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    (/^[A-Za-z0-9-]+$/.test(hostname) &&
      hostname.length <= 63 &&
      !rawHostPort.includes("<"));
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
  value = value.replace(/^[A-Za-z_][A-Za-z0-9_]*\s*=\s*/, "").trim();
  value = stripSurroundingQuotes(value);
  const extraEnvLine = value.search(/\r?\n[A-Za-z_][A-Za-z0-9_]*\s*=/);
  if (extraEnvLine !== -1) {
    value = value.slice(0, extraEnvLine).trim();
  }

  // Tolerate wrappers such as `psql 'postgresql://...'` or stray labels
  // before the URL, then trim wrapper characters left at the end.
  const schemeMatch = value.match(/(postgres(?:ql)?):\/\//i);
  if (!schemeMatch || schemeMatch.index === undefined) return null;
  const scheme = `${schemeMatch[1].toLowerCase()}://`;
  value = value
    .slice(schemeMatch.index + schemeMatch[0].length)
    .replace(/[\s'"`;)\]]+$/g, "");
  const rest = value.trim();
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

interface PreparedRawUrl {
  value: string;
  scheme: string | null;
  rest: string;
}

function prepareRawUrl(raw: string | undefined): PreparedRawUrl {
  if (!raw) return { value: "", scheme: null, rest: "" };
  let value = stripSurroundingQuotes(stripWrapping(raw));
  value = value.replace(/^export\s+/i, "");
  value = value.replace(/^[A-Za-z_][A-Za-z0-9_]*\s*=\s*/, "").trim();
  value = stripSurroundingQuotes(value);
  const extraEnvLine = value.search(/\r?\n[A-Za-z_][A-Za-z0-9_]*\s*=/);
  if (extraEnvLine !== -1) {
    value = value.slice(0, extraEnvLine).trim();
  }
  const schemeMatch = value.match(/(postgres(?:ql)?):\/\//i);
  if (!schemeMatch || schemeMatch.index === undefined) {
    return { value, scheme: null, rest: "" };
  }
  const scheme = `${schemeMatch[1].toLowerCase()}://`;
  const rest = value
    .slice(schemeMatch.index + schemeMatch[0].length)
    .replace(/[\s'"`;)\]]+$/g, "")
    .trim();
  return { value, scheme, rest };
}

function extractRawHostPort(rest: string): {
  atSignCount: number;
  hostPort: string;
} {
  const atSignCount = (rest.match(/@/g) ?? []).length;
  const atIndex = rest.lastIndexOf("@");
  const hostAndSuffix = atIndex === -1 ? rest : rest.slice(atIndex + 1);
  const hostPort = (hostAndSuffix.match(/^([^/?#]*)/)?.[1] ?? "").trim();
  return { atSignCount, hostPort };
}

export function describePostgresUrlProblem(raw: string | undefined): string {
  if (!raw || !raw.trim()) return "value is empty";
  const prepared = prepareRawUrl(raw);
  if (!prepared.scheme) return "must start with postgresql:// or postgres://";
  if (!prepared.rest) return "value is just the scheme with no connection details";
  const { hostPort } = extractRawHostPort(prepared.rest);
  if (!hostPort) return "hostname is empty";
  if (/[<>]/.test(hostPort)) {
    return "hostname contains placeholder angle brackets like <host>";
  }
  const normalized = normalizeHostPort(hostPort);
  if (!normalized) {
    const colonIndex = hostPort.lastIndexOf(":");
    const portPart = cleanPortPart(
      colonIndex === -1 ? "" : hostPort.slice(colonIndex + 1),
    );
    const rawPortPart =
      colonIndex === -1 ? "" : hostPort.slice(colonIndex + 1).trim();
    if (rawPortPart && !portPart) return "port is missing or not numeric";
    if (portPart && !/^\d{1,5}$/.test(portPart)) return "port is not numeric";
    if (portPart && (Number(portPart) < 1 || Number(portPart) > 65535)) {
      return "port is outside the valid 1-65535 range";
    }
    const strippedHost = hostPort
      .replace(/[^A-Za-z0-9.-]/g, "")
      .replace(/^\.+|\.+$/g, "");
    if (!strippedHost) {
      return "hostname contains no valid host characters (only spaces/symbols)";
    }
    return "hostname is missing a valid domain (check for a placeholder)";
  }
  return "could not be parsed into a valid PostgreSQL URL";
}

export interface PostgresUrlDiagnostics {
  rawLength: number;
  schemeFound: string | null;
  atSignCount: number;
  lineCount: number;
  hasWhitespace: boolean;
  hasPlaceholderBrackets: boolean;
  hostPortShape: string | null;
  hostInvalidCodePoints: string[];
  problem: string;
}

function shapeHostPort(hostPort: string): string {
  return hostPort
    .slice(0, 120)
    .replace(/[A-Za-z]/g, "a")
    .replace(/[0-9]/g, "0");
}

/**
 * Returns non-secret diagnostics describing why an env connection URL was
 * rejected. Never includes usernames, passwords or the raw URL.
 */
export function diagnosePostgresUrl(
  raw: string | undefined,
): PostgresUrlDiagnostics {
  const prepared = prepareRawUrl(raw);
  const { atSignCount, hostPort } = extractRawHostPort(prepared.rest);
  const invalid = new Set<string>();
  for (const ch of hostPort) {
    if (!/[A-Za-z0-9.:-]/.test(ch)) {
      invalid.add(`U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`);
    }
  }
  return {
    rawLength: raw?.length ?? 0,
    schemeFound: prepared.scheme,
    atSignCount,
    lineCount: raw ? raw.split(/\r?\n/).length : 0,
    hasWhitespace: Boolean(raw && /\s/.test(raw)),
    hasPlaceholderBrackets: /[<>]/.test(raw ?? ""),
    hostPortShape: atSignCount > 0 && hostPort ? shapeHostPort(hostPort) : null,
    hostInvalidCodePoints: [...invalid].sort(),
    problem: describePostgresUrlProblem(raw),
  };
}

export function diagnoseDatabaseEnv(
  env: Record<string, string | undefined> = process.env,
): Record<string, PostgresUrlDiagnostics> {
  const keys = [...new Set([...DATABASE_URL_KEYS, ...DIRECT_URL_KEYS])];
  const diagnostics: Record<string, PostgresUrlDiagnostics> = {};
  for (const key of keys) {
    const raw = env[key];
    if (!raw || !raw.trim()) continue;
    diagnostics[key] = diagnosePostgresUrl(raw);
  }
  return diagnostics;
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
    const issue = `${key} is set but is not a valid PostgreSQL connection URL (${describePostgresUrlProblem(raw)})`;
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
  const directUrl = direct ? withDefaultSchema(direct.value, defaultSchema) : null;
  const usableUrl = primaryUrl ?? directUrl;
  const usableDirect = directUrl ?? primaryUrl;

  return {
    url: usableUrl,
    directUrl: usableDirect,
    urlSource: usableUrl ? (primary ? primary.source : (direct?.source ?? null)) : null,
    directUrlSource: usableDirect ? (direct ? direct.source : (primary?.source ?? null)) : null,
    issues: usableUrl ? [] : issues,
  };
}
