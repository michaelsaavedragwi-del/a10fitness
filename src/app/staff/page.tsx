import { requireOwner } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { addStaff, removeStaff, resetStaffPassword, setStaffRole } from "@/lib/actions/staff";
import { MIN_PASSWORD_LENGTH, STAFF_ROLES } from "@/lib/staff-rules";

const ERRORS: Record<string, string> = {
  required: "Name, email, and a temporary password are all required.",
  email: "That doesn't look like a valid email address.",
  "password-length": `Passwords must be at least ${MIN_PASSWORD_LENGTH} characters.`,
  role: "Pick either owner or coach.",
  duplicate: "Someone with that email already has a login.",
  self: "You can't change your own account here. Ask another owner, or use Account to change your password.",
  "last-owner": "There has to be at least one owner. Make someone else an owner first.",
  "not-found": "That person no longer exists — the list has been refreshed.",
};

const NOTICES: Record<string, string> = {
  added: "Login created. Give them the temporary password — they'll choose their own when they first sign in.",
  role: "Role updated.",
  reset: "Password reset. They've been signed out everywhere and will choose a new password at their next sign-in.",
  removed: "Login removed. They can no longer sign in.",
};

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const me = await requireOwner();
  const { error, notice } = await searchParams;

  const staff = await prisma.user.findMany({
    orderBy: [{ role: "desc" }, { name: "asc" }],
    select: { id: true, name: true, email: true, role: true, mustChangePassword: true, createdAt: true },
  });

  return (
    <main className="page">
      <div className="page-header">
        <h1>Staff Logins</h1>
      </div>

      <p className="hint" style={{ marginBottom: 12 }}>
        <strong>Owners</strong> can add, edit, archive and delete athletes and tests, run syncs, and manage these
        logins. <strong>Coaches</strong> can view everything but change nothing.
      </p>

      {error && ERRORS[error] && <div className="auth-error">{ERRORS[error]}</div>}
      {notice && NOTICES[notice] && (
        <div className="tag green" style={{ marginBottom: 12, display: "inline-block" }}>
          {NOTICES[notice]}
        </div>
      )}

      <section className="block">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Added</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {staff.map((s) => {
                const isMe = s.id === me.id;
                return (
                  <tr key={s.id}>
                    <td className="name-cell">
                      {s.name} {isMe && <span className="hint">(you)</span>}
                    </td>
                    <td>{s.email}</td>
                    <td>
                      <span className={s.role === "owner" ? "tag lime" : "tag"}>{s.role}</span>
                    </td>
                    <td>
                      {s.mustChangePassword ? (
                        <span className="tag orange">Hasn&apos;t set a password yet</span>
                      ) : (
                        <span className="hint">Active</span>
                      )}
                    </td>
                    <td>{formatDate(s.createdAt)}</td>
                    <td>
                      {isMe ? (
                        <span className="hint">—</span>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-start" }}>
                          <form action={setStaffRole.bind(null, s.id)} style={{ display: "flex", gap: 6 }}>
                            <select name="role" defaultValue={s.role} aria-label={`Role for ${s.name}`}>
                              {STAFF_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                            <button type="submit" className="btn btn-sm">
                              Save role
                            </button>
                          </form>

                          <details>
                            <summary className="hint" style={{ cursor: "pointer" }}>
                              Reset password…
                            </summary>
                            <form action={resetStaffPassword.bind(null, s.id)} style={{ display: "flex", gap: 6, marginTop: 6 }}>
                              <input
                                type="text"
                                name="password"
                                placeholder="New temporary password"
                                minLength={MIN_PASSWORD_LENGTH}
                                required
                                autoComplete="off"
                                aria-label={`New temporary password for ${s.name}`}
                              />
                              <button type="submit" className="btn btn-sm">
                                Reset
                              </button>
                            </form>
                          </details>

                          <details>
                            <summary className="hint" style={{ cursor: "pointer" }}>
                              Remove…
                            </summary>
                            <form action={removeStaff.bind(null, s.id)} style={{ marginTop: 6 }}>
                              <p className="hint" style={{ marginBottom: 6 }}>
                                {s.name} will immediately lose access. Their athletes&apos; data is not affected.
                              </p>
                              <button type="submit" className="btn btn-danger btn-sm">
                                Yes, remove {s.name}
                              </button>
                            </form>
                          </details>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="block">
        <h2>Add a login</h2>
        <form className="card" action={addStaff}>
          <div className="form-grid">
            <label>
              Full name
              <input type="text" name="name" required />
            </label>
            <label>
              Email
              <input type="email" name="email" required autoComplete="off" />
            </label>
            <label>
              Role
              <select name="role" defaultValue="coach">
                {STAFF_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Temporary password
              <input type="text" name="password" minLength={MIN_PASSWORD_LENGTH} required autoComplete="off" />
            </label>
          </div>
          <p className="hint">
            Share the temporary password with them directly. It only works once — they&apos;ll be asked to choose their
            own the first time they sign in.
          </p>
          <button type="submit" className="btn btn-primary">
            Add login
          </button>
        </form>
      </section>
    </main>
  );
}
