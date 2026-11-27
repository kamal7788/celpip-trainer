import type { Skill } from "./types";

export const TARGETS: Record<Skill, number> = { L: 10, R: 10, W: 12, S: 10 };

const LISTENING_BANDS: [number, number][] = [
  [35 / 38, 10],
  [33 / 38, 9],
  [30 / 38, 8],
  [27 / 38, 7],
];

const READING_BANDS: [number, number][] = [
  [33 / 38, 10],
  [31 / 38, 9],
  [28 / 38, 8],
  [24 / 38, 7],
];

export function bandFromRaw(skill: "L" | "R", correct: number, total = 38): number {
  if (total <= 0) return 0;
  const ratio = correct / total;
  const table = skill === "L" ? LISTENING_BANDS : READING_BANDS;
  for (const [threshold, band] of table) {
    if (ratio >= threshold) return band;
  }
  return 6;
}

export interface Readiness {
  ready: boolean;
  met: Skill[];
  gaps: { skill: Skill; current: number; target: number }[];
}

export function readiness(bands: Record<Skill, number>, targets: Record<Skill, number> = TARGETS): Readiness {
  const skills: Skill[] = ["L", "R", "W", "S"];
  const met = skills.filter((s) => (bands[s] ?? 0) >= targets[s]);
  const gaps = skills
    .filter((s) => (bands[s] ?? 0) < targets[s])
    .map((s) => ({ skill: s, current: bands[s] ?? 0, target: targets[s] }));
  return { ready: gaps.length === 0, met, gaps };
}

export function mockReady(recentMocks: { bands: Record<Skill, number> }[], targets = TARGETS): boolean {
  if (recentMocks.length < 3) return false;
  return recentMocks.slice(-3).every((m) =>
    (["L", "R", "W", "S"] as Skill[]).every((s) => (m.bands[s] ?? 0) >= targets[s]),
  );
}
