"use client";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="page" style={{ maxWidth: 560 }}>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Something went wrong</h2>
        <p className="hint" style={{ marginBottom: 12 }}>
          This page couldn&apos;t load. If your access was just changed by an owner, or you recently changed your
          password on another device, sign out (bottom of the sidebar) and sign back in. Otherwise, try again.
        </p>
        <button type="button" className="btn btn-primary" onClick={() => retry()}>
          Try again
        </button>
      </div>
    </main>
  );
}
