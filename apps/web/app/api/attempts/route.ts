import { NextResponse } from "next/server";
import { StartAttemptSchema } from "@celpip/core";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = StartAttemptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "INVALID", message: "promptId or questionSetId required" } }, { status: 400 });
  }

  if (parsed.data.promptId) {
    const prompt = await prisma.prompt.findFirst({
      where: { id: parsed.data.promptId, active: true },
    });
    if (!prompt) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Prompt not found" } }, { status: 404 });
    if (prompt.skill !== "W" && prompt.skill !== "S") {
      return NextResponse.json({ error: { code: "INVALID", message: "Prompt skill not practiceable" } }, { status: 400 });
    }

    const attempt = await prisma.attempt.create({
      data: { userId: user.id, promptId: prompt.id, skill: prompt.skill, mode: "PRACTICE", status: "DRAFT" },
    });
    return NextResponse.json({ id: attempt.id, skill: attempt.skill }, { status: 201 });
  }

  const set = await prisma.questionSet.findFirst({
    where: { id: parsed.data.questionSetId, active: true },
  });
  if (!set) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Question set not found" } }, { status: 404 });

  const attempt = await prisma.attempt.create({
    data: { userId: user.id, questionSetId: set.id, skill: set.skill, mode: "PRACTICE", status: "DRAFT" },
  });
  return NextResponse.json({ id: attempt.id, skill: attempt.skill }, { status: 201 });
}

export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });

  const url = new URL(req.url);
  const skill = url.searchParams.get("skill");
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") ?? 20)));

  const attempts = await prisma.attempt.findMany({
    where: { userId: user.id, ...(skill ? { skill: skill as "L" | "R" | "W" | "S" } : {}) },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      prompt: { select: { title: true, taskType: true } },
      questionSet: { select: { title: true, taskType: true } },
      grade: { select: { band: true } },
    },
  });

  return NextResponse.json({
    attempts: attempts.map((a) => ({
      id: a.id,
      skill: a.skill,
      status: a.status,
      band: a.grade?.band ?? a.band,
      createdAt: a.createdAt,
      prompt: a.prompt?.title ?? a.questionSet?.title ?? "Practice",
      taskType: a.prompt?.taskType ?? a.questionSet?.taskType ?? "",
    })),
  });
}
