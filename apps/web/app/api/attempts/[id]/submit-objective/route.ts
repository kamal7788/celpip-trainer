import { NextResponse } from "next/server";
import { bandFromRaw, SubmitObjectiveSchema } from "@celpip/core";
import type { Skill } from "@celpip/core";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { finishMockSection } from "@/lib/mock";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
  const { id } = await params;

  const parsed = SubmitObjectiveSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: { code: "INVALID", message: "answers required" } }, { status: 400 });

  const attempt = await prisma.attempt.findFirst({
    where: { id, userId: user.id },
    include: { questionSet: { include: { questions: true } } },
  });
  if (!attempt || !attempt.questionSet) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Attempt not found" } }, { status: 404 });
  }
  if (attempt.status !== "DRAFT") {
    return NextResponse.json({ error: { code: "LOCKED", message: "Attempt already submitted" } }, { status: 409 });
  }

  const questions = attempt.questionSet.questions;
  const byId = new Map(questions.map((q) => [q.id, q]));
  const scored = parsed.data.answers
    .map((a) => {
      const q = byId.get(a.questionKey);
      return q ? { question: q, selected: a.selected, correct: a.selected === q.answer } : null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const correct = scored.filter((s) => s.correct).length;
  const total = questions.length;
  const band = bandFromRaw(attempt.skill as "L" | "R", correct, total);
  const submittedAt = new Date();
  const durationSec = Math.max(0, Math.round((submittedAt.getTime() - attempt.startedAt.getTime()) / 1000));

  await prisma.$transaction(async (tx) => {
    for (const s of scored) {
      await tx.attemptAnswer.upsert({
        where: { attemptId_questionKey: { attemptId: attempt.id, questionKey: s.question.id } },
        update: { selected: s.selected, correct: s.correct },
        create: { attemptId: attempt.id, questionKey: s.question.id, selected: s.selected, correct: s.correct },
      });
    }
    await tx.attempt.update({
      where: { id: attempt.id },
      data: { status: "GRADED", band, submittedAt, durationSec, detail: { correct, total } },
    });

    const profile = await tx.learnerProfile.findUnique({ where: { userId: user.id } });
    const bands = (profile?.currentBands as Record<string, number> | null) ?? { L: 0, R: 0, W: 0, S: 0 };
    const skill = attempt.skill as Skill;
    const previous = bands[skill] ?? 0;
    bands[skill] = previous > 0 ? Math.round(previous * 0.4 + band * 0.6) : band;
    await tx.learnerProfile.upsert({
      where: { userId: user.id },
      update: { currentBands: bands },
      create: { userId: user.id, currentBands: bands },
    });

    if (correct < total) {
      await tx.drill.create({
        data: {
          userId: user.id,
          attemptId: attempt.id,
          type: "REVIEW",
          instruction: `Review the ${total - correct} missed question${total - correct === 1 ? "" : "s"} and retry "${attempt.questionSet!.title}" without notes.`,
        },
      });
    }

    await tx.event.create({
      data: { userId: user.id, type: "objective.graded", payload: { attemptId: attempt.id, skill, correct, total, band } },
    });
  });

  await finishMockSection(attempt.id);

  return NextResponse.json({ band, correct, total });
}
