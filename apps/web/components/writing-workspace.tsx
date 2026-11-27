"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { analyzeWriting, heuristicBand } from "@celpip/core";
import type { Tone } from "@celpip/core";
import { Badge, Card, Meter } from "@/components/ui";
import { GradeView, type GradeViewData } from "@/components/grade-view";

export interface WorkspacePrompt {
  title: string;
  body: string;
  taskType: string;
  tone: Tone;
  bullets: string[];
  bulletKeywords: string[][];
}

interface GradeResponse extends GradeViewData {
  target: number;
  wordCount: number;
  checks: { code: string; label: string; passed: boolean; evidence?: string; dimension: string }[];
}

function fmtClock(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function WritingWorkspace({
  attemptId,
  startedAt,
  initialText,
  prompt,
  target,
  mockSessionId,
}: {
  attemptId: string;
  startedAt: string;
  initialText: string;
  prompt: WorkspacePrompt;
  target: number;
  mockSessionId?: string | null;
}) {
  const router = useRouter();
  const duration = (prompt.taskType === "T2" ? 26 : 27) * 60;

  const [text, setText] = useState(initialText);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [grade, setGrade] = useState<GradeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(() => {
    const elapsed = Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);
    return Math.max(0, duration - elapsed);
  });

  const submittedRef = useRef(false);
  const autoRef = useRef(false);
  const textRef = useRef(text);
  textRef.current = text;

  const analysis = useMemo(
    () =>
      analyzeWriting(text, {
        tone: prompt.tone,
        bullets: prompt.bullets,
        bulletKeywords: prompt.bulletKeywords,
      }),
    [text, prompt.tone, prompt.bullets, prompt.bulletKeywords],
  );

  const projected = heuristicBand(analysis);
  const inRange = analysis.wordCount >= 150 && analysis.wordCount <= 200;

  const submit = useCallback(
    async (value: string) => {
      if (submittedRef.current) return;
      setSubmitting(true);
      setError(null);
      try {
        const res = await fetch(`/api/attempts/${attemptId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: value }),
        });
        const data = (await res.json()) as { grade?: GradeResponse; error?: { message?: string } };
        if (!res.ok || !data.grade) throw new Error(data.error?.message ?? "Grading failed");
        submittedRef.current = true;
        setGrade(data.grade);
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Grading failed. Your text is saved; retry.");
      } finally {
        setSubmitting(false);
      }
    },
    [attemptId, router],
  );

  const submitRef = useRef(submit);
  submitRef.current = submit;

  useEffect(() => {
    if (submittedRef.current) return;
    const tick = () => {
      const elapsed = Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);
      const left = Math.max(0, duration - elapsed);
      setRemaining(left);
      if (left === 0 && !autoRef.current) {
        autoRef.current = true;
        if (textRef.current.trim().length > 0) void submitRef.current(textRef.current);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [duration, startedAt]);

  useEffect(() => {
    if (submittedRef.current || text === initialText) return;
    const id = setTimeout(async () => {
      setSaving(true);
      try {
        const res = await fetch(`/api/attempts/${attemptId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        if (res.ok) setSavedAt(new Date().toLocaleTimeString("en-CA", { hour: "numeric", minute: "2-digit" }));
      } catch {
        // Keep the text in the editor; autosave retries on the next change.
      } finally {
        setSaving(false);
      }
    }, 5000);
    return () => clearTimeout(id);
  }, [text, initialText, attemptId]);

  function onSubmitClick() {
    const blockers = analysis.checks.filter(
      (c) => !c.passed && ["W_WORDS", "W_BULLETS", "W_TONE", "W_MECHANICS"].includes(c.code),
    );
    if (blockers.length > 0) {
      const ok = window.confirm(
        `W12 is currently blocked: ${blockers.map((b) => b.label).join(", ")}.\n\nSubmit anyway for a graded attempt?`,
      );
      if (!ok) return;
    }
    void submit(text);
  }

  if (grade) {
    return (
      <div className="stack" style={{ gap: 18 }}>
        <div className="page-head">
          <div>
            <div className="eyebrow">Attempt graded · {prompt.taskType === "T2" ? "Task 2 Survey" : "Task 1 Email"}</div>
            <h1 className="page-title">{prompt.title}</h1>
            <p className="page-sub">Feedback is tied to your profile and past issues. Read the evidence, then do the drill.</p>
          </div>
          <div className="toolbar">
            <Link href="/practice/writing" className="btn btn-primary">
              Start another
            </Link>
            {mockSessionId ? (
              <Link href={`/mock/${mockSessionId}`} className="btn btn-ghost">
                Back to mock
              </Link>
            ) : null}
            <Link href={`/history/${attemptId}`} className="btn btn-ghost">
              Attempt detail
            </Link>
          </div>
        </div>

        <GradeView grade={grade} wordCount={grade.wordCount} />

        <Card>
          <div className="card-head">
            <div className="card-title">Your submitted response</div>
            <Badge tone={inRange ? "success" : "warn"}>{analysis.wordCount} words</Badge>
          </div>
          <p style={{ whiteSpace: "pre-wrap", margin: 0, fontSize: 15, lineHeight: 1.7 }}>{text}</p>
        </Card>
      </div>
    );
  }

  const timerClass = remaining < 60 ? "danger" : remaining < 300 ? "warn" : "";

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 4 }}>
        <div>
          <div className="eyebrow">Writing · {prompt.taskType === "T2" ? "Task 2 Survey" : "Task 1 Email"}</div>
          <h1 className="page-title" style={{ fontSize: 27 }}>
            {prompt.title}
          </h1>
          <div className="chip-row">
            <Badge tone="primary">{prompt.taskType === "T2" ? "26 min" : "27 min"}</Badge>
            <Badge tone="neutral">150–200 words</Badge>
            <Badge tone="neutral">{prompt.tone} tone</Badge>
            <Badge tone={analysis.wordCount === 0 ? "neutral" : analysis.cap >= 12 ? "success" : "warn"}>
              {analysis.wordCount === 0 ? "No draft yet" : `Projected ceiling ${Math.min(analysis.cap, projected)}`}
            </Badge>
          </div>
        </div>
        <Link href="/practice/writing" className="btn btn-ghost btn-sm">
          Exit
        </Link>
      </div>

      <div className="workspace-grid">
        <div className="stack" style={{ gap: 14 }}>
          <Card>
            <div className="card-head" style={{ marginBottom: 8 }}>
              <div className="card-title">Prompt</div>
              <Badge tone="neutral">Answer every bullet</Badge>
            </div>
            <p style={{ margin: "0 0 10px", fontSize: 14.5 }}>{prompt.body}</p>
            <ul className="small" style={{ margin: 0, paddingLeft: 18, color: "var(--muted)" }}>
              {prompt.bullets.map((b) => (
                <li key={b} style={{ marginBottom: 4 }}>
                  {b}
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <div className="card-head" style={{ marginBottom: 8 }}>
              <div className="card-title">Your response</div>
              <span className="tiny muted">{saving ? "Saving…" : savedAt ? `Saved ${savedAt}` : "Autosaves every 5s"}</span>
            </div>
            <textarea
              className="textarea editor"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                prompt.taskType === "T2"
                  ? "State your choice, give two or three reasons with examples, concede one point to the other side…"
                  : "Greeting, purpose, details, requested action, closing…"
              }
              spellCheck={false}
              disabled={submitting}
              aria-label="Writing response"
            />
            <div className="editor-foot">
              <span className={`count-pill ${inRange ? "good" : analysis.wordCount > 0 ? "bad" : ""}`}>
                {analysis.wordCount} / 150–200 words
              </span>
              <span className="tiny muted">
                {analysis.paragraphCount} paragraph{analysis.paragraphCount === 1 ? "" : "s"} · {analysis.uniqueConnectors} connector
                {analysis.uniqueConnectors === 1 ? "" : "s"}
              </span>
            </div>
          </Card>

          {error ? <div className="banner gap small">{error}</div> : null}
        </div>

        <div className="rail">
          <Card>
            <div className="card-head" style={{ marginBottom: 8 }}>
              <div className="card-title">Timer</div>
              <Badge tone={remaining < 60 ? "danger" : remaining < 300 ? "warn" : "neutral"}>
                {remaining === 0 ? "Time up" : "Running"}
              </Badge>
            </div>
            <div className={`timer ${timerClass}`} style={{ fontSize: 34 }}>
              {fmtClock(remaining)}
            </div>
            <div style={{ margin: "10px 0 14px" }}>
              <Meter value={duration - remaining} max={duration} tone={remaining < 300 ? "warn" : "primary"} />
            </div>
            <button className="btn btn-primary" style={{ width: "100%" }} onClick={onSubmitClick} disabled={submitting || analysis.wordCount < 20}>
              {submitting ? "Grading…" : "Submit for grading"}
            </button>
            <p className="tiny muted" style={{ margin: "10px 0 0" }}>
              Submit is final. Auto-submits at 00:00 if text exists.
            </p>
          </Card>

          <Card>
            <div className="card-head" style={{ marginBottom: 6 }}>
              <div className="card-title">W12 checklist</div>
              <Badge tone={analysis.checks.every((c) => c.passed) ? "success" : "warn"}>
                {analysis.checks.filter((c) => c.passed).length}/{analysis.checks.length}
              </Badge>
            </div>
            {analysis.checks.map((c) => (
              <div key={c.code} className="check-item">
                <span className={`check-dot ${c.passed ? "pass" : "fail"}`}>{c.passed ? "✓" : "!"}</span>
                <div>
                  <div className="check-label">{c.label}</div>
                  <div className="check-evidence">{c.evidence}</div>
                </div>
              </div>
            ))}
            <p className="tiny muted" style={{ margin: "10px 0 0" }}>
              Any red box caps this attempt below 12. Fix red before submitting.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
