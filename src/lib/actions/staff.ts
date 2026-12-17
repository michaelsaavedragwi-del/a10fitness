"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { requireOwner } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import {
  MIN_PASSWORD_LENGTH,
  STAFF_ROLES,
  checkStaffChange,
  validateNewStaff,
  type StaffRole,
} from "@/lib/staff-rules";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

/** Passwords are taken verbatim — leading/trailing spaces are legitimate characters. */
function rawPassword(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "");
}

function isStaffRole(value: string): value is StaffRole {
  return (STAFF_ROLES as readonly string[]).includes(value);
}

async function loadMembers() {
  return prisma.user.findMany({ select: { id: true, role: true } });
}

export async function addStaff(formData: FormData) {
  await requireOwner();

  const input = {
    name: str(formData, "name"),
    email: str(formData, "email").toLowerCase(),
    password: rawPassword(formData, "password"),
    role: str(formData, "role"),
  };
  const invalid = validateNewStaff(input);
  if (invalid) redirect(`/staff?error=${invalid}`);

  try {
    await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: await bcrypt.hash(input.password, 12),
        role: input.role,
        mustChangePassword: true, // the temporary password only works to sign in once and pick a real one
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      redirect("/staff?error=duplicate");
    }
    throw err;
  }

  revalidatePath("/staff");
  redirect("/staff?notice=added");
}

export async function setStaffRole(userId: string, formData: FormData) {
  const actor = await requireOwner();

  const role = str(formData, "role");
  if (!isStaffRole(role)) redirect("/staff?error=role");

  const problem = checkStaffChange(await loadMembers(), actor.id, userId, role);
  if (problem) redirect(`/staff?error=${problem}`);

  await prisma.user.update({ where: { id: userId }, data: { role } });

  revalidatePath("/staff");
  redirect("/staff?notice=role");
}

/**
 * Sets a new temporary password and forces a change at next sign-in. Bumping
 * tokenVersion signs the person out everywhere immediately — the point of a
 * reset is usually that the old password (or a session using it) can't be trusted.
 */
export async function resetStaffPassword(userId: string, formData: FormData) {
  const actor = await requireOwner();

  const password = rawPassword(formData, "password");
  if (password.length < MIN_PASSWORD_LENGTH) redirect("/staff?error=password-length");

  const members = await loadMembers();
  const target = members.find((m) => m.id === userId);
  const problem = checkStaffChange(members, actor.id, userId, isStaffRole(target?.role ?? "") ? (target!.role as StaffRole) : "coach");
  if (problem) redirect(`/staff?error=${problem}`);

  await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash: await bcrypt.hash(password, 12),
      mustChangePassword: true,
      tokenVersion: { increment: 1 },
    },
  });

  revalidatePath("/staff");
  redirect("/staff?notice=reset");
}

export async function removeStaff(userId: string) {
  const actor = await requireOwner();

  const problem = checkStaffChange(await loadMembers(), actor.id, userId, "removed");
  if (problem) redirect(`/staff?error=${problem}`);

  await prisma.user.delete({ where: { id: userId } });

  revalidatePath("/staff");
  redirect("/staff?notice=removed");
}
