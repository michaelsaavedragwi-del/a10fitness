import { requireUser } from "@/lib/auth-helpers";
import { changeOwnPassword } from "@/lib/actions/account";
import { MIN_PASSWORD_LENGTH } from "@/lib/staff-rules";

const ERRORS: Record<string, string> = {
  length: `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
  mismatch: "The new passwords don't match.",
  current: "Your current password isn't right.",
  same: "Pick a password different from your current one.",
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const user = await requireUser();
  const { error, notice } = await searchParams;

  return (
    <main className="page" style={{ maxWidth: 560 }}>
      <div className="page-header">
        <h1>Account</h1>
      </div>

      <p className="hint" style={{ marginBottom: 12 }}>
        Signed in as <strong>{user.name}</strong> ({user.email}) · {user.role}
      </p>

      {error && ERRORS[error] && <div className="auth-error">{ERRORS[error]}</div>}
      {notice === "changed" && (
        <div className="tag green" style={{ marginBottom: 12, display: "inline-block" }}>
          Password changed. Any other devices you were signed in on have been signed out.
        </div>
      )}

      <form className="card" action={changeOwnPassword}>
        <h3 style={{ marginTop: 0 }}>Change password</h3>
        <label>
          Current password
          <input type="password" name="currentPassword" required autoComplete="current-password" />
        </label>
        <label>
          New password
          <input type="password" name="newPassword" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" />
        </label>
        <label>
          Confirm new password
          <input type="password" name="confirmPassword" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" />
        </label>
        <button type="submit" className="btn btn-primary">
          Change password
        </button>
      </form>
    </main>
  );
}
