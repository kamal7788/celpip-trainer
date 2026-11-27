import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { mockReady, readiness } from "@celpip/core";
import type { Skill } from "@celpip/core";
import { Badge, Card, Empty, Meter, PageHead } from "@/components/ui";

export const dynamic = "force-dynamic";

const SKILL_LABEL: Record<Skill, string> = { L: "Listening", R: "Reading", W: "Writing", S: "Speaking" };
const PATH: Record<Skill, string> = { L: "listening", R: "reading", W: "writing", S: "speaking" };
const PATH_LABEL: Record<string, string> = {
  W_TONE: "Tone and register",
  W_CONNECTORS: "Connectors and flow",
  W_PRECISION: "Precise vocabulary",
  W_MECHANICS: "Mechanics",
  W_TASK: "Prompt coverage",
  W_STRUCTURE: "Structure and polish",
};

function fmtDate(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(d);
}

export default async function DashboardPage() {
  const userId = (await requirePageUser()).id;

  const [profile, attempts, issues, drill, mocks] = await Promise.all([
    prisma.learnerProfile.findUnique({ where: { userId } }),
    prisma.attempt.findMany({
      where: { userId, status: "GRADED" },
      orderBy: { createdAt: "desc" },
      take: 12,
      include: {
        prompt: { select: { title: true, taskType: true } },
        questionSet: { select: { title: true, taskType: true } },
        grade: true,
      },
    }),
    prisma.issue.findMany({
      where: { userId, status: { not: "FIXED" } },
      orderBy: [{ count: "desc" }, { lastSeen: "desc" }],
      take: 5,
    }),
    prisma.drill.findFirst({
      where: { userId, completedAt: null },
      orderBy: { createdAt: "desc" },
      include: { attempt: { select: { skill: true } } },
    }),
    prisma.mockSession.findMany({
      where: { userId, status: "COMPLETED" },
      orderBy: { completedAt: "desc" },
      take: 5,
      select: { id: true, result: true, config: true },
    }),
  ]);

  const bands = (profile?.currentBands as Record<Skill, number> | null) ?? { L: 0, R: 0, W: 0, S: 0 };
  const targets = {
    L: profile?.targetL ?? 10,
    R: profile?.targetR ?? 10,
    W: profile?.targetW ?? 12,
    S: profile?.targetS ?? 10,
  };
  const status = readiness(bands, targets);
  const fullMocks = mocks.filter((m) => ((m.config as { type?: string } | null)?.type ?? "full") === "full");
  const mockResults = fullMocks
    .map((m) => (m.result as { bands?: Record<Skill, number> } | null)?.bands)
    .filter((b): b is Record<Skill, number> => Boolean(b));
  const mocksPassed = mockReady(mockResults.map((bands) => ({ bands })), targets);
  const trend = [...attempts].filter((a) => a.skill === "W").reverse();

  const drillSkill = drill?.attempt?.skill;
  const drillHref = drill?.attemptId && drillSkill ? `/practice/${PATH[drillSkill]}/${drill.attemptId}` : "/practice/writing";

  return (
    <div className="stack" style={{ gap: 22 }}>
      <PageHead
        eyebrow="Dashboard"
        title="Your path to 10 · 10 · 12 · 10"
        sub="Writing first, speaking second, listening and reading for maintenance. Every attempt updates bands, issues, and drills."
        actions={
          <Link href="/practice/writing" className="btn btn-primary">
            Start writing practice
          </Link>
        }
      />

      <div className="grid grid-4 rise">
        {(["L", "R", "W", "S"] as Skill[]).map((s) => {
          const current = bands[s] ?? 0;
          const target = targets[s];
          const met = current >= target;
          return (
            <Card key={s}>
              <div className="card-head" style={{ marginBottom: 10 }}>
                <span className="card-title">{SKILL_LABEL[s]}</span>
                <Badge tone={met ? "success" : current > 0 ? "warn" : "neutral"}>{met ? "On target" : `Target ${target}`}</Badge>
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 12 }}>
                <span className="band-num">{current > 0 ? current : "—"}</span>
                <span className="band-target">/ {target}</span>
              </div>
              <Meter value={Math.min(current, target)} max={target} tone={met ? "ok" : "primary"} />
              <div className="tiny muted" style={{ marginTop: 8 }}>
                <Link href={`/practice/${PATH[s]}`} style={{ color: "var(--primary-strong)", fontWeight: 600 }}>
                  Practice
                </Link>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="banner rise" style={{ background: status.ready ? "var(--success-soft)" : "var(--accent-soft)", borderColor: "transparent" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>
              {status.ready ? "Exam-ready bands reached" : `${status.gaps.length} section${status.gaps.length === 1 ? "" : "s"} below target`}
            </div>
            <div className="small" style={{ color: "var(--muted)", marginTop: 2 }}>
              {status.ready
                ? `Full mocks at target: ${mockResults.length}/3. ${mocksPassed ? "Readiness confirmed." : "Complete three consecutive full mocks."}`
                : "Readiness also requires three consecutive full mocks at or above target, with Writing exactly 12."}
            </div>
          </div>
          <div className="chip-row">
            {status.gaps.length === 0 ? (
              <Badge tone="success">All bands met</Badge>
            ) : (
              status.gaps.map((g) => (
                <Badge key={g.skill} tone="warn">
                  {g.skill} {g.current} → {g.target}
                </Badge>
              ))
            )}
            <Badge tone={mocksPassed ? "success" : "neutral"}>Mocks {mockResults.length}/3</Badge>
            <Link href="/mock" className="btn btn-ghost btn-sm">Mock test</Link>
          </div>
        </div>
      </div>

      <div className="grid grid-2">
        <Card className="rise">
          <div className="card-head">
            <div>
              <div className="card-title">Next action</div>
              <p className="card-sub">Current path stage: {PATH_LABEL[profile?.pathStage ?? "W_TONE"] ?? "Writing"}</p>
            </div>
            <Badge tone="primary">Drill</Badge>
          </div>
          <p style={{ margin: "0 0 14px", fontSize: 15 }}>
            {drill?.instruction ?? "Start a Writing Task 1 attempt. The first grade will assign your drill."}
          </p>
          <Link href={drillHref} className="btn btn-soft btn-sm">
            {drill ? "Practice this now" : "Start first attempt"}
          </Link>
        </Card>

        <Card className="rise">
          <div className="card-head">
            <div>
              <div className="card-title">Writing trend</div>
              <p className="card-sub">{trend.length === 0 ? "No graded attempts yet" : `Last ${trend.length} graded writing attempt${trend.length === 1 ? "" : "s"}`}</p>
            </div>
            <Badge tone="neutral">Target 12</Badge>
          </div>
          {trend.length === 0 ? (
            <Empty>No graded writing attempts yet. Your band trend appears here.</Empty>
          ) : (
            <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 116, paddingTop: 8 }}>
              {trend.map((a) => {
                const band = a.grade?.band ?? 0;
                return (
                  <div key={a.id} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
                    <span className="tiny mono" style={{ color: band >= 12 ? "var(--success)" : "var(--muted)" }}>{band}</span>
                    <div
                      title={`${a.prompt?.title ?? "Writing"} — band ${band}`}
                      style={{
                        width: "100%",
                        height: Math.max(6, (band / 12) * 84),
                        borderRadius: 5,
                        background: band >= 12 ? "var(--success)" : "var(--primary)",
                        opacity: 0.85,
                      }}
                    />
                    <span className="tiny muted">{a.prompt?.taskType ?? "W"}</span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-2">
        <Card className="rise">
          <div className="card-head">
            <div className="card-title">Recurring issues</div>
            <Badge tone={issues.some((i) => i.count >= 3) ? "warn" : "neutral"}>Across attempts</Badge>
          </div>
          {issues.length === 0 ? (
            <Empty>No recurring issues logged. Clean sheet.</Empty>
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {issues.map((i) => (
                <div key={i.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 500 }}>{i.label}</div>
                    <div className="tiny muted">{i.skill} · {i.dimension} · last seen {fmtDate(i.lastSeen)}</div>
                  </div>
                  <Badge tone={i.count >= 3 ? "danger" : "warn"}>×{i.count}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="rise">
          <div className="card-head">
            <div className="card-title">Recent attempts</div>
            <Link href="/history" className="btn btn-ghost btn-sm">View all</Link>
          </div>
          {attempts.length === 0 ? (
            <Empty>Nothing yet. Submit your first task.</Empty>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Band</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {attempts.slice(0, 5).map((a) => {
                  const band = a.grade?.band ?? a.band ?? 0;
                  const title = a.prompt?.title ?? a.questionSet?.title ?? "Practice";
                  const type = a.prompt?.taskType ?? a.questionSet?.taskType ?? a.skill;
                  return (
                    <tr key={a.id}>
                      <td>
                        <Link href={`/practice/${PATH[a.skill]}/${a.id}`} style={{ fontWeight: 500 }}>{title}</Link>
                        <div className="tiny muted">{a.skill} · {type}</div>
                      </td>
                      <td>
                        <Badge tone={band >= targets[a.skill] ? "success" : "neutral"}>{band || "—"}</Badge>
                      </td>
                      <td className="small muted">{fmtDate(a.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  );
}
