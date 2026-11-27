import { NextResponse } from "next/server";
import { SubmitSpeakingSchema } from "@celpip/core";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { gradeSpeakingAttempt } from "@/lib/speaking-grading";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
  const { id } = await params;

  const parsed = SubmitSpeakingSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "INVALID", message: "Transcript is too short" } }, { status: 400 });
  }

  const attempt = await prisma.attempt.findFirst({ where: { id, userId: user.id } });
  if (!attempt) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Attempt not found" } }, { status: 404 });
  if (attempt.status !== "DRAFT") {
    return NextResponse.json({ error: { code: "LOCKED", message: "Attempt already submitted" } }, { status: 409 });
  }

  try {
    const grade = await gradeSpeakingAttempt({ userId: user.id, attemptId: id, transcript: parsed.data.transcript });
    return NextResponse.json({ grade });
  } catch (err) {
    console.error("Speaking grading failed:", err);
    return NextResponse.json(
      { error: { code: "GRADE_FAILED", message: "Grading failed. Your recording is saved; retry." } },
      { status: 500 },
    );
  }
}
