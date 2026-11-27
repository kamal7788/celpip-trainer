"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui";

export function TargetEditor({
  targets,
}: {
  targets: { L: number; R: number; W: number; S: number };
}) {
  const router = useRouter();
  const [values, setValues] = useState(targets);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setMsg(null);
    setError(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetL: values.L, targetR: values.R, targetW: values.W, targetS: values.S }),
      });
      if (!res.ok) throw new Error("Could not save targets");
      setMsg("Targets saved.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save targets");
    } finally {
      setSaving(false);
    }
  }

  const fields: { key: keyof typeof values; label: string }[] = [
    { key: "L", label: "Listening" },
    { key: "R", label: "Reading" },
    { key: "W", label: "Writing" },
    { key: "S", label: "Speaking" },
  ];

  return (
    <Card>
      <div className="card-head">
        <div>
          <div className="card-title">Target bands</div>
          <p className="card-sub">Default is the Superior English target: 10 / 10 / 12 / 10.</p>
        </div>
      </div>
      <div className="grid grid-4" style={{ gap: 12 }}>
        {fields.map((f) => (
          <label key={f.key} className="small">
            <span className="tiny muted" style={{ display: "block", marginBottom: 5 }}>
              {f.label}
            </span>
            <input
              type="number"
              min={0}
              max={12}
              className="input mono"
              value={values[f.key]}
              onChange={(e) => setValues({ ...values, [f.key]: Math.max(0, Math.min(12, Number(e.target.value))) })}
            />
          </label>
        ))}
      </div>
      <div className="toolbar" style={{ marginTop: 14 }}>
        <button className="btn btn-primary btn-sm" onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save targets"}
        </button>
        {msg ? <span className="badge success">{msg}</span> : null}
        {error ? <span className="badge danger">{error}</span> : null}
      </div>
    </Card>
  );
}
