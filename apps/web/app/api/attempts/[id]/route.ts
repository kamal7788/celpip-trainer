import { NextResponse } from "next/server";
import { SaveDraftSchema } from "@celpip/core";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

function countWords(text: string): number {
  return (text.trim().match(/\S+/g) ?? []).length;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
  const { id } = await params;

  const attempt = await prisma.attempt.findFirst({
    where: { id, userId: user.id },
    include: { prompt: true, writing: true, grade: true },
  });
  if (!attempt) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Attempt not found" } }, { status: 404 });

  return NextResponse.json({ attempt });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
  const { id } = await params;

  const body = await req.json().catch(() => null);
  const parsed = SaveDraftSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: { code: "INVALID", message: "text required" } }, { status: 400 });

  const attempt = await prisma.attempt.findFirst({ where: { id, userId: user.id } });
  if (!attempt) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Attempt not found" } }, { status: 404 });
  if (attempt.status !== "DRAFT") {
    return NextResponse.json({ error: { code: "LOCKED", message: "Attempt already submitted" } }, { status: 409 });
  }

  await prisma.writingResponse.upsert({
    where: { attemptId: id },
    update: { text: parsed.data.text, wordCount: countWords(parsed.data.text) },
    create: { attemptId: id, text: parsed.data.text, wordCount: countWords(parsed.data.text) },
  });

  return NextResponse.json({ savedAt: new Date().toISOString(), wordCount: countWords(parsed.data.text) });
}
