import crypto from "crypto";

const MAX_CODE_ATTEMPTS = 5;

export function isUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "P2002"
  );
}

export function generateLeadCode(): string {
  return `L-${1000 + crypto.randomInt(0, 9000)}`;
}

export function generateFollowUpCode(): string {
  return `FU-${200 + crypto.randomInt(0, 9000)}`;
}

export async function withUniqueCode<T>(
  generate: () => string,
  create: (code: string) => Promise<T>,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    try {
      return await create(generate());
    } catch (err) {
      if (!isUniqueConstraintError(err)) throw err;
      lastError = err;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("Unable to generate a unique record code. Please retry.");
}
