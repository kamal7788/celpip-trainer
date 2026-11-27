import { describe, expect, it } from "vitest";
import { analyzeSpeaking, speakingBand } from "../src/speaking";

const GOOD = `I would recommend that you start with a small plan. First, make a list of the tasks you must finish this week. For example, you could study for thirty minutes every evening after dinner. Moreover, you should ask a friend to check your progress on Friday. However, do not try to change everything at once. As a result, you will build a habit that lasts. Finally, review your notes and adjust the schedule when something is not working.`;

const meta = {
  targetSec: 60,
  actualSec: 58,
  bullets: ["Give advice", "Give reasons"],
  bulletKeywords: [["recommend", "advice"], ["because", "reason", "result"]],
};

describe("speaking analysis", () => {
  it("scores a clear, long answer", () => {
    const a = analyzeSpeaking(GOOD, meta);
    expect(a.wordCount).toBeGreaterThan(70);
    expect(a.checks.every((c) => c.passed)).toBe(true);
    expect(speakingBand(a)).toBeGreaterThanOrEqual(10);
  });

  it("caps empty answers", () => {
    const a = analyzeSpeaking("", meta);
    expect(a.checks.every((c) => !c.passed)).toBe(true);
    expect(a.cap).toBe(6);
    expect(speakingBand(a)).toBeLessThanOrEqual(6);
  });

  it("caps very short answers", () => {
    const a = analyzeSpeaking("I think you should study more.", meta);
    expect(a.cap).toBeLessThanOrEqual(8);
    expect(speakingBand(a)).toBeLessThanOrEqual(8);
  });

  it("penalises fillers", () => {
    const messy = "Um, you know, I mean, basically I think, uh, we should, like, study, um, more, you know.";
    const a = analyzeSpeaking(messy, { targetSec: 60, actualSec: 20 });
    expect(a.fillerCount).toBeGreaterThan(3);
    expect(a.checks.find((c) => c.code === "S_FILLERS")?.passed).toBe(false);
  });
});
