"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

export function LoginForm() {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await signIn("credentials", { passcode, redirect: false });
    setLoading(false);
    if (!res || res.error) {
      setError("Incorrect passcode.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="stack" style={{ gap: 12 }}>
      <div>
        <label htmlFor="passcode" className="small" style={{ fontWeight: 600 }}>
          Passcode
        </label>
        <input
          id="passcode"
          type="password"
          autoComplete="current-password"
          className="input"
          style={{ marginTop: 6 }}
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          placeholder="Enter your private passcode"
          required
        />
      </div>
      {error ? (
        <div className="badge danger" role="alert" style={{ alignSelf: "flex-start" }}>
          {error}
        </div>
      ) : null}
      <button className="btn btn-primary" type="submit" disabled={loading || passcode.length === 0}>
        {loading ? "Signing in…" : "Enter trainer"}
      </button>
      <p className="tiny muted">
        Single-user instance. The passcode is set by the <code>DEV_PASSCODE</code> environment variable.
      </p>
    </form>
  );
}
