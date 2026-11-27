import type {
  BulletCoverage,
  Dim,
  WritingAnalysis,
  WritingCheck,
  WritingPromptMeta,
} from "./types";

export const CONNECTORS = [
  "however",
  "moreover",
  "consequently",
  "furthermore",
  "in contrast",
  "as a result",
  "on the other hand",
  "admittedly",
  "therefore",
  "although",
  "nevertheless",
  "for instance",
  "in addition",
  "firstly",
  "secondly",
  "finally",
];

export const BANNED_VAGUE = [
  "very bad",
  "very good",
  "a lot",
  "really big",
  "nice thing",
  "very nice",
  "stuff",
  "things like that",
];

const FORMAL_GREETINGS_BAD = ["hi", "hey", "yo"];
const CONTRACTION = /\b\w+'(?:t|re|ve|ll|d|s|m)\b/i;
const INFORMAL_WORDS = ["gonna", "wanna", "gotta", "kinda", "sorta", "yeah", "ok"];

function countWords(text: string): number {
  return (text.trim().match(/\S+/g) ?? []).length;
}

function findMechanics(text: string): string[] {
  const issues: string[] = [];
  if (/ {2,}/.test(text)) issues.push("Double spaces");
  if (/[ \t]+[,.;:!?]/.test(text)) issues.push("Space before punctuation");
  if (/\b(\w+)\s+\1\b/i.test(text)) issues.push("Repeated word");
  if (/[.!?]\s+[a-z]/.test(text)) issues.push("Lowercase after sentence end");
  const trimmed = text.trim();
  const lastBlock = trimmed.split(/\n\s*\n/).at(-1)?.trim() ?? "";
  const isSignoff =
    /(sincerely|regards|best wishes|yours truly|kind regards|thank you|thanks)/i.test(lastBlock) &&
    countWords(lastBlock) <= 10;
  if (!isSignoff && trimmed.length > 0 && !/[.!?]\s*$/.test(trimmed)) issues.push("Missing final punctuation");
  if (/\bi\b/.test(text)) issues.push("Lowercase pronoun i");
  if (/(?:^|\n)\s*[a-z]/.test(text)) issues.push("Sentence starts lowercase");
  return issues;
}

function toneIssue(text: string, meta: WritingPromptMeta): string | null {
  if (meta.tone !== "formal") return null;
  const firstLine = text.trim().split("\n")[0]?.trim().toLowerCase() ?? "";
  const greeting = firstLine.split(/[\s,]/)[0] ?? "";
  if (FORMAL_GREETINGS_BAD.includes(greeting)) return `Informal greeting "${greeting}" in a formal email`;
  const contraction = text.match(CONTRACTION);
  if (contraction) return `Contraction "${contraction[0]}" in a formal email`;
  const informal = INFORMAL_WORDS.find((w) => new RegExp(`\\b${w}\\b`, "i").test(text));
  if (informal) return `Informal word "${informal}" in a formal email`;
  return null;
}

function clampBand(n: number): number {
  return Math.max(4, Math.min(12, n));
}

export function analyzeWriting(text: string, meta: WritingPromptMeta = {}): WritingAnalysis {
  const wordCount = countWords(text);
  const blocks = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const bodyBlocks = blocks.filter((b) => countWords(b) >= 20);
  const paragraphCount = bodyBlocks.length > 0 ? bodyBlocks.length : blocks.length;

  const lower = text.toLowerCase();
  const connectors = CONNECTORS.filter((c) => lower.includes(c));
  const uniqueConnectors = connectors.length;

  const bannedVague = BANNED_VAGUE.filter((v) => lower.includes(v));
  const mechanics = findMechanics(text);
  const tone = toneIssue(text, meta);

  const bullets = meta.bullets ?? [];
  const keywordSets = meta.bulletKeywords ?? [];
  const bulletCoverage: BulletCoverage[] = bullets.map((bullet, i) => {
    const keys = keywordSets[i] ?? [];
    const hit = keys.find((k) => lower.includes(k.toLowerCase()));
    return { bullet, covered: keys.length === 0 ? true : Boolean(hit), hit };
  });
  const missingBullets = bulletCoverage.filter((b) => !b.covered);

  const hasText = wordCount > 0;
  const wordsInRange = wordCount >= 150 && wordCount <= 200;
  const severeWordCount = wordCount < 100 || wordCount > 260;
  const paragraphsOk = paragraphCount >= 3;
  const connectorsOk = uniqueConnectors >= 3;
  const noVague = bannedVague.length === 0 && hasText;
  const mechanicsOk = mechanics.length === 0 && hasText;
  const toneOk = tone === null && hasText;
  const bulletsOk = missingBullets.length === 0 && hasText;

  const checks: WritingCheck[] = [
    {
      code: "W_WORDS",
      label: "150–200 words",
      passed: wordsInRange,
      evidence: `${wordCount} words`,
      dimension: "task",
    },
    {
      code: "W_PARAGRAPHS",
      label: "3–4 paragraphs",
      passed: paragraphsOk,
      evidence: `${paragraphCount} paragraph(s)`,
      dimension: "delivery",
    },
    {
      code: "W_CONNECTORS",
      label: "3+ varied connectors",
      passed: connectorsOk,
      evidence: connectors.join(", ") || "none found",
      dimension: "delivery",
    },
    {
      code: "W_VAGUE",
      label: "No vague words",
      passed: noVague,
      evidence: bannedVague.join(", ") || "clean",
      dimension: "vocab",
    },
    {
      code: "W_MECHANICS",
      label: "0 spelling/punctuation flags",
      passed: mechanicsOk,
      evidence: mechanics.join("; ") || "clean",
      dimension: "delivery",
    },
    {
      code: "W_TONE",
      label: "Tone matches recipient",
      passed: toneOk,
      evidence: tone ?? "appropriate",
      dimension: "task",
    },
    {
      code: "W_BULLETS",
      label: "All prompt bullets covered",
      passed: bulletsOk,
      evidence: missingBullets.map((b) => b.bullet).join("; ") || "all covered",
      dimension: "task",
    },
  ];

  let cap = 12;
  if (severeWordCount) cap = Math.min(cap, 7);
  else if (!wordsInRange) cap = Math.min(cap, 11);
  if (!paragraphsOk) cap = Math.min(cap, 11);
  if (!connectorsOk) cap = Math.min(cap, 11);
  if (!noVague) cap = Math.min(cap, 11);
  if (!mechanicsOk) cap = Math.min(cap, 11);
  if (!toneOk) cap = Math.min(cap, 11);
  if (!bulletsOk) cap = Math.min(cap, 10);

  let content = 12;
  if (!bulletsOk) content -= 2;
  if (!paragraphsOk) content -= 1;
  if (!wordsInRange) content -= 1;

  let vocab = 12;
  vocab -= Math.min(3, bannedVague.length);
  if (!connectorsOk) vocab -= 1;

  let delivery = 12;
  if (!mechanicsOk) delivery -= 2;
  if (!paragraphsOk) delivery -= 1;
  if (!connectorsOk) delivery -= 1;

  let task = 12;
  if (!wordsInRange) task -= 2;
  if (!toneOk) task -= 2;
  if (!bulletsOk) task -= 2;

  let dims: Record<Dim, number> = {
    content: clampBand(content),
    vocab: clampBand(vocab),
    delivery: clampBand(delivery),
    task: clampBand(task),
  };

  if (!hasText) {
    dims = { content: 4, vocab: 4, delivery: 4, task: 4 };
    cap = 7;
  } else if (Object.values(dims).some((d) => d < 11)) {
    cap = Math.min(cap, 11);
  }

  return {
    wordCount,
    paragraphCount,
    connectors,
    uniqueConnectors,
    bannedVague,
    mechanics,
    checks,
    bulletCoverage,
    dims,
    cap,
  };
}

export function weightedBand(dims: Record<Dim, number>): number {
  const score = dims.content * 0.3 + dims.vocab * 0.25 + dims.delivery * 0.25 + dims.task * 0.2;
  return Math.max(0, Math.min(12, Math.round(score)));
}

export function heuristicBand(analysis: WritingAnalysis): number {
  return Math.min(analysis.cap, weightedBand(analysis.dims));
}
