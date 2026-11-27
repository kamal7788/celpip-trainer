import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });

  const url = new URL(req.url);
  const skill = url.searchParams.get("skill") ?? "W";
  const taskType = url.searchParams.get("taskType");

  const prompts = await prisma.prompt.findMany({
    where: { skill: skill as "W", active: true, ...(taskType ? { taskType } : {}) },
    orderBy: [{ taskType: "asc" }, { difficulty: "asc" }],
  });

  return NextResponse.json({ prompts });
}
