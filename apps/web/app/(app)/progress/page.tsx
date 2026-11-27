import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { mockReady, readiness } from "@celpip/core";
import type { Skill } from "@celpip/core";
import { Badge, Card, Empty, Meter, PageHead } from "@/components/ui";

export const dynamic = "force-dynamic";

const SKILL_LABEL: Record<Skill, string> = { L: "Listening", R: "Reading", W: "Writing", S: "Speaking" };
const PATH: Record<Skill, string> = { L: "listening", R: "reading", W: "writing", S: "speaking" };

export default async function ProgressPage() {
  const userId = (await requirePageUser()).id;

  const [profile, attempts, issues, drills, mocks] = await Promise.all([
    prisma.learnerProfile.findUnique({ where: { userId } }),
    prisma.attempt.findMany({
      where: { userId, status: "GRADED" },
      orderBy: { createdAt: "desc" },
      take: 80,
      include: { grade: { select: { band: true, dims: true } }, prompt: { select: { title: true } }, questionSet: { select: { title: true } } },
    }),
    prisma.issue.findMany({
      where: { userId },
      orderBy: [{ count: "desc" }, { lastSeen: "desc" }],
      take: 12,
    }),
    prisma.drill.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.mockSession.findMany({
      where: { userId, status: "COMPLETED" },
      orderBy: { completedAt: "desc" },
      take: 5,
      select: { id: true, result: true, config: true, completedAt: true },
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
  const mockBands = fullMocks
    .map((m) => (m.result as { bands?: Record<Skill, number> } | null)?.bands)
    .filter((b): b is Record<Skill, number> => Boolean(b));
  const mocksPassed = mockReady(mockBands.map((bands) => ({ bands })), targets);

  return (
    <div className="stack" style={{ gap: 20 }}>
      <PageHead
        eyebrow="Progress"
        title="Bands, issues, and mocks"
        sub="Last 80 graded attempts. Bands update with a weighted moving average; readiness needs three full mocks at target."
        actions={<Link href="/mock" className="btn btn-primary">Run a mock</Link>}
      />

      <div className="banner rise" style={{ background: status.ready ? "var(--success-soft)" : "var(--accent-soft)", borderColor: "transparent" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontWeight: 700 }}>{status.ready ? "All band targets met" : `${status.gaps.length} gap${status.gaps.length === 1 ? "" : "s"} to target`}</div>
            <div className="small muted">Full mocks at target: {mockBands.length}/3 · {mocksPassed ? "readiness confirmed" : "keep running full mocks"}</div>
          </div>
          <div className="chip-row">
            {(["L", "R", "W", "S"] as Skill[]).map((s) => (
              <Badge key={s} tone={(bands[s] ?? 0) >= targets[s] ? "success" : "warn"}>
                {s} {bands[s] ?? 0}/{targets[s]}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-2">
        {(["L", "R", "W", "S"] as Skill[]).map((skill) => {
          const rows = [...attempts].filter((a) => a.skill === skill).reverse().slice(-14);
          const best = rows.reduce((max, a) => Math.max(max, a.grade?.band ?? a.band ?? 0), 0);
          return (
            <Card key={skill} className="rise">
              <div className="card-head">
                <div>
                  <div className="card-title">{SKILL_LABEL[skill]}</div>
                  <p className="card-sub">{rows.length} graded attempt{rows.length === 1 ? "" : "s"} · best {best || "—"}</p>
                </div>
                <Link href={`/practice/${PATH[skill]}`} className="btn btn-ghost btn-sm">Practice</Link>
              </div>
              {rows.length === 0 ? (
                <Empty>No graded {SKILL_LABEL[skill].toLowerCase()} attempts yet.</Empty>
              ) : (
                <>
                  <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 96 }}>
                    {rows.map((a) => {
                      const band = a.grade?.band ?? a.band ?? 0;
                      return (
                        <div key={a.id} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                          <span className="tiny mono muted">{band || ""}</span>
                          <div
                            title={`${a.prompt?.title ?? a.questionSet?.title ?? "Practice"} — ${band}`}
                            style={{
                              width: "100%",
                              height: Math.max(5, (band / 12) * 70),
                              borderRadius: 4,
                              background: band >= targets[skill] ? "var(--success)" : "var(--primary)",
                              opacity: 0.85,
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ marginTop: 12 }}>
                    <Meter value={Math.min(bands[skill] ?? 0, targets[skill])} max={targets[skill]} tone={(bands[skill] ?? 0) >= targets[skill] ? "ok" : "primary"} />
                    <div className="tiny muted" style={{ marginTop: 5 }}>Current {bands[skill] ?? 0} / target {targets[skill]}</div>
                  </div>
                </>
              )}
            </Card>
          );
        })}
      </div>

      <div className="grid grid-2">
        <Card className="rise">
          <div className="card-head">
            <div className="card-title">Issue lifecycle</div>
            <Badge tone={issues.some((i) => i.status === "RECURRING") ? "danger" : "neutral"}>
              {issues.filter((i) => i.status === "RECURRING").length} recurring
            </Badge>
          </div>
          {issues.length === 0 ? (
            <Empty>No issues logged yet.</Empty>
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {issues.map((i) => (
                <div key={i.id} style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 500 }}>{i.label}</div>
                    <div className="tiny muted">{i.skill} · {i.dimension} · seen {i.count}×</div>
                  </div>
                  <Badge tone={i.status === "FIXED" ? "success" : i.status === "RECURRING" ? "danger" : "warn"}>
                    {i.status.toLowerCase()}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="rise">
          <div className="card-head">
            <div className="card-title">Recent drills</div>
            <Badge tone="neutral">{drills.length}</Badge>
          </div>
          {drills.length === 0 ? (
            <Empty>Drills appear after your first graded attempt.</Empty>
          ) : (
            <div className="stack" style={{ gap: 10 }}>
              {drills.map((d) => (
                <div key={d.id}>
                  <div className="small" style={{ fontWeight: 500 }}>{d.instruction}</div>
                  <div className="tiny muted">{d.type} · {new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric" }).format(d.createdAt)}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="rise">
        <div className="card-head">
          <div className="card-title">Full mocks</div>
          <Badge tone={mocksPassed ? "success" : "neutral"}>{mockBands.length}/3 at target</Badge>
        </div>
        {fullMocks.length === 0 ? (
          <Empty>No full mocks yet. A full mock runs all four sections in order.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Completed</th>
                <th>Bands</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {fullMocks.map((m) => {
                const b = (m.result as { bands?: Record<Skill, number> } | null)?.bands;
                return (
                  <tr key={m.id}>
                    <td className="small muted">
                      {m.completedAt ? new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(m.completedAt) : "—"}
                    </td>
                    <td className="small mono">
                      L{b?.L ?? "—"} · R{b?.R ?? "—"} · W{b?.W ?? "—"} · S{b?.S ?? "—"}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <Link href={`/mock/${m.id}/results`} className="btn btn-ghost btn-sm">Results</Link>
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
