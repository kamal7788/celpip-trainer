"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, Card } from "@/components/ui";

export interface MockSectionView {
  id: string;
  seq: number;
  skill: string;
  label: string;
  startedAt: string | null;
  endedAt: string | null;
  attemptId: string | null;
  band: number | null;
  href: string | null;
}

export function MockRunner({ sessionId, sections }: { sessionId: string; sections: MockSectionView[] }) {
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const next = sections.find((s) => !s.attemptId);
  const done = sections.filter((s) => s.endedAt).length;

  async function startNext() {
    setStarting(true);
    setError(null);
    try {
      const res = await fetch(`/api/mock/${sessionId}/start`, { method: "POST" });
      const data = (await res.json()) as { href?: string; done?: boolean; error?: { message?: string } };
      if (!res.ok) throw new Error(data.error?.message ?? "Could not start section");
      if (data.href) router.push(data.href);
      else router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start section");
      setStarting(false);
    }
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      <Card>
        <div className="card-head">
          <div>
            <div className="card-title">Next section</div>
            <p className="card-sub">{done}/{sections.length} complete</p>
          </div>
          <Badge tone={next ? "warn" : "success"}>{next ? `Up next: ${next.label}` : "All sections done"}</Badge>
        </div>
        {next ? (
          <div className="stack" style={{ gap: 10 }}>
            <p className="small muted" style={{ margin: 0 }}>
              {next.label}. The section timer starts on the server and keeps running if you refresh.
            </p>
            <button className="btn btn-primary" onClick={startNext} disabled={starting} style={{ alignSelf: "flex-start" }}>
              {starting ? "Starting…" : "Start next section"}
            </button>
          </div>
        ) : (
          <div className="stack" style={{ gap: 10 }}>
            <p className="small muted" style={{ margin: 0 }}>Every section is submitted. Open the results.</p>
            <Link href={`/mock/${sessionId}/results`} className="btn btn-primary" style={{ alignSelf: "flex-start" }}>
              View results
            </Link>
          </div>
        )}
        {error ? <div className="badge danger" style={{ marginTop: 10 }}>{error}</div> : null}
      </Card>

      <Card>
        <div className="card-title" style={{ marginBottom: 10 }}>Sections</div>
        <div className="stack" style={{ gap: 2 }}>
          {sections.map((s) => (
            <div key={s.id} className="check-item" style={{ alignItems: "center" }}>
              <span className={`check-dot ${s.endedAt ? "pass" : s.attemptId ? "fail" : ""}`} style={!s.endedAt && !s.attemptId ? { background: "var(--surface-2)", color: "var(--muted)" } : undefined}>
                {s.endedAt ? "✓" : s.attemptId ? "…" : s.seq}
              </span>
              <div style={{ flex: 1 }}>
                <div className="check-label">{s.label}</div>
                <div className="check-evidence">
                  {s.endedAt ? `Submitted${s.band ? ` · band ${s.band}` : ""}` : s.attemptId ? "In progress — finish the attempt" : "Not started"}
                </div>
              </div>
              {s.attemptId && !s.endedAt && s.href ? (
                <Link href={s.href} className="btn btn-ghost btn-sm">Resume</Link>
              ) : s.endedAt && s.href ? (
                <Link href={s.href} className="btn btn-ghost btn-sm">Review</Link>
              ) : null}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
