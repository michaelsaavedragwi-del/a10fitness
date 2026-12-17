import { auth } from "@/auth";
import { prisma } from "@/lib/db";

export class UnauthorizedError extends Error {}
export class ForbiddenError extends Error {}

/**
 * Every server action / write route must call this, not just hide the UI control.
 *
 * The session is a signed JWT, so on its own it can't notice that someone was
 * removed, demoted, or had their password reset by an owner. Checking the
 * database here makes those changes take effect on the very next request
 * instead of whenever the token happens to expire.
 */
export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) throw new UnauthorizedError("Sign in required");

  const current = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true, tokenVersion: true },
  });
  if (!current || current.tokenVersion !== session.user.tokenVersion) {
    throw new UnauthorizedError("Session is no longer valid");
  }

  return { ...session.user, role: current.role };
}

/** Owner-only writes. Coaches are view-only everywhere, enforced here regardless of what the UI shows. */
export async function requireOwner() {
  const user = await requireUser();
  if (user.role !== "owner") throw new ForbiddenError("Owner role required");
  return user;
}
