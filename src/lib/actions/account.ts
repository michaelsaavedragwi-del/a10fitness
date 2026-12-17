"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { updateSession } from "@/auth";
import { requireUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { MIN_PASSWORD_LENGTH } from "@/lib/staff-rules";

function raw(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "");
}

/**
 * Voluntary password change for whoever is signed in. Bumping tokenVersion
 * signs out every *other* session (a stolen session shouldn't survive a
 * password change); this session is handed the new version so it stays valid.
 */
export async function changeOwnPassword(formData: FormData) {
  const user = await requireUser();

  const current = raw(formData, "currentPassword");
  const next = raw(formData, "newPassword");
  const confirm = raw(formData, "confirmPassword");

  if (next.length < MIN_PASSWORD_LENGTH) redirect("/account?error=length");
  if (next !== confirm) redirect("/account?error=mismatch");

  const row = await prisma.user.findUnique({ where: { id: user.id }, select: { passwordHash: true } });
  if (!row || !(await bcrypt.compare(current, row.passwordHash))) redirect("/account?error=current");
  if (next === current) redirect("/account?error=same");

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await bcrypt.hash(next, 12),
      mustChangePassword: false,
      tokenVersion: { increment: 1 },
    },
    select: { tokenVersion: true },
  });
  await updateSession({ user: { mustChangePassword: false, tokenVersion: updated.tokenVersion } });

  redirect("/account?notice=changed");
}
