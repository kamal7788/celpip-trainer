import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Badge, Card, PageHead } from "@/components/ui";
import { GradeView, type GradeViewData } from "@/components/grade-view";
import { WritingWorkspace, type WorkspacePrompt } from "@/components/writing-workspace";

export const dynamic = "force-dynamic";

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

function matrix(value: unknown): string[][] {
  if (!Array.isArray(value)) return [];
  return value.map((row) => strings(row));
}

export default async function WritingAttemptPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const userId = (await requirePageUser()).id;
  const { attemptId } = await params;

  const [attempt, profile] = await Promise.all([
    prisma.attempt.findFirst({
      where: { id: attemptId, userId },
      include: { prompt: true, writing: true, grade: true, checklist: true },
    }),
    prisma.learnerProfile.findUnique({ where: { userId } }),
  ]);

  if (!attempt || !attempt.prompt) notFound();

  const target = profile?.targetW ?? 12;
  const tone = attempt.prompt.tone === "formal" || attempt.prompt.tone === "informal" ? attempt.prompt.tone : "neutral";

  if (attempt.status === "DRAFT") {
    const prompt: WorkspacePrompt = {
      title: attempt.prompt.title,
      body: attempt.prompt.body,
      taskType: attempt.prompt.taskType,
      tone,
      bullets: strings(attempt.prompt.bullets),
      bulletKeywords: matrix(attempt.prompt.bulletKeywords),
    };

    return (
      <WritingWorkspace
        attemptId={attempt.id}
        startedAt={attempt.startedAt.toISOString()}
        initialText={attempt.writing?.text ?? ""}
        prompt={prompt}
        target={target}
        mockSessionId={attempt.mockSessionId}
      />
    );
  }

  const checklistItems = attempt.checklist.length
    ? await prisma.checklistItem.findMany({ where: { code: { in: attempt.checklist.map((c) => c.itemCode) } } })
    : [];
  const checklistLabels = new Map(checklistItems.map((item) => [item.code, item.label]));

  const grade = attempt.grade;
  if (!grade) {
    return (
      <div className="stack">
        <PageHead eyebrow="Writing attempt" title={attempt.prompt.title} />
        <div className="banner gap">This attempt has no grade yet. It may have failed mid-grading.</div>
        <Link href="/practice/writing" className="btn btn-primary" style={{ alignSelf: "flex-start" }}>
          Start a new attempt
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
        eyebrow={`Writing · ${attempt.prompt.taskType === "T2" ? "Task 2 Survey" : "Task 1 Email"}`}
        title={attempt.prompt.title}
        sub={`Submitted ${new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeStyle: "short" }).format(attempt.submittedAt ?? attempt.createdAt)}`}
        actions={
          <>
            <Link href="/practice/writing" className="btn btn-primary">
              Start another
            </Link>
            {attempt.mockSessionId ? (
              <Link href={`/mock/${attempt.mockSessionId}`} className="btn btn-ghost">
                Back to mock
              </Link>
            ) : null}
            <Link href="/history" className="btn btn-ghost">
              History
            </Link>
          </>
        }
      />

      <GradeView grade={gradeData} wordCount={attempt.writing?.wordCount} />

      {attempt.checklist.length > 0 ? (
        <Card>
          <div className="card-head">
            <div className="card-title">Deterministic checklist</div>
            <Badge tone={attempt.checklist.every((c) => c.passed) ? "success" : "warn"}>
              {attempt.checklist.filter((c) => c.passed).length}/{attempt.checklist.length}
            </Badge>
          </div>
          <div className="grid grid-2" style={{ gap: 4 }}>
            {attempt.checklist.map((c) => (
              <div key={c.id} className="check-item">
                <span className={`check-dot ${c.passed ? "pass" : "fail"}`}>{c.passed ? "✓" : "!"}</span>
                <div>
                  <div className="check-label">{checklistLabels.get(c.itemCode) ?? c.itemCode.replaceAll("_", " ")}</div>
                  <div className="check-evidence">{c.evidence}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <Card>
        <div className="card-head">
          <div className="card-title">Submitted response</div>
          <Badge tone="neutral">{attempt.writing?.wordCount ?? 0} words</Badge>
        </div>
        <p style={{ whiteSpace: "pre-wrap", margin: 0, fontSize: 15, lineHeight: 1.7 }}>{attempt.writing?.text ?? ""}</p>
      </Card>
    </div>
  );
}
