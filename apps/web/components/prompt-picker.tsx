"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Card } from "@/components/ui";

export interface PickerPrompt {
  id: string;
  title: string;
  taskType: string;
  tone: string | null;
  difficulty: number;
  body: string;
  bullets: string[];
}

export function PromptPicker({ prompts }: { prompts: PickerPrompt[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<"ALL" | "T1" | "T2">("ALL");
  const [starting, setStarting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visible = useMemo(
    () => (filter === "ALL" ? prompts : prompts.filter((p) => p.taskType === filter)),
    [filter, prompts],
  );

  async function start(promptId: string) {
    setStarting(promptId);
    setError(null);
    try {
      const res = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ promptId }),
      });
      const data = (await res.json()) as { id?: string; error?: { message?: string } };
      if (!res.ok || !data.id) throw new Error(data.error?.message ?? "Could not start attempt");
      router.push(`/practice/writing/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start attempt");
      setStarting(null);
    }
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="toolbar">
        {(["ALL", "T1", "T2"] as const).map((f) => (
          <button
            key={f}
            className={`btn btn-sm ${filter === f ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setFilter(f)}
          >
            {f === "ALL" ? "All tasks" : f === "T1" ? "Task 1 · Email" : "Task 2 · Survey"}
          </button>
        ))}
        <span className="tiny muted">{visible.length} prompts</span>
      </div>

      {error ? <div className="badge danger">{error}</div> : null}

      <div className="grid grid-2">
        {visible.map((p) => (
          <Card key={p.id} className="rise">
            <div className="card-head" style={{ marginBottom: 8 }}>
              <div className="chip-row">
                <Badge tone="primary">{p.taskType === "T1" ? "Email" : "Survey"}</Badge>
                {p.tone ? <Badge tone="neutral">{p.tone}</Badge> : null}
                <Badge tone="neutral">Level {p.difficulty}</Badge>
              </div>
            </div>
            <h3 style={{ fontSize: 17, margin: "2px 0 8px" }}>{p.title}</h3>
            <p className="small muted" style={{ marginTop: 0, minHeight: 44 }}>
              {p.body}
            </p>
            <ul className="small" style={{ margin: "0 0 16px", paddingLeft: 18, color: "var(--muted)" }}>
              {p.bullets.slice(0, 3).map((b) => (
                <li key={b} style={{ marginBottom: 3 }}>
                  {b}
                </li>
              ))}
            </ul>
            <button className="btn btn-primary btn-sm" onClick={() => start(p.id)} disabled={starting !== null}>
              {starting === p.id ? "Starting…" : "Start timed attempt"}
            </button>
          </Card>
        ))}
      </div>
    </div>
  );
}
