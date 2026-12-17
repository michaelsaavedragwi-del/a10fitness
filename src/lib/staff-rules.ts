/**
 * Pure rules for managing staff logins. Kept free of database/auth imports so
 * the guard logic can be unit-tested directly.
 */

export const STAFF_ROLES = ["owner", "coach"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const MIN_PASSWORD_LENGTH = 8;

export interface StaffRef {
  id: string;
  role: string;
}

export type StaffChangeError = "not-found" | "self" | "last-owner";

/**
 * Whether `actorId` may change `targetId` to `newRole` (or reset/remove them —
 * pass the target's current role to leave it unchanged, or "removed").
 *
 * - No one edits their own account here (use Change Password), so an owner
 *   can't demote or delete themselves by accident.
 * - The business must always keep at least one owner.
 */
export function checkStaffChange(
  members: StaffRef[],
  actorId: string,
  targetId: string,
  newRole: StaffRole | "removed",
): StaffChangeError | null {
  if (!members.some((m) => m.id === targetId)) return "not-found";
  if (targetId === actorId) return "self";

  const ownersAfter = members.filter((m) => (m.id === targetId ? newRole === "owner" : m.role === "owner")).length;
  if (ownersAfter < 1) return "last-owner";

  return null;
}

export type NewStaffError = "required" | "email" | "password-length" | "role";

export function validateNewStaff(input: { name: string; email: string; password: string; role: string }): NewStaffError | null {
  if (!input.name.trim() || !input.email.trim() || !input.password) return "required";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) return "email";
  if (input.password.length < MIN_PASSWORD_LENGTH) return "password-length";
  if (!(STAFF_ROLES as readonly string[]).includes(input.role)) return "role";
  return null;
}
