import { describe, expect, it } from "vitest";
import {
  analyzeWriting,
  bandFromRaw,
  heuristicBand,
  mockReady,
  readiness,
  weightedBand,
} from "../src/index";

const GOOD_EMAIL = `Dear Ms. Chen,

I am writing to report a persistent noise issue in unit 402 that has affected my family for the past three weeks. The construction work begins at seven o'clock every morning, including Saturdays, and the drilling continues until late afternoon. Consequently, my children are unable to sleep, and their school performance has declined.

Moreover, the situation has caused considerable stress in our household. My youngest daughter now wakes up crying before six o'clock, and my husband has started working from a nearby cafe because he cannot concentrate at home. As a result, we have also incurred additional expenses for childcare and meals outside the home.

I would appreciate it if you could take two specific actions. First, please contact the contractor and request that noisy work begin no earlier than nine o'clock on weekends. In addition, kindly post a notice in the lobby explaining the revised schedule to all residents.

I look forward to hearing from you by Friday, November 29. Thank you for your prompt attention to this matter.

Sincerely,
Maria Lopez`;

const META = {
  tone: "formal" as const,
  bullets: ["Describe the noise", "Explain the impact", "Request two actions"],
  bulletKeywords: [
    ["noise", "construction"],
    ["children", "sleep", "school"],
    ["contractor", "notice", "Friday"],
  ],
};

describe("analyzeWriting", () => {
  it("gives W12 to a clean, complete email", () => {
    const a = analyzeWriting(GOOD_EMAIL, META);
    expect(a.wordCount).toBeGreaterThanOrEqual(150);
    expect(a.wordCount).toBeLessThanOrEqual(200);
    expect(a.cap).toBe(12);
    expect(a.checks.every((c) => c.passed)).toBe(true);
    expect(a.dims.delivery).toBe(12);
    expect(heuristicBand(a)).toBe(12);
  });

  it("caps short responses and flags tone + bullets", () => {
    const a = analyzeWriting("Hi, fix the noise now.", META);
    expect(a.cap).toBeLessThanOrEqual(7);
    expect(a.checks.find((c) => c.code === "W_WORDS")?.passed).toBe(false);
    expect(a.checks.find((c) => c.code === "W_TONE")?.passed).toBe(false);
    expect(a.checks.find((c) => c.code === "W_BULLETS")?.passed).toBe(false);
    expect(heuristicBand(a)).toBeLessThanOrEqual(7);
  });

  it("caps at 11 for vague vocabulary", () => {
    const text = GOOD_EMAIL.replace("considerable stress", "a lot of very bad stress");
    const a = analyzeWriting(text, META);
    expect(a.bannedVague.length).toBeGreaterThan(0);
    expect(a.cap).toBeLessThanOrEqual(11);
    expect(a.dims.vocab).toBeLessThan(12);
  });

  it("caps at 11 for mechanics errors", () => {
    const text = GOOD_EMAIL.replace("Dear Ms. Chen,", "Dear  Ms. Chen,");
    const a = analyzeWriting(text, META);
    expect(a.mechanics).toContain("Double spaces");
    expect(a.cap).toBeLessThanOrEqual(11);
    expect(a.dims.delivery).toBeLessThan(12);
  });

  it("caps at 11 when paragraphing is missing", () => {
    const text = GOOD_EMAIL.replace(/\n\s*\n/g, " ");
    const a = analyzeWriting(text, META);
    expect(a.paragraphCount).toBeLessThan(3);
    expect(a.cap).toBeLessThanOrEqual(11);
  });
});

describe("band mapping", () => {
  it("maps listening raw scores", () => {
    expect(bandFromRaw("L", 38)).toBe(10);
    expect(bandFromRaw("L", 35)).toBe(10);
    expect(bandFromRaw("L", 33)).toBe(9);
    expect(bandFromRaw("L", 30)).toBe(8);
  });

  it("maps reading raw scores", () => {
    expect(bandFromRaw("R", 33)).toBe(10);
    expect(bandFromRaw("R", 31)).toBe(9);
    expect(bandFromRaw("R", 28)).toBe(8);
  });

  it("weights dimensions", () => {
    expect(weightedBand({ content: 12, vocab: 12, delivery: 12, task: 12 })).toBe(12);
    expect(weightedBand({ content: 8, vocab: 8, delivery: 8, task: 8 })).toBe(8);
  });
});

describe("readiness", () => {
  it("requires every section at target", () => {
    expect(readiness({ L: 10, R: 10, W: 12, S: 10 }).ready).toBe(true);
    const gap = readiness({ L: 10, R: 10, W: 11, S: 10 });
    expect(gap.ready).toBe(false);
    expect(gap.gaps[0]?.skill).toBe("W");
  });

  it("requires three consecutive full mocks", () => {
    const pass = { bands: { L: 10, R: 10, W: 12, S: 10 } };
    expect(mockReady([pass, pass, pass])).toBe(true);
    expect(mockReady([pass, pass])).toBe(false);
    expect(mockReady([pass, pass, { bands: { L: 10, R: 10, W: 11, S: 10 } }])).toBe(false);
  });
});
