import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

const PATH: Record<string, string> = { L: "listening", R: "reading", W: "writing", S: "speaking" };

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
  const { id } = await params;

  const session = await prisma.mockSession.findFirst({
    where: { id, userId: user.id },
    include: { sections: { orderBy: { seq: "asc" } } },
  });
  if (!session) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Mock not found" } }, { status: 404 });
  if (session.status !== "IN_PROGRESS") {
    return NextResponse.json({ error: { code: "DONE", message: "Mock already completed" } }, { status: 409 });
  }

  const next = session.sections.find((s) => !s.attemptId);
  if (!next) return NextResponse.json({ done: true, id: session.id });

  const blocked = session.sections.find((s) => s.seq < next.seq && !s.endedAt);
  if (blocked) {
    return NextResponse.json(
      { error: { code: "ORDER", message: `Finish "${blocked.label}" before starting the next section.` } },
      { status: 409 },
    );
  }

  const attempt = await prisma.attempt.create({
    data: {
      userId: user.id,
      skill: next.skill,
      mode: "MOCK",
      status: "DRAFT",
      promptId: next.promptId,
      questionSetId: next.questionSetId,
      mockSessionId: session.id,
    },
  });

  await prisma.mockSection.update({
    where: { id: next.id },
    data: { attemptId: attempt.id, startedAt: new Date() },
  });

  return NextResponse.json({
    id: session.id,
    attemptId: attempt.id,
    href: `/practice/${PATH[next.skill]}/${attempt.id}`,
  });
}
