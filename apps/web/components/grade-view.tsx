import { Badge, Card, Meter } from "@/components/ui";

export interface GradeViewData {
  band: number;
  dims: Record<string, number>;
  evidence: { quote: string; dim: string; why: string }[];
  topFix: string;
  drill: string;
  patternNote?: string | null;
  source: string;
  model?: string | null;
  target?: number;
}

const DIM_LABEL: Record<string, string> = {
  content: "Content / Coherence",
  vocab: "Vocabulary",
  delivery: "Readability",
  task: "Task Fulfillment",
};

export function GradeView({
  grade,
  wordCount,
  metaLabel,
  deliveryLabel = "Readability",
}: {
  grade: GradeViewData;
  wordCount?: number;
  metaLabel?: string;
  deliveryLabel?: string;
}) {
  const target = grade.target ?? 12;
  const dims = (["content", "vocab", "delivery", "task"] as const).map((k) => [k, grade.dims[k] ?? 0] as const);
  const heuristic = grade.source !== "LLM";

  return (
    <div className="stack" style={{ gap: 16 }}>
      <Card>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div>
            <div className="eyebrow">Graded band</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 4 }}>
              <span className="band-num" style={{ fontSize: 52 }}>
                {grade.band}
              </span>
              <span className="muted">/ target {target}</span>
            </div>
            <div className="chip-row" style={{ marginTop: 10 }}>
              <Badge tone={grade.band >= target ? "success" : grade.band >= target - 1 ? "warn" : "danger"}>
                {grade.band >= target
                  ? target === 12
                    ? "W12 reached"
                    : "Target reached"
                  : `${target - grade.band} band${target - grade.band === 1 ? "" : "s"} to target`}
              </Badge>
              <Badge tone="neutral">{grade.source === "LLM" ? `AI rater${grade.model ? ` · ${grade.model}` : ""}` : "Heuristic rater"}</Badge>
              {metaLabel ? (
                <Badge tone="neutral">{metaLabel}</Badge>
              ) : wordCount !== undefined ? (
                <Badge tone="neutral">{wordCount} words</Badge>
              ) : null}
            </div>
          </div>
          <div style={{ minWidth: 220, width: "100%", maxWidth: 320 }}>
            <div className="tiny muted" style={{ marginBottom: 6 }}>
              Band vs target
            </div>
            <Meter value={Math.min(grade.band, target)} max={target} tone={grade.band >= target ? "ok" : "primary"} />
          </div>
        </div>
      </Card>

      <Card>
        <div className="card-head">
          <div className="card-title">Rubric dimensions</div>
          <Badge tone="neutral">Each / 12</Badge>
        </div>
        <div className="stack" style={{ gap: 12 }}>
          {dims.map(([key, value]) => (
            <div key={key}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                <span className="small" style={{ fontWeight: 500 }}>
                  {key === "delivery" ? deliveryLabel : DIM_LABEL[key] ?? key}
                </span>
                <span className="small mono">{value}</span>
              </div>
              <Meter value={value} max={12} tone={value >= 11 ? "ok" : value >= 8 ? "primary" : "warn"} />
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="card-head">
          <div className="card-title">{heuristic ? "Deterministic flags" : "Evidence from your response"}</div>
          <Badge tone="neutral">
            {heuristic ? `${grade.evidence.length} flag${grade.evidence.length === 1 ? "" : "s"}` : `${grade.evidence.length} quote${grade.evidence.length === 1 ? "" : "s"}`}
          </Badge>
        </div>
        {grade.evidence.length === 0 ? (
          <p className="small muted" style={{ margin: 0 }}>
            {grade.band >= target
              ? "Nothing flagged — every checklist item passed."
              : "No quotes returned. Check the deterministic checklist below."}
          </p>
        ) : (
          <div className="stack" style={{ gap: 14 }}>
            {grade.evidence.map((e, i) => (
              <div key={`${e.dim}-${i}`}>
                {heuristic ? (
                  <div className="small">
                    • {e.quote} — <b>{DIM_LABEL[e.dim] ?? e.dim}</b>
                  </div>
                ) : (
                  <>
                    <div className="quote">“{e.quote}”</div>
                    <div className="quote-why">
                      <b>{DIM_LABEL[e.dim] ?? e.dim}</b> — {e.why}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid grid-2">
        <Card>
          <div className="eyebrow" style={{ color: "var(--accent)" }}>
            Top fix
          </div>
          <p style={{ margin: "8px 0 0", fontSize: 15 }}>{grade.topFix}</p>
        </Card>
        <Card>
          <div className="eyebrow" style={{ color: "var(--primary-strong)" }}>
            Next drill
          </div>
          <p style={{ margin: "8px 0 0", fontSize: 15 }}>{grade.drill}</p>
        </Card>
      </div>

      {grade.patternNote ? (
        <div className="banner">
          <span className="small">
            <b>Pattern note:</b> {grade.patternNote}
          </span>
        </div>
      ) : null}
    </div>
  );
}
