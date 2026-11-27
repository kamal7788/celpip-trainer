import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Badge, Card, PageHead } from "@/components/ui";
import { ObjectiveRunner } from "@/components/objective-runner";

export const dynamic = "force-dynamic";

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

export default async function ReadingAttemptPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const userId = (await requirePageUser()).id;
  const { attemptId } = await params;

  const attempt = await prisma.attempt.findFirst({
    where: { id: attemptId, userId },
    include: {
      questionSet: { include: { questions: { orderBy: { seq: "asc" } } } },
      answers: true,
    },
  });
  if (!attempt || attempt.skill !== "R" || !attempt.questionSet) notFound();

  const questions = attempt.questionSet.questions;

  if (attempt.status === "DRAFT") {
    return (
      <ObjectiveRunner
        attemptId={attempt.id}
        skill="R"
        title={attempt.questionSet.title}
        passage={attempt.questionSet.passage}
        listening={false}
        durationSec={10 * 60}
        startedAt={attempt.startedAt.toISOString()}
        mockSessionId={attempt.mockSessionId}
        questions={questions.map((q) => ({ id: q.id, prompt: q.prompt, options: strings(q.options) }))}
      />
    );
  }

  const detail = (attempt.detail as { correct?: number; total?: number } | null) ?? {};
  const correct = detail.correct ?? attempt.answers.filter((a) => a.correct).length;
  const total = detail.total ?? questions.length;

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead
        eyebrow="Reading result"
        title={attempt.questionSet.title}
        sub={`${correct} of ${total} correct · band ${attempt.band ?? "—"}`}
        actions={
          <>
            <Link href="/practice/reading" className="btn btn-primary">Try another</Link>
            {attempt.mockSessionId ? <Link href={`/mock/${attempt.mockSessionId}`} className="btn btn-ghost">Back to mock</Link> : null}
          </>
        }
      />

      <div className="banner" style={{ background: "var(--surface)" }}>
        <div style={{ display: "flex", gap: 18, alignItems: "baseline", flexWrap: "wrap" }}>
          <span className="band-num">{attempt.band ?? "—"}</span>
          <span className="muted">/ target 10</span>
          <Badge tone={correct === total ? "success" : "warn"}>{correct}/{total} correct</Badge>
          <Badge tone="neutral">{attempt.durationSec ?? 0}s used</Badge>
        </div>
      </div>

      <div className="objective-grid">
        <Card>
          <div className="card-title" style={{ marginBottom: 10 }}>Passage</div>
          <div className="passage">{attempt.questionSet.passage}</div>
        </Card>
        <div className="stack" style={{ gap: 12 }}>
          {questions.map((q, index) => {
            const answer = attempt.answers.find((a) => a.questionKey === q.id);
            const options = strings(q.options);
            return (
              <Card key={q.id}>
                <div className="card-head" style={{ marginBottom: 8 }}>
                  <div style={{ fontWeight: 600, fontSize: 14.5 }}>{index + 1}. {q.prompt}</div>
                  <Badge tone={answer?.correct ? "success" : "danger"}>{answer?.correct ? "Correct" : "Missed"}</Badge>
                </div>
                <div className="stack" style={{ gap: 6 }}>
                  {options.map((option, i) => (
                    <div
                      key={option}
                      className="small"
                      style={{
                        color: i === q.answer ? "var(--success)" : answer?.selected === i ? "var(--danger)" : "var(--muted)",
                        fontWeight: i === q.answer ? 600 : 400,
                      }}
                    >
                      {i === q.answer ? "✓" : answer?.selected === i ? "✗" : "·"} {option}
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
