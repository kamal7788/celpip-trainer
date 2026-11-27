import type { Skill } from "@celpip/core";
import { prisma } from "@/lib/db";

export async function finishMockSection(attemptId: string): Promise<string | null> {
  const section = await prisma.mockSection.findUnique({ where: { attemptId } });
  if (!section || section.endedAt) return section?.mockSessionId ?? null;

  await prisma.mockSection.update({ where: { id: section.id }, data: { endedAt: new Date() } });

  const sections = await prisma.mockSection.findMany({
    where: { mockSessionId: section.mockSessionId },
    include: { attempt: { include: { grade: true } } },
  });
  if (!sections.every((s) => s.endedAt)) return section.mockSessionId;

  const bySkill: Record<Skill, number[]> = { L: [], R: [], W: [], S: [] };
  for (const s of sections) {
    const a = s.attempt;
    if (!a) continue;
    const band = a.grade?.band ?? a.band;
    if (typeof band === "number" && band > 0) bySkill[a.skill].push(band);
  }

  const bands = {
    L: bySkill.L[0] ?? 0,
    R: bySkill.R[0] ?? 0,
    W: bySkill.W.length ? Math.min(...bySkill.W) : 0,
    S: bySkill.S.length ? Math.round(bySkill.S.reduce((x, y) => x + y, 0) / bySkill.S.length) : 0,
  };

  await prisma.mockSession.update({
    where: { id: section.mockSessionId },
    data: {
      status: "COMPLETED",
      completedAt: new Date(),
      result: {
        bands,
        sections: sections.map((s) => ({
          seq: s.seq,
          skill: s.skill,
          label: s.label,
          band: s.attempt?.grade?.band ?? s.attempt?.band ?? null,
        })),
      },
    },
  });

  return section.mockSessionId;
}
