"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Card } from "@/components/ui";

export interface PickerItem {
  id: string;
  title: string;
  taskType: string;
  meta: string;
  preview: string;
  badge?: string;
}

export function PracticePicker({
  items,
  kind,
}: {
  items: PickerItem[];
  kind: "speaking" | "listening" | "reading";
}) {
  const router = useRouter();
  const [starting, setStarting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start(id: string) {
    setStarting(id);
    setError(null);
    try {
      const res = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(kind === "speaking" ? { promptId: id } : { questionSetId: id }),
      });
      const data = (await res.json()) as { id?: string; error?: { message?: string } };
      if (!res.ok || !data.id) throw new Error(data.error?.message ?? "Could not start attempt");
      router.push(`/practice/${kind}/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start attempt");
      setStarting(null);
    }
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      {error ? <div className="badge danger">{error}</div> : null}
      <div className="grid grid-2">
        {items.map((item) => (
          <Card key={item.id} className="rise">
            <div className="card-head" style={{ marginBottom: 8 }}>
              <div className="chip-row">
                <Badge tone="primary">{item.taskType}</Badge>
                {item.badge ? <Badge tone="neutral">{item.badge}</Badge> : null}
              </div>
            </div>
            <h3 style={{ fontSize: 17, margin: "2px 0 8px" }}>{item.title}</h3>
            <p className="small muted" style={{ marginTop: 0, minHeight: 44 }}>{item.preview}</p>
            <div className="tiny muted" style={{ marginBottom: 14 }}>{item.meta}</div>
            <button className="btn btn-primary btn-sm" onClick={() => start(item.id)} disabled={starting !== null}>
              {starting === item.id ? "Starting…" : "Start practice"}
            </button>
          </Card>
        ))}
      </div>
    </div>
  );
}
