export type UserRole = "ADMIN" | "MANAGER" | "TELECALLER";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive?: boolean;
  sessionVersion?: number;
}

/**
 * Normalizes legacy role strings ("Admin", "Manager", "Telecaller") and enum values
 * into canonical uppercase Role values.
 */
export function normalizeRole(role: string | null | undefined): UserRole {
  const upper = (role || "").trim().toUpperCase();
  if (upper === "ADMIN") return "ADMIN";
  if (upper === "MANAGER") return "MANAGER";
  return "TELECALLER";
}

export function isAdmin(user: Pick<AuthUser, "role"> | null | undefined): boolean {
  return Boolean(user && normalizeRole(user.role) === "ADMIN");
}

export function isManagerOrAdmin(user: Pick<AuthUser, "role"> | null | undefined): boolean {
  if (!user) return false;
  const role = normalizeRole(user.role);
  return role === "ADMIN" || role === "MANAGER";
}

export function hasRole(
  user: Pick<AuthUser, "role"> | null | undefined,
  allowed: UserRole[],
): boolean {
  if (!user) return false;
  return allowed.includes(normalizeRole(user.role));
}

export function canAccessLead(
  user: Pick<AuthUser, "id" | "role">,
  lead: { assignedUserId: string | null; deletedAt?: Date | null },
): boolean {
  if (lead.deletedAt) return false;
  if (isManagerOrAdmin(user)) return true;
  return lead.assignedUserId === user.id;
}

export function canAccessRecord(
  user: Pick<AuthUser, "id" | "role">,
  ownerId: string | null | undefined,
): boolean {
  if (isManagerOrAdmin(user)) return true;
  return Boolean(ownerId && ownerId === user.id);
}

export function leadScopeWhere(user: Pick<AuthUser, "id" | "role">) {
  return {
    deletedAt: null,
    ...(isManagerOrAdmin(user) ? {} : { assignedUserId: user.id }),
  };
}
