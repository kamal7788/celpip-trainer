import { NextResponse } from "next/server";
import { StartMockSchema } from "@celpip/core";
import type { Skill } from "@celpip/core";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

interface PlanSection {
  skill: Skill;
  label: string;
  promptId?: string;
  questionSetId?: string;
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });

  const parsed = StartMockSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: { code: "INVALID", message: "type required" } }, { status: 400 });

  const type = parsed.data.type;
  const want = (skill: Skill) => type === "full" || type === skill;
  const plan: PlanSection[] = [];

  if (want("L")) {
    const set = await prisma.questionSet.findFirst({ where: { skill: "L", active: true }, orderBy: { createdAt: "asc" } });
    if (set) plan.push({ skill: "L", label: `Listening · ${set.title}`, questionSetId: set.id });
  }
  if (want("R")) {
    const set = await prisma.questionSet.findFirst({ where: { skill: "R", active: true }, orderBy: { createdAt: "asc" } });
    if (set) plan.push({ skill: "R", label: `Reading · ${set.title}`, questionSetId: set.id });
  }
  if (want("W")) {
    const prompts = await prisma.prompt.findMany({
      where: { skill: "W", active: true, taskType: { in: ["T1", "T2"] } },
      orderBy: [{ taskType: "asc" }, { createdAt: "asc" }],
    });
    for (const taskType of ["T1", "T2"] as const) {
      const p = prompts.find((x) => x.taskType === taskType);
      if (p) plan.push({ skill: "W", label: `Writing ${taskType} · ${p.title}`, promptId: p.id });
    }
  }
  if (want("S")) {
    const prompts = await prisma.prompt.findMany({
      where: { skill: "S", active: true },
      orderBy: { taskType: "asc" },
    });
    for (const p of prompts) plan.push({ skill: "S", label: `${p.taskType} · ${p.title}`, promptId: p.id });
  }

  if (plan.length === 0) {
    return NextResponse.json({ error: { code: "NO_CONTENT", message: "No active content for that section" } }, { status: 400 });
  }

  const session = await prisma.mockSession.create({
    data: {
      userId: user.id,
      config: { type },
      sections: {
        create: plan.map((p, i) => ({
          skill: p.skill,
          seq: i + 1,
          label: p.label,
          promptId: p.promptId ?? null,
          questionSetId: p.questionSetId ?? null,
        })),
      },
    },
  });

  return NextResponse.json({ id: session.id }, { status: 201 });
}
