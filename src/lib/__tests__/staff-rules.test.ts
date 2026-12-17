import { describe, expect, it } from "vitest";
import { checkStaffChange, validateNewStaff } from "../staff-rules";

const TEAM = [
  { id: "o1", role: "owner" },
  { id: "o2", role: "owner" },
  { id: "c1", role: "coach" },
];

describe("checkStaffChange", () => {
  it("lets an owner remove or demote another staff member", () => {
    expect(checkStaffChange(TEAM, "o1", "c1", "removed")).toBeNull();
    expect(checkStaffChange(TEAM, "o1", "o2", "coach")).toBeNull();
    expect(checkStaffChange(TEAM, "o1", "c1", "owner")).toBeNull(); // promote
  });

  it("never lets anyone change their own account", () => {
    expect(checkStaffChange(TEAM, "o1", "o1", "removed")).toBe("self");
    expect(checkStaffChange(TEAM, "o1", "o1", "coach")).toBe("self");
    expect(checkStaffChange(TEAM, "o1", "o1", "owner")).toBe("self"); // even a no-op/reset
  });

  it("reports a missing target instead of acting on it", () => {
    expect(checkStaffChange(TEAM, "o1", "ghost", "removed")).toBe("not-found");
  });

  it("always keeps at least one owner", () => {
    const soleOwner = [
      { id: "o1", role: "owner" },
      { id: "c1", role: "coach" },
    ];
    // Another owner would be needed to do this, so reach it with a stale actor id:
    expect(checkStaffChange(soleOwner, "someone-else", "o1", "removed")).toBe("last-owner");
    expect(checkStaffChange(soleOwner, "someone-else", "o1", "coach")).toBe("last-owner");
    // Resetting the sole owner's password leaves their role alone, so it's fine.
    expect(checkStaffChange(soleOwner, "someone-else", "o1", "owner")).toBeNull();
  });

  it("allows removing an owner when another owner remains", () => {
    expect(checkStaffChange(TEAM, "o1", "o2", "removed")).toBeNull();
  });
});

describe("validateNewStaff", () => {
  const ok = { name: "Pat Coach", email: "pat@example.com", password: "temp-pass-1", role: "coach" };

  it("accepts a complete, valid entry", () => {
    expect(validateNewStaff(ok)).toBeNull();
  });

  it("requires name, email and password", () => {
    expect(validateNewStaff({ ...ok, name: "  " })).toBe("required");
    expect(validateNewStaff({ ...ok, email: "" })).toBe("required");
    expect(validateNewStaff({ ...ok, password: "" })).toBe("required");
  });

  it("rejects malformed emails", () => {
    expect(validateNewStaff({ ...ok, email: "pat@" })).toBe("email");
    expect(validateNewStaff({ ...ok, email: "pat example@x.com" })).toBe("email");
  });

  it("rejects short passwords", () => {
    expect(validateNewStaff({ ...ok, password: "1234567" })).toBe("password-length");
    expect(validateNewStaff({ ...ok, password: "12345678" })).toBeNull();
  });

  it("only allows the two real roles", () => {
    expect(validateNewStaff({ ...ok, role: "admin" })).toBe("role");
    expect(validateNewStaff({ ...ok, role: "owner" })).toBeNull();
  });
});
