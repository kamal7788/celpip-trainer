import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Badge, Card, Empty, PageHead } from "@/components/ui";
import { MockStart } from "@/components/mock-start";

export const dynamic = "force-dynamic";

export default async function MockPage() {
  const userId = (await requirePageUser()).id;

  const mocks = await prisma.mockSession.findMany({
    where: { userId },
    orderBy: { startedAt: "desc" },
    take: 10,
    include: { _count: { select: { sections: true } } },
  });

  return (
    <div className="stack" style={{ gap: 20 }}>
      <PageHead
        eyebrow="Mock test"
        title="Run the full sequence"
        sub="Listening → Reading → Writing → Speaking. Sections run in order, timers start on the server, and refresh resumes."
      />

      <div className="grid grid-2">
        <Card className="rise">
          <div className="card-head">
            <div>
              <div className="card-title">Full mock</div>
              <p className="card-sub">All four sections · writing T1 + T2 · all eight speaking tasks</p>
            </div>
            <Badge tone="primary">Exam mode</Badge>
          </div>
          <p className="small muted" style={{ marginTop: 0 }}>
            Readiness counts only full mocks. Three consecutive full mocks at or above target, with Writing exactly 12.
          </p>
          <MockStart type="full" label="Start full mock" primary />
        </Card>

        <Card className="rise">
          <div className="card-head">
            <div>
              <div className="card-title">Section mock</div>
              <p className="card-sub">Practice one skill under mock rules</p>
            </div>
          </div>
          <div className="chip-row">
            <MockStart type="L" label="Listening" />
            <MockStart type="R" label="Reading" />
            <MockStart type="W" label="Writing" />
            <MockStart type="S" label="Speaking" />
          </div>
        </Card>
      </div>

      <Card className="rise">
        <div className="card-title" style={{ marginBottom: 10 }}>Recent mocks</div>
        {mocks.length === 0 ? (
          <Empty>No mocks yet. Start with a section mock, then attempt the full sequence.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Started</th>
                <th>Type</th>
                <th>Sections</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {mocks.map((m) => (
                <tr key={m.id}>
                  <td className="small muted">
                    {new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(m.startedAt)}
                  </td>
                  <td>
                    <Badge tone="neutral">{(m.config as { type?: string } | null)?.type ?? "full"}</Badge>
                  </td>
                  <td className="small mono">{m._count.sections}</td>
                  <td>
                    <Badge tone={m.status === "COMPLETED" ? "success" : "warn"}>{m.status.toLowerCase()}</Badge>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <Link href={m.status === "COMPLETED" ? `/mock/${m.id}/results` : `/mock/${m.id}`} className="btn btn-ghost btn-sm">
                      {m.status === "COMPLETED" ? "Results" : "Resume"}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
