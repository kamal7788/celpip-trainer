import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Badge, Card, Empty, PageHead } from "@/components/ui";

export const dynamic = "force-dynamic";

const STATUS_TONE: Record<string, "neutral" | "success" | "warn" | "danger"> = {
  DRAFT: "warn",
  SUBMITTED: "neutral",
  GRADING: "neutral",
  GRADED: "success",
  FAILED: "danger",
};

const PATH: Record<string, string> = { L: "listening", R: "reading", W: "writing", S: "speaking" };

export default async function HistoryPage() {
  const userId = (await requirePageUser()).id;

  const attempts = await prisma.attempt.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 60,
    include: {
      prompt: { select: { title: true, taskType: true } },
      questionSet: { select: { title: true, taskType: true } },
      grade: { select: { band: true, source: true } },
      writing: { select: { wordCount: true } },
    },
  });

  return (
    <div className="stack" style={{ gap: 20 }}>
      <PageHead
        eyebrow="History"
        title="Every attempt, one place"
        sub="Writing, speaking, listening, reading, and mocks. Open any attempt for feedback, audio, or explanations."
        actions={
          <Link href="/practice/writing" className="btn btn-primary">
            New attempt
          </Link>
        }
      />

      <Card className="rise">
        {attempts.length === 0 ? (
          <Empty>No attempts yet. Start your first practice task.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Task</th>
                <th>Type</th>
                <th>Words</th>
                <th>Band</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {attempts.map((a) => {
                const title = a.prompt?.title ?? a.questionSet?.title ?? "Practice";
                const taskType = a.prompt?.taskType ?? a.questionSet?.taskType ?? a.skill;
                const band = a.grade?.band ?? a.band;
                return (
                  <tr key={a.id}>
                    <td className="small muted">
                      {new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(a.createdAt)}
                    </td>
                    <td style={{ fontWeight: 500 }}>{title}</td>
                    <td>
                      <Badge tone="neutral">{a.skill} · {taskType}</Badge>
                    </td>
                    <td className="small mono">{a.writing?.wordCount ?? "—"}</td>
                    <td>
                      <Badge tone={band === 12 ? "success" : band ? "warn" : "neutral"}>{band ?? "—"}</Badge>
                    </td>
                    <td>
                      <Badge tone={STATUS_TONE[a.status] ?? "neutral"}>{a.status.toLowerCase()}</Badge>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <Link href={`/practice/${PATH[a.skill]}/${a.id}`} className="btn btn-ghost btn-sm">
                        {a.status === "DRAFT" ? "Resume" : "Open"}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
