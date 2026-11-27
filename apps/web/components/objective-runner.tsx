"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, Card, Meter } from "@/components/ui";

export interface ObjectiveQuestion {
  id: string;
  prompt: string;
  options: string[];
}

function fmt(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function ObjectiveRunner({
  attemptId,
  skill,
  title,
  passage,
  questions,
  startedAt,
  durationSec,
  listening,
  mockSessionId,
}: {
  attemptId: string;
  skill: "L" | "R";
  title: string;
  passage: string;
  questions: ObjectiveQuestion[];
  startedAt: string;
  durationSec: number;
  listening: boolean;
  mockSessionId?: string | null;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, durationSec - Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)),
  );
  const [played, setPlayed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const submit = useCallback(
    async (final: Record<string, number>) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      setError(null);
      try {
        const res = await fetch(`/api/attempts/${attemptId}/submit-objective`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answers: Object.entries(final).map(([questionKey, selected]) => ({ questionKey, selected })),
          }),
        });
        const data = (await res.json()) as { error?: { message?: string } };
        if (!res.ok) throw new Error(data.error?.message ?? "Submission failed");
        if (mockSessionId) router.push(`/mock/${mockSessionId}`);
        else router.refresh();
      } catch (e) {
        submittedRef.current = false;
        setError(e instanceof Error ? e.message : "Submission failed");
      } finally {
        setSubmitting(false);
      }
    },
    [attemptId, mockSessionId, router],
  );

  const submitRef = useRef(submit);
  submitRef.current = submit;

  useEffect(() => {
    const tick = () => {
      const left = Math.max(0, durationSec - Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000));
      setRemaining(left);
      if (left === 0 && !submittedRef.current) {
        if (Object.keys(answersRef.current).length > 0) void submitRef.current(answersRef.current);
        else setError("Time is up. No answers were saved.");
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [durationSec, startedAt]);

  function playAudio() {
    if (!("speechSynthesis" in window)) {
      setError("This browser cannot play synthesized audio. Use Chrome or Edge.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(passage);
    utterance.rate = 0.95;
    utterance.onend = () => setPlayed(true);
    utterance.onerror = () => setPlayed(true);
    setPlayed(true);
    window.speechSynthesis.speak(utterance);
  }

  const answered = Object.keys(answers).length;
  const timerClass = remaining < 60 ? "danger" : remaining < 180 ? "warn" : "";

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 4 }}>
        <div>
          <div className="eyebrow">{listening ? "Listening" : "Reading"} · {skill === "L" ? "Audio once" : "Passage"}</div>
          <h1 className="page-title" style={{ fontSize: 27 }}>{title}</h1>
          <div className="chip-row">
            <Badge tone="primary">{questions.length} questions</Badge>
            <Badge tone={remaining < 60 ? "danger" : "neutral"}>{fmt(remaining)} left</Badge>
            <Badge tone={answered === questions.length ? "success" : "neutral"}>{answered}/{questions.length} answered</Badge>
          </div>
        </div>
        <Link href={mockSessionId ? `/mock/${mockSessionId}` : listening ? "/practice/listening" : "/practice/reading"} className="btn btn-ghost btn-sm">
          Exit
        </Link>
      </div>

      {listening ? (
        <Card>
          <div className="card-head" style={{ marginBottom: 8 }}>
            <div className="card-title">Audio</div>
            <Badge tone={played ? "success" : "warn"}>{played ? "Played" : "Play once"}</Badge>
          </div>
          <button className="btn btn-primary" onClick={playAudio} disabled={played}>
            {played ? "Audio finished" : "Play audio"}
          </button>
          <p className="tiny muted" style={{ margin: "10px 0 0" }}>
            The recording plays once. Questions stay visible; no rewind or replay.
          </p>
        </Card>
      ) : (
        <div className="objective-grid">
          <Card>
            <div className="card-title" style={{ marginBottom: 10 }}>Passage</div>
            <div className="passage">{passage}</div>
          </Card>
          <div className="stack" style={{ gap: 12 }}>{renderQuestions()}</div>
        </div>
      )}

      {listening ? <div className="stack" style={{ gap: 12 }}>{renderQuestions()}</div> : null}

      {error ? <div className="banner gap small">{error}</div> : null}

      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <button className="btn btn-primary" onClick={() => submit(answers)} disabled={submitting || answered === 0}>
          {submitting ? "Scoring…" : "Submit answers"}
        </button>
        <span className="small muted">Unanswered questions count as wrong.</span>
        <div style={{ flex: 1, minWidth: 140 }}>
          <Meter value={durationSec - remaining} max={durationSec} tone={remaining < 180 ? "warn" : "primary"} />
        </div>
      </div>
    </div>
  );

  function renderQuestions() {
    return questions.map((q, index) => (
      <Card key={q.id}>
        <div className="card-head" style={{ marginBottom: 10 }}>
          <div style={{ fontWeight: 600, fontSize: 14.5 }}>
            {index + 1}. {q.prompt}
          </div>
        </div>
        <div className="stack" style={{ gap: 8 }}>
          {q.options.map((option, i) => (
            <label key={option} className={`option ${answers[q.id] === i ? "selected" : ""}`}>
              <input
                type="radio"
                name={q.id}
                checked={answers[q.id] === i}
                onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: i }))}
              />
              <span>{option}</span>
            </label>
          ))}
        </div>
      </Card>
    ));
  }
}
