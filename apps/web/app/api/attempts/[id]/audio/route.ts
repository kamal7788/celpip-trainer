import { NextResponse } from "next/server";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

const MAX_BYTES = 20 * 1024 * 1024;
const EXT: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
};

function uploadRoot() {
  return process.env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads");
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
  const { id } = await params;

  const attempt = await prisma.attempt.findFirst({ where: { id, userId: user.id }, include: { speaking: true } });
  if (!attempt || attempt.skill !== "S") {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Speaking attempt not found" } }, { status: 404 });
  }
  if (attempt.status !== "DRAFT") {
    return NextResponse.json({ error: { code: "LOCKED", message: "Attempt already submitted" } }, { status: 409 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("audio");
  const durationSec = Number(form?.get("durationSec") ?? 0);
  if (!(file instanceof File)) {
    return NextResponse.json({ error: { code: "INVALID", message: "audio file required" } }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: { code: "TOO_LARGE", message: "Recording exceeds 20 MB" } }, { status: 413 });
  }
  if (!Number.isFinite(durationSec) || durationSec < 1 || durationSec > 180) {
    return NextResponse.json({ error: { code: "INVALID", message: "durationSec must be 1-180" } }, { status: 400 });
  }

  const mime = file.type || "audio/webm";
  const ext = EXT[mime] ?? "webm";
  const key = `speaking/${attempt.id}.${ext}`;
  const root = uploadRoot();
  const target = path.join(root, key);

  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, Buffer.from(await file.arrayBuffer()));

  if (attempt.speaking && attempt.speaking.storageKey !== key) {
    await unlink(path.join(root, attempt.speaking.storageKey)).catch(() => null);
  }

  await prisma.speakingRecording.upsert({
    where: { attemptId: attempt.id },
    update: { storageKey: key, mime, durationSec: Math.round(durationSec), sizeBytes: file.size },
    create: {
      attemptId: attempt.id,
      storageKey: key,
      mime,
      durationSec: Math.round(durationSec),
      sizeBytes: file.size,
    },
  });

  return NextResponse.json({ ok: true, durationSec: Math.round(durationSec), sizeBytes: file.size });
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });
  const { id } = await params;

  const attempt = await prisma.attempt.findFirst({ where: { id, userId: user.id }, include: { speaking: true } });
  if (!attempt?.speaking) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Recording not found" } }, { status: 404 });
  }

  const root = uploadRoot();
  const filePath = path.resolve(root, attempt.speaking.storageKey);
  if (!filePath.startsWith(path.resolve(root) + path.sep)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Invalid path" } }, { status: 403 });
  }

  const buffer = await readFile(filePath).catch(() => null);
  if (!buffer) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Recording file missing" } }, { status: 404 });

  return new Response(buffer, {
    headers: {
      "Content-Type": attempt.speaking.mime,
      "Content-Length": String(buffer.byteLength),
      "Cache-Control": "private, max-age=3600",
    },
  });
}
