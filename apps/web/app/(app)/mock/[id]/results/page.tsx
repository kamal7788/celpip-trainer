import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Badge, Card, Meter, PageHead } from "@/components/ui";
import type { Skill } from "@celpip/core";

export const dynamic = "force-dynamic";

const LABEL: Record<Skill, string> = { L: "Listening", R: "Reading", W: "Writing", S: "Speaking" };
const PATH: Record<Skill, string> = { L: "listening", R: "reading", W: "writing", S: "speaking" };

export default async function MockResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = (await requirePageUser()).id;
  const { id } = await params;

  const [mock, profile] = await Promise.all([
    prisma.mockSession.findFirst({
      where: { id, userId },
      include: {
        sections: {
          orderBy: { seq: "asc" },
          include: { attempt: { include: { grade: { select: { band: true } } } } },
        },
      },
    }),
    prisma.learnerProfile.findUnique({ where: { userId } }),
  ]);
  if (!mock) notFound();

  const result = mock.result as { bands?: Record<Skill, number> } | null;
  const bands = result?.bands ?? { L: 0, R: 0, W: 0, S: 0 };
  const targets = {
    L: profile?.targetL ?? 10,
    R: profile?.targetR ?? 10,
    W: profile?.targetW ?? 12,
    S: profile?.targetS ?? 10,
  };

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead
        eyebrow="Mock results"
        title="Four bands, one run"
        sub={`Completed ${mock.completedAt ? new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeStyle: "short" }).format(mock.completedAt) : "—"}`}
        actions={
          <>
            <Link href="/mock" className="btn btn-primary">Start another</Link>
            <Link href="/dashboard" className="btn btn-ghost">Dashboard</Link>
          </>
        }
      />

      <div className="grid grid-4">
        {(["L", "R", "W", "S"] as Skill[]).map((s) => {
          const band = bands[s] ?? 0;
          const met = band >= targets[s];
          return (
            <Card key={s}>
              <div className="card-head" style={{ marginBottom: 10 }}>
                <span className="card-title">{LABEL[s]}</span>
                <Badge tone={met ? "success" : "warn"}>{met ? "On target" : `Target ${targets[s]}`}</Badge>
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 12 }}>
                <span className="band-num">{band || "—"}</span>
                <span className="band-target">/ {targets[s]}</span>
              </div>
              <Meter value={Math.min(band, targets[s])} max={targets[s]} tone={met ? "ok" : "primary"} />
            </Card>
          );
        })}
      </div>

      <Card>
        <div className="card-title" style={{ marginBottom: 10 }}>Section breakdown</div>
        <table className="table">
          <thead>
            <tr>
              <th>#</th>
              <th>Section</th>
              <th>Band</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {mock.sections.map((s) => (
              <tr key={s.id}>
                <td className="small mono">{s.seq}</td>
                <td>{s.label}</td>
                <td>
                  <Badge tone="neutral">{s.attempt?.grade?.band ?? s.attempt?.band ?? "—"}</Badge>
                </td>
                <td style={{ textAlign: "right" }}>
                  {s.attemptId ? (
                    <Link href={`/practice/${PATH[s.skill]}/${s.attemptId}`} className="btn btn-ghost btn-sm">Review</Link>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
