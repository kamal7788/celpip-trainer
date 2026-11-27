import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Badge, PageHead } from "@/components/ui";
import { MockRunner } from "@/components/mock-runner";

export const dynamic = "force-dynamic";

const PATH: Record<string, string> = { L: "listening", R: "reading", W: "writing", S: "speaking" };

export default async function MockRunPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = (await requirePageUser()).id;
  const { id } = await params;

  const mock = await prisma.mockSession.findFirst({
    where: { id, userId },
    include: {
      sections: {
        orderBy: { seq: "asc" },
        include: { attempt: { include: { grade: { select: { band: true } } } } },
      },
    },
  });
  if (!mock) notFound();
  if (mock.status === "COMPLETED") redirect(`/mock/${mock.id}/results`);

  const type = (mock.config as { type?: string } | null)?.type ?? "full";

  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead
        eyebrow={`Mock · ${type === "full" ? "Full test" : `${type} section`}`}
        title="Section runner"
        sub="Sections must be completed in order. Each attempt is graded before the next section unlocks."
        actions={<Link href="/mock" className="btn btn-ghost">All mocks</Link>}
      />
      <div className="chip-row">
        <Badge tone="warn">In progress</Badge>
        <Badge tone="neutral">{mock.sections.length} sections</Badge>
      </div>
      <MockRunner
        sessionId={mock.id}
        sections={mock.sections.map((s) => ({
          id: s.id,
          seq: s.seq,
          skill: s.skill,
          label: s.label,
          startedAt: s.startedAt?.toISOString() ?? null,
          endedAt: s.endedAt?.toISOString() ?? null,
          attemptId: s.attemptId,
          band: s.attempt?.grade?.band ?? s.attempt?.band ?? null,
          href: s.attemptId ? `/practice/${PATH[s.skill]}/${s.attemptId}` : null,
        }))}
      />
    </div>
  );
}
