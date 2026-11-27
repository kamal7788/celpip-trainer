import { NextResponse } from "next/server";
import { SubmitWritingSchema } from "@celpip/core";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { gradeWritingAttempt } from "@/lib/grading";
import { finishMockSection } from "@/lib/mock";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
  const { id } = await params;

  const body = await req.json().catch(() => null);
  const parsed = SubmitWritingSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: { code: "INVALID", message: "text required" } }, { status: 400 });

  const attempt = await prisma.attempt.findFirst({ where: { id, userId: user.id } });
  if (!attempt) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Attempt not found" } }, { status: 404 });
  if (attempt.status !== "DRAFT") {
    return NextResponse.json({ error: { code: "LOCKED", message: "Attempt already submitted" } }, { status: 409 });
  }

  try {
    const grade = await gradeWritingAttempt({ userId: user.id, attemptId: id, text: parsed.data.text });
    await finishMockSection(id);
    return NextResponse.json({ grade });
  } catch (err) {
    console.error("Grading failed:", err);
    return NextResponse.json(
      { error: { code: "GRADE_FAILED", message: "Grading failed. Your text is saved; retry." } },
      { status: 500 },
    );
  }
}
