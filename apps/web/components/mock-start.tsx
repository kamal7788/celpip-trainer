"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function MockStart({ type, label, primary }: { type: "full" | "L" | "R" | "W" | "S"; label: string; primary?: boolean }) {
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setStarting(true);
    setError(null);
    try {
      const res = await fetch("/api/mock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      });
      const data = (await res.json()) as { id?: string; error?: { message?: string } };
      if (!res.ok || !data.id) throw new Error(data.error?.message ?? "Could not start mock");
      router.push(`/mock/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start mock");
      setStarting(false);
    }
  }

  return (
    <div className="stack" style={{ gap: 6 }}>
      <button className={`btn ${primary ? "btn-primary" : "btn-ghost"} btn-sm`} onClick={start} disabled={starting}>
        {starting ? "Starting…" : label}
      </button>
      {error ? <span className="tiny" style={{ color: "var(--danger)" }}>{error}</span> : null}
    </div>
  );
}
