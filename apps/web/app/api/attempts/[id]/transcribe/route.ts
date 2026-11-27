import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: { code: "NO_KEY", message: "Add OPENAI_API_KEY to enable Whisper transcription." } },
      { status: 400 },
    );
  }
  const { id } = await params;

  const attempt = await prisma.attempt.findFirst({ where: { id, userId: user.id }, include: { speaking: true } });
  if (!attempt?.speaking) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Upload a recording first" } }, { status: 404 });
  }

  const root = process.env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads");
  const filePath = path.resolve(root, attempt.speaking.storageKey);
  if (!filePath.startsWith(path.resolve(root) + path.sep)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Invalid path" } }, { status: 403 });
  }
  const buffer = await readFile(filePath).catch(() => null);
  if (!buffer) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Recording file missing" } }, { status: 404 });

  const form = new FormData();
  form.append("file", new Blob([buffer], { type: attempt.speaking.mime }), `speaking.${attempt.speaking.storageKey.split(".").pop() ?? "webm"}`);
  form.append("model", process.env.STT_MODEL ?? "whisper-1");
  form.append("response_format", "json");

  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: form,
  });
  if (!res.ok) {
    console.error("Whisper failed:", res.status, (await res.text()).slice(0, 300));
    return NextResponse.json({ error: { code: "STT_FAILED", message: "Transcription failed. Type or dictate the transcript." } }, { status: 502 });
  }

  const json = (await res.json()) as { text?: string };
  const transcript = (json.text ?? "").trim();
  if (!transcript) {
    return NextResponse.json({ error: { code: "EMPTY", message: "No speech detected." } }, { status: 422 });
  }

  await prisma.speakingRecording.update({ where: { attemptId: attempt.id }, data: { transcript } });
  return NextResponse.json({ transcript });
}
