import { NextResponse } from "next/server";
import { UpdateProfileSchema, readiness } from "@celpip/core";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });

  const profile = await prisma.learnerProfile.findUnique({ where: { userId: user.id } });
  if (!profile) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Profile missing" } }, { status: 404 });

  const bands = profile.currentBands as Record<"L" | "R" | "W" | "S", number>;
  const targets = { L: profile.targetL, R: profile.targetR, W: profile.targetW, S: profile.targetS };

  return NextResponse.json({ profile, readiness: readiness(bands, targets) });
}

export async function PATCH(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required" } }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = UpdateProfileSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: { code: "INVALID", message: "Invalid targets" } }, { status: 400 });

  const profile = await prisma.learnerProfile.update({
    where: { userId: user.id },
    data: parsed.data,
  });

  return NextResponse.json({ profile });
}
