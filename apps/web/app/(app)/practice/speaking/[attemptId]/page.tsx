import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Badge, Card, PageHead } from "@/components/ui";
import { GradeView, type GradeViewData } from "@/components/grade-view";
import { SpeakingWorkspace } from "@/components/speaking-workspace";

export const dynamic = "force-dynamic";

const CHECK_LABEL: Record<string, string> = {
  S_LENGTH: "Full-length answer",
  S_FILLERS: "Fewer than 5 fillers",
  S_CONNECTORS: "2+ linking phrases",
  S_VARIETY: "Varied vocabulary",
  S_CONTENT: "All task points covered",
};

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

export default async function SpeakingAttemptPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const userId = (await requirePageUser()).id;
  const { attemptId } = await params;

  const [attempt, profile] = await Promise.all([
    prisma.attempt.findFirst({
      where: { id: attemptId, userId },
      include: { prompt: true, speaking: true, grade: true, checklist: true },
    }),
    prisma.learnerProfile.findUnique({ where: { userId } }),
  ]);

  if (!attempt || attempt.skill !== "S" || !attempt.prompt) notFound();
  const target = profile?.targetS ?? 10;

  if (attempt.status === "DRAFT") {
    return (
      <SpeakingWorkspace
        attemptId={attempt.id}
        aiEnabled={Boolean(process.env.OPENAI_API_KEY)}
        mockSessionId={attempt.mockSessionId}
        prompt={{
          title: attempt.prompt.title,
          body: attempt.prompt.body,
          taskType: attempt.prompt.taskType,
          bullets: strings(attempt.prompt.bullets),
          prepSec: attempt.prompt.prepSec ?? 30,
          speakSec: attempt.prompt.speakSec ?? 60,
        }}
      />
    );
  }

  const grade = attempt.grade;
  if (!grade) {
    return (
      <div className="stack">
        <PageHead eyebrow="Speaking attempt" title={attempt.prompt.title} />
        <div className="banner gap">This attempt has no grade yet.</div>
        <Link href="/practice/speaking" className="btn btn-primary" style={{ alignSelf: "flex-start" }}>
          Start another
        </Link>
      </div>
    );
  }

  const gradeData: GradeViewData = {
    band: grade.band,
    dims: grade.dims as Record<string, number>,
    evidence: grade.evidence as unknown as { quote: string; dim: string; why: string }[],
    topFix: grade.topFix,
    drill: grade.drill,
    patternNote: grade.patternNote,
    source: grade.source,
    model: grade.model,
    target,
  };

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead
        eyebrow={`Speaking · ${attempt.prompt.taskType}`}
        title={attempt.prompt.title}
        sub={`Submitted ${new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeStyle: "short" }).format(attempt.submittedAt ?? attempt.createdAt)}`}
        actions={
          <>
            <Link href="/practice/speaking" className="btn btn-primary">Start another</Link>
            {attempt.mockSessionId ? <Link href={`/mock/${attempt.mockSessionId}`} className="btn btn-ghost">Back to mock</Link> : null}
            <Link href="/history" className="btn btn-ghost">History</Link>
          </>
        }
      />

      <GradeView
        grade={gradeData}
        deliveryLabel="Fluency"
        metaLabel={attempt.speaking ? `${attempt.speaking.durationSec}s recording` : "Transcript only"}
      />

      {attempt.speaking ? (
        <Card>
          <div className="card-head">
            <div className="card-title">Your recording</div>
            <Badge tone="neutral">{attempt.speaking.durationSec}s</Badge>
          </div>
          <audio controls src={`/api/attempts/${attempt.id}/audio`} style={{ width: "100%" }} />
        </Card>
      ) : null}

      <Card>
        <div className="card-head">
          <div className="card-title">Transcript</div>
          <Badge tone={attempt.checklist.every((c) => c.passed) ? "success" : "warn"}>
            {attempt.checklist.filter((c) => c.passed).length}/{attempt.checklist.length}
          </Badge>
        </div>
        <p style={{ whiteSpace: "pre-wrap", margin: "0 0 14px", fontSize: 15, lineHeight: 1.7 }}>
          {attempt.speaking?.transcript ??
            (attempt.detail as { transcript?: string } | null)?.transcript ??
            "No transcript saved."}
        </p>
        <div className="grid grid-2" style={{ gap: 4 }}>
          {attempt.checklist.map((c) => (
            <div key={c.id} className="check-item">
              <span className={`check-dot ${c.passed ? "pass" : "fail"}`}>{c.passed ? "✓" : "!"}</span>
              <div>
                <div className="check-label">{CHECK_LABEL[c.itemCode] ?? c.itemCode}</div>
                <div className="check-evidence">{c.evidence}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
