import { analyzeWriting, heuristicBand, GradeResultSchema } from "@celpip/core";
import type { Dim, GradeResult, WritingCheck, WritingPromptMeta } from "@celpip/core";
import { prisma } from "@/lib/db";

const SYSTEM_PROMPT = `You are a certified CELPIP writing rater. You score Writing Task 1 (email) and Task 2 (survey).
Score four dimensions from 0 to 12:
- content: number, quality and organization of ideas; examples and supporting details
- vocab: word choice, suitability, range, precision
- delivery: format/paragraphing, connectors, grammar/sentence structure, spelling/punctuation
- task: relevance, completeness, tone, word count

Strict W12 rule: a response cannot receive band 12 if it has any spelling or punctuation error, tone mismatch, missing prompt bullet, word count outside 150-200, or fewer than 3 varied connectors. Band 11 is the maximum when any of those are present.

Return ONLY valid JSON with this shape:
{"band":0-12,"dims":{"content":0-12,"vocab":0-12,"delivery":0-12,"task":0-12},"evidence":[{"quote":"exact words from the response","dim":"content|vocab|delivery|task","why":"short reason"}],"topFix":"one sentence","drill":"one actionable rewrite exercise","patternNote":"optional pattern across attempts","confidence":0-1}
Use 3-5 evidence items. Each quote MUST be an exact substring of the response. Be strict, specific, and never invent quotes.`;

interface LlmResult {
  result: GradeResult;
  raw: string;
  latencyMs: number;
  costUsd: number | null;
  model: string;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

function asStringMatrix(value: unknown): string[][] {
  if (!Array.isArray(value)) return [];
  return value.map((row) => asStringArray(row));
}

export function promptMeta(prompt: {
  tone: string | null;
  bullets: unknown;
  bulletKeywords: unknown;
}): WritingPromptMeta {
  const tone = prompt.tone === "formal" || prompt.tone === "informal" ? prompt.tone : "neutral";
  return {
    tone,
    bullets: asStringArray(prompt.bullets),
    bulletKeywords: asStringMatrix(prompt.bulletKeywords),
  };
}

export async function buildContext(userId: string, skill: "W" | "S" = "W") {
  const [profile, issues, recent] = await Promise.all([
    prisma.learnerProfile.findUnique({ where: { userId } }),
    prisma.issue.findMany({
      where: { userId, status: { not: "FIXED" } },
      orderBy: [{ count: "desc" }, { lastSeen: "desc" }],
      take: 5,
    }),
    prisma.attempt.findMany({
      where: { userId, skill, status: "GRADED" },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { grade: true, prompt: { select: { title: true } } },
    }),
  ]);

  return {
    targets: {
      L: profile?.targetL ?? 10,
      R: profile?.targetR ?? 10,
      W: profile?.targetW ?? 12,
      S: profile?.targetS ?? 10,
    },
    currentBands: profile?.currentBands ?? { L: 0, R: 0, W: 0, S: 0 },
    pathStage: profile?.pathStage ?? "W_TONE",
    recurringIssues: issues.map((i) => ({ label: i.label, dimension: i.dimension, count: i.count })),
    recentAttempts: recent.map((a) => ({
      prompt: a.prompt?.title ?? "Writing",
      band: a.grade?.band ?? a.band,
      topFix: a.grade?.topFix,
    })),
  };
}

async function callLlm(payload: string, model: string): Promise<LlmResult> {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90_000);

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: payload },
        ],
      }),
    });

    if (!res.ok) throw new Error(`LLM HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const raw = json.choices?.[0]?.message?.content ?? "";
    const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    const parsed = GradeResultSchema.parse(JSON.parse(cleaned));

    const inTok = json.usage?.prompt_tokens ?? 0;
    const outTok = json.usage?.completion_tokens ?? 0;
    const costUsd = (inTok * 2.5 + outTok * 10) / 1_000_000;

    return { result: parsed, raw: cleaned, latencyMs: Date.now() - started, costUsd, model };
  } finally {
    clearTimeout(timer);
  }
}

function deterministicEvidence(checks: WritingCheck[]) {
  return checks
    .filter((c) => !c.passed)
    .slice(0, 5)
    .map((c) => ({ quote: c.evidence ?? c.label, dim: c.dimension, why: c.label }));
}

function pickTopFix(checks: WritingCheck[]): string {
  const order = ["W_TONE", "W_BULLETS", "W_WORDS", "W_MECHANICS", "W_CONNECTORS", "W_VAGUE", "W_PARAGRAPHS"];
  const failed = [...checks].filter((c) => !c.passed).sort((a, b) => order.indexOf(a.code) - order.indexOf(b.code));
  const top = failed[0];
  if (!top) return "Keep this structure and push precision: stronger verbs, tighter transitions, zero mechanical slips.";
  const fixes: Record<string, string> = {
    W_TONE: "Match the recipient: formal greeting and closing, no contractions or slang.",
    W_BULLETS: "Answer every prompt bullet explicitly; one short paragraph per requirement.",
    W_WORDS: "Hit 150–200 words exactly: add one concrete detail or cut repetition.",
    W_MECHANICS: "Fix the flagged mechanical errors before resubmitting; any slip blocks W12.",
    W_CONNECTORS: "Add three different connectors across paragraphs (however, as a result, in addition).",
    W_VAGUE: "Replace vague wording with precise nouns and adjectives.",
    W_PARAGRAPHS: "Split into three body paragraphs: purpose, details, action and close.",
  };
  return fixes[top.code] ?? `Fix: ${top.label}.`;
}

function pickDrill(checks: WritingCheck[]): string {
  const failed = checks.filter((c) => !c.passed);
  if (failed.length === 0) {
    return "Rewrite the same email in 22 minutes with a different greeting and two new connectors. Keep every checklist box green.";
  }
  const labels = failed.map((c) => c.label).join(", ");
  return `Rewrite the flagged sentences to fix: ${labels}. Resubmit the same prompt and compare bands.`;
}

function pathStageFor(checks: WritingCheck[]): string {
  const failed = new Set(checks.filter((c) => !c.passed).map((c) => c.code));
  if (failed.has("W_TONE")) return "W_TONE";
  if (failed.has("W_BULLETS")) return "W_TASK";
  if (failed.has("W_CONNECTORS")) return "W_CONNECTORS";
  if (failed.has("W_VAGUE")) return "W_PRECISION";
  if (failed.has("W_MECHANICS")) return "W_MECHANICS";
  return "W_STRUCTURE";
}

export interface GradedWriting {
  band: number;
  dims: Record<Dim, number>;
  evidence: { quote: string; dim: Dim; why: string }[];
  topFix: string;
  drill: string;
  patternNote?: string;
  confidence?: number;
  source: "LLM" | "HEURISTIC";
  model?: string;
  target: number;
  wordCount: number;
  checks: WritingCheck[];
}

export async function gradeWritingAttempt(opts: {
  userId: string;
  attemptId: string;
  text: string;
}): Promise<GradedWriting> {
  const attempt = await prisma.attempt.findFirst({
    where: { id: opts.attemptId, userId: opts.userId },
    include: { prompt: true },
  });
  if (!attempt) throw new Error("Attempt not found");
  if (attempt.skill !== "W") throw new Error("Not a writing attempt");
  if (!attempt.prompt) throw new Error("Writing prompt missing");
  const prompt = attempt.prompt;

  const meta = promptMeta(prompt);
  const analysis = analyzeWriting(opts.text, meta);
  const heuristic = heuristicBand(analysis);
  const context = await buildContext(opts.userId);

  let result: GradeResult = {
    band: heuristic,
    dims: analysis.dims,
    evidence: deterministicEvidence(analysis.checks),
    topFix: pickTopFix(analysis.checks),
    drill: pickDrill(analysis.checks),
    patternNote: undefined,
    confidence: 0.4,
  };
  let source: "LLM" | "HEURISTIC" = "HEURISTIC";
  let model: string | undefined;
  let raw: string | undefined;
  let latencyMs: number | undefined;
  let costUsd: number | null = null;

  const apiKey = process.env.OPENAI_API_KEY;
  if (apiKey) {
    const modelName = process.env.LLM_TEXT_MODEL ?? "gpt-4o";
    const userPayload = JSON.stringify({
      task: prompt.taskType === "T2" ? "Writing Task 2 - Survey" : "Writing Task 1 - Email",
      prompt: prompt.body,
      requiredBullets: meta.bullets,
      tone: meta.tone,
      wordCount: analysis.wordCount,
      deterministicFindings: analysis.checks.filter((c) => !c.passed).map((c) => `${c.label}: ${c.evidence}`),
      learner: context,
      response: opts.text,
    });

    try {
      const llm = await callLlm(userPayload, modelName);
      const validQuotes = llm.result.evidence.filter((e) => opts.text.includes(e.quote));
      result = {
        ...llm.result,
        evidence: validQuotes.length > 0 ? validQuotes : deterministicEvidence(analysis.checks),
      };
      source = "LLM";
      model = llm.model;
      raw = llm.raw;
      latencyMs = llm.latencyMs;
      costUsd = llm.costUsd;
    } catch (err) {
      console.error("LLM grading failed, falling back to heuristic:", err);
    }
  }

  const band = Math.max(0, Math.min(12, Math.min(result.band, analysis.cap)));
  const dims = result.dims;
  const evidence = [...result.evidence, ...deterministicEvidence(analysis.checks)]
    .filter((e, i, arr) => arr.findIndex((x) => x.quote === e.quote && x.dim === e.dim) === i)
    .slice(0, 6);

  const checklistState = analysis.checks.map((c) => ({
    code: c.code,
    label: c.label,
    passed: c.passed,
    evidence: c.evidence ?? null,
    dimension: c.dimension,
  }));

  const submittedAt = new Date();
  const durationSec = Math.max(0, Math.round((submittedAt.getTime() - attempt.startedAt.getTime()) / 1000));
  const patternNote =
    result.patternNote ??
    (analysis.checks.some((c) => !c.passed)
      ? `Recurring focus: ${analysis.checks.filter((c) => !c.passed).map((c) => c.label).slice(0, 2).join(" + ")}`
      : undefined);

  await prisma.$transaction(async (tx) => {
    await tx.writingResponse.upsert({
      where: { attemptId: attempt.id },
      update: { text: opts.text, wordCount: analysis.wordCount, checklistState },
      create: {
        attemptId: attempt.id,
        text: opts.text,
        wordCount: analysis.wordCount,
        checklistState,
      },
    });

    await tx.attempt.update({
      where: { id: attempt.id },
      data: { status: "GRADED", band, submittedAt, durationSec },
    });

    await tx.grade.upsert({
      where: { attemptId: attempt.id },
      update: {
        source,
        model,
        promptVersion: prompt.version,
        band,
        dims,
        evidence,
        topFix: result.topFix,
        drill: result.drill,
        patternNote,
        confidence: result.confidence ?? null,
        rawResponse: raw ?? undefined,
        latencyMs: latencyMs ?? null,
        costUsd,
      },
      create: {
        attemptId: attempt.id,
        source,
        model,
        promptVersion: prompt.version,
        band,
        dims,
        evidence,
        topFix: result.topFix,
        drill: result.drill,
        patternNote,
        confidence: result.confidence ?? null,
        rawResponse: raw ?? undefined,
        latencyMs: latencyMs ?? null,
        costUsd,
      },
    });

    for (const check of analysis.checks) {
      await tx.attemptChecklist.upsert({
        where: { attemptId_itemCode: { attemptId: attempt.id, itemCode: check.code } },
        update: { passed: check.passed, evidence: check.evidence ?? null },
        create: {
          attemptId: attempt.id,
          itemCode: check.code,
          passed: check.passed,
          evidence: check.evidence ?? null,
        },
      });
    }

    const profile = await tx.learnerProfile.findUnique({ where: { userId: opts.userId } });
    const bands = (profile?.currentBands as Record<string, number> | null) ?? { L: 0, R: 0, W: 0, S: 0 };
    const previous = bands.W ?? 0;
    bands.W = previous > 0 ? Math.round(previous * 0.4 + band * 0.6) : band;

    await tx.learnerProfile.upsert({
      where: { userId: opts.userId },
      update: { currentBands: bands, pathStage: pathStageFor(analysis.checks) },
      create: {
        userId: opts.userId,
        currentBands: bands,
        pathStage: pathStageFor(analysis.checks),
      },
    });

    for (const check of analysis.checks.filter((c) => !c.passed)) {
      const existing = await tx.issue.findFirst({
        where: { userId: opts.userId, skill: "W", label: check.label },
      });
      if (existing) {
        const count = existing.count + 1;
        await tx.issue.update({
          where: { id: existing.id },
          data: {
            count,
            lastSeen: submittedAt,
            quote: check.evidence ?? existing.quote,
            status: count >= 3 ? "RECURRING" : "OPEN",
          },
        });
      } else {
        await tx.issue.create({
          data: {
            userId: opts.userId,
            skill: "W",
            dimension: check.dimension,
            label: check.label,
            quote: check.evidence ?? null,
            status: "OPEN",
          },
        });
      }
    }

    await tx.drill.create({
      data: {
        userId: opts.userId,
        attemptId: attempt.id,
        type: "REWRITE",
        instruction: result.drill,
      },
    });

    await tx.event.create({
      data: {
        userId: opts.userId,
        type: "writing.graded",
        payload: { attemptId: attempt.id, band, source },
      },
    });
  });

  return {
    band,
    dims,
    evidence,
    topFix: result.topFix,
    drill: result.drill,
    patternNote,
    confidence: result.confidence,
    source,
    model,
    target: context.targets.W,
    wordCount: analysis.wordCount,
    checks: analysis.checks,
  };
}
