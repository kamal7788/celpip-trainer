import type { Dim, WritingCheck } from "./types";
import { CONNECTORS } from "./writing";

export interface SpeakingMeta {
  targetSec: number;
  actualSec?: number;
  bullets?: string[];
  bulletKeywords?: string[][];
}

export interface SpeakingAnalysis {
  wordCount: number;
  wordsPerMinute: number;
  fillerCount: number;
  fillers: string[];
  connectors: string[];
  uniqueWordRatio: number;
  sentenceCount: number;
  avgSentenceLength: number;
  repeatedOpeners: string[];
  missingPoints: string[];
  checks: WritingCheck[];
  dims: Record<Dim, number>;
  cap: number;
}

const FILLERS = [
  "um",
  "uh",
  "er",
  "ah",
  "you know",
  "i mean",
  "sort of",
  "kind of",
  "basically",
  "actually",
  "literally",
  "right\\?",
];

function words(text: string): string[] {
  return text.trim().match(/\S+/g) ?? [];
}

function sentences(text: string): string[] {
  return text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function clamp(n: number): number {
  return Math.max(4, Math.min(12, Math.round(n)));
}

export function analyzeSpeaking(transcript: string, meta: SpeakingMeta): SpeakingAnalysis {
  const allWords = words(transcript);
  const wordCount = allWords.length;
  const actualSec = Math.max(1, meta.actualSec ?? meta.targetSec);
  const wordsPerMinute = Math.round((wordCount / actualSec) * 60);

  const lower = transcript.toLowerCase();
  const fillers = FILLERS.filter((f) => new RegExp(`\\b${f}\\b`, "i").test(lower)).map((f) =>
    f.replace("\\?", "?"),
  );
  const fillerCount = FILLERS.reduce((sum, f) => {
    const matches = lower.match(new RegExp(`\\b${f}\\b`, "gi"));
    return sum + (matches?.length ?? 0);
  }, 0);

  const connectors = CONNECTORS.filter((c) => lower.includes(c));
  const contentWords = allWords.map((w) => w.toLowerCase().replace(/[^a-z']/g, "")).filter((w) => w.length > 2);
  const uniqueWordRatio = contentWords.length === 0 ? 0 : new Set(contentWords).size / contentWords.length;

  const sentenceList = sentences(transcript);
  const sentenceCount = sentenceList.length;
  const avgSentenceLength = sentenceCount === 0 ? 0 : Math.round(wordCount / sentenceCount);

  const openers = sentenceList.map((s) => (s.match(/^\S+/) ?? [""])[0].toLowerCase()).filter(Boolean);
  const repeatedOpeners = [...new Set(openers.filter((o, i) => openers.indexOf(o) !== i))];

  const bullets = meta.bullets ?? [];
  const keywordSets = meta.bulletKeywords ?? [];
  const missingPoints = bullets.filter((_, i) => {
    const keys = keywordSets[i] ?? [];
    return keys.length > 0 && !keys.some((k) => lower.includes(k.toLowerCase()));
  });

  const hasText = wordCount > 0;
  const minWords = Math.max(20, Math.round(meta.targetSec * 1.3));
  const short = wordCount < minWords;
  const veryShort = wordCount < minWords * 0.7;
  const fillerRate = wordCount === 0 ? 0 : fillerCount / wordCount;
  const tooManyFillers = fillerRate > 0.03 || fillerCount > 4;
  const heavyFillers = fillerRate > 0.06 || fillerCount > 8;

  const checks: WritingCheck[] = [
    {
      code: "S_LENGTH",
      label: `At least ${minWords} words for ${meta.targetSec}s`,
      passed: hasText && !short,
      evidence: `${wordCount} words · ${wordsPerMinute} wpm`,
      dimension: "task",
    },
    {
      code: "S_FILLERS",
      label: "Fewer than 5 filler words",
      passed: hasText && !tooManyFillers,
      evidence: fillers.length ? fillers.join(", ") : "none",
      dimension: "delivery",
    },
    {
      code: "S_CONNECTORS",
      label: "2+ linking phrases",
      passed: hasText && connectors.length >= 2,
      evidence: connectors.join(", ") || "none",
      dimension: "delivery",
    },
    {
      code: "S_VARIETY",
      label: "Varied vocabulary",
      passed: hasText && uniqueWordRatio >= 0.4,
      evidence: `${Math.round(uniqueWordRatio * 100)}% unique content words`,
      dimension: "vocab",
    },
    {
      code: "S_CONTENT",
      label: "All task points covered",
      passed: hasText && missingPoints.length === 0,
      evidence: missingPoints.join("; ") || "all covered",
      dimension: "content",
    },
  ];

  let content = 12 - missingPoints.length * 2 - (short ? 2 : 0) - (uniqueWordRatio < 0.35 ? 1 : 0);
  let vocab = 12 - Math.min(4, fillerCount) - (uniqueWordRatio < 0.35 ? 2 : 0) - (connectors.length < 2 ? 1 : 0);
  let delivery = 12 - Math.min(4, fillerCount) - (avgSentenceLength > 28 ? 1 : 0) - (repeatedOpeners.length > 2 ? 1 : 0);
  let task = 12 - missingPoints.length * 2 - (short ? 2 : 0) - (tooManyFillers ? 1 : 0);

  if (!hasText) {
    content = 4;
    vocab = 4;
    delivery = 4;
    task = 4;
  }

  let cap = 12;
  if (!hasText) cap = 6;
  else if (veryShort) cap = 8;
  else if (short) cap = 9;
  if (heavyFillers) cap = Math.min(cap, 9);
  else if (tooManyFillers) cap = Math.min(cap, 10);
  if (missingPoints.length > 0) cap = Math.min(cap, 10);
  if (connectors.length < 2) cap = Math.min(cap, 10);
  if (uniqueWordRatio < 0.35) cap = Math.min(cap, 9);

  return {
    wordCount,
    wordsPerMinute,
    fillerCount,
    fillers,
    connectors,
    uniqueWordRatio,
    sentenceCount,
    avgSentenceLength,
    repeatedOpeners,
    missingPoints,
    checks,
    dims: { content: clamp(content), vocab: clamp(vocab), delivery: clamp(delivery), task: clamp(task) },
    cap,
  };
}

export function speakingBand(analysis: SpeakingAnalysis): number {
  const dims = analysis.dims;
  const score = dims.content * 0.3 + dims.vocab * 0.25 + dims.delivery * 0.25 + dims.task * 0.2;
  return Math.max(0, Math.min(12, Math.min(analysis.cap, Math.round(score))));
}
