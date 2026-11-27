import { analyzeSpeaking, GradeResultSchema, speakingBand } from "@celpip/core";
import type { Dim, GradeResult, WritingCheck } from "@celpip/core";
import { prisma } from "@/lib/db";
import { buildContext, promptMeta } from "@/lib/grading";
import { finishMockSection } from "@/lib/mock";

const SYSTEM_PROMPT = `You are a certified CELPIP speaking rater. Score four dimensions from 0 to 12:
- content: ideas, details, relevance and development
- vocab: range, precision and natural word choice
- delivery: fluency, coherence, grammar, sentence control
- task: how fully the speaker addresses the task and audience

The transcript comes from speech recognition, so ignore punctuation. Be strict about filler words, repetition and incomplete ideas. Return ONLY valid JSON:
{"band":0-12,"dims":{"content":0-12,"vocab":0-12,"delivery":0-12,"task":0-12},"evidence":[{"quote":"exact words from the transcript","dim":"content|vocab|delivery|task","why":"short reason"}],"topFix":"one sentence","drill":"one speaking exercise","patternNote":"optional","confidence":0-1}
Use 2-4 evidence items. Quotes MUST be exact substrings of the transcript.`;

function deterministicEvidence(checks: WritingCheck[]) {
  return checks
    .filter((c) => !c.passed)
    .slice(0, 5)
    .map((c) => ({ quote: c.evidence ?? c.label, dim: c.dimension, why: c.label }));
}

function pickTopFix(checks: WritingCheck[]): string {
  const failed = checks.filter((c) => !c.passed);
  const fixes: Record<string, string> = {
    S_LENGTH: "Speak for the full time: add one concrete example and one result.",
    S_FILLERS: "Replace fillers with a short silent pause; aim for fewer than four fillers.",
    S_CONNECTORS: "Use two clear linking phrases such as first, however, or as a result.",
    S_VARIETY: "Repeat fewer words; name specific people, places and actions.",
    S_CONTENT: "Cover every task point explicitly before adding extra detail.",
  };
  const top = failed[0];
  return top ? fixes[top.code] ?? `Fix: ${top.label}.` : "Keep this structure and push precision: fewer fillers, tighter linking, specific examples.";
}

function pickDrill(checks: WritingCheck[]): string {
  const failed = checks.filter((c) => !c.passed);
  if (failed.length === 0) {
    return "Record the same answer again in 45 seconds. Keep every speaking check green and add one specific example.";
  }
  return `Re-record the same task and fix: ${failed.map((c) => c.label).join(", ")}. Compare the new band.`;
}

async function callLlm(transcript: string, payload: Record<string, unknown>, model: string) {
  const started = Date.now();
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: JSON.stringify(payload) },
      ],
    }),
  });
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);
  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const raw = json.choices?.[0]?.message?.content ?? "";
  const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const parsed = GradeResultSchema.parse(JSON.parse(cleaned));
  const valid = parsed.evidence.filter((e) => transcript.includes(e.quote));
  return {
    result: { ...parsed, evidence: valid },
    raw: cleaned,
    latencyMs: Date.now() - started,
    costUsd: ((json.usage?.prompt_tokens ?? 0) * 2.5 + (json.usage?.completion_tokens ?? 0) * 10) / 1_000_000,
  };
}

export interface GradedSpeaking {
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
  checks: WritingCheck[];
  transcript: string;
}

export async function gradeSpeakingAttempt(opts: {
  userId: string;
  attemptId: string;
  transcript: string;
}): Promise<GradedSpeaking> {
  const attempt = await prisma.attempt.findFirst({
    where: { id: opts.attemptId, userId: opts.userId },
    include: { prompt: true, speaking: true },
  });
  if (!attempt || attempt.skill !== "S" || !attempt.prompt) throw new Error("Speaking attempt not found");

  const meta = promptMeta(attempt.prompt);
  const targetSec = attempt.prompt.speakSec ?? 60;
  const analysis = analyzeSpeaking(opts.transcript, {
    targetSec,
    actualSec: attempt.speaking?.durationSec,
    bullets: meta.bullets,
    bulletKeywords: meta.bulletKeywords,
  });
  const heuristic = speakingBand(analysis);
  const context = await buildContext(opts.userId, "S");

  let result: GradeResult = {
    band: heuristic,
    dims: analysis.dims,
    evidence: deterministicEvidence(analysis.checks),
    topFix: pickTopFix(analysis.checks),
    drill: pickDrill(analysis.checks),
    confidence: 0.4,
  };
  let source: "LLM" | "HEURISTIC" = "HEURISTIC";
  let model: string | undefined;
  let raw: string | undefined;
  let latencyMs: number | undefined;
  let costUsd: number | null = null;

  if (process.env.OPENAI_API_KEY) {
    const modelName = process.env.LLM_TEXT_MODEL ?? "gpt-4o";
    try {
      const llm = await callLlm(
        opts.transcript,
        {
          task: attempt.prompt.taskType,
          prompt: attempt.prompt.body,
          points: meta.bullets,
          seconds: attempt.speaking?.durationSec ?? targetSec,
          metrics: {
            words: analysis.wordCount,
            wordsPerMinute: analysis.wordsPerMinute,
            fillers: analysis.fillerCount,
            connectors: analysis.connectors,
            uniqueWordRatio: analysis.uniqueWordRatio,
          },
          learner: context,
          transcript: opts.transcript,
        },
        modelName,
      );
      result = { ...llm.result, evidence: llm.result.evidence.length ? llm.result.evidence : deterministicEvidence(analysis.checks) };
      source = "LLM";
      model = modelName;
      raw = llm.raw;
      latencyMs = llm.latencyMs;
      costUsd = llm.costUsd;
    } catch (err) {
      console.error("Speaking LLM grading failed:", err);
    }
  }

  const band = Math.max(0, Math.min(12, Math.min(result.band, analysis.cap)));
  const evidence = [...result.evidence, ...deterministicEvidence(analysis.checks)]
    .filter((e, i, arr) => arr.findIndex((x) => x.quote === e.quote && x.dim === e.dim) === i)
    .slice(0, 6);

  const submittedAt = new Date();
  const durationSec = attempt.speaking?.durationSec ??
    Math.max(0, Math.round((submittedAt.getTime() - attempt.startedAt.getTime()) / 1000));
  const patternNote =
    result.patternNote ??
    (analysis.checks.some((c) => !c.passed)
      ? `Recurring focus: ${analysis.checks.filter((c) => !c.passed).map((c) => c.label).slice(0, 2).join(" + ")}`
      : undefined);

  await prisma.$transaction(async (tx) => {
    if (attempt.speaking) {
      await tx.speakingRecording.update({
        where: { attemptId: attempt.id },
        data: {
          transcript: opts.transcript,
          words: { count: analysis.wordCount, wpm: analysis.wordsPerMinute },
          fluency: {
            fillers: analysis.fillerCount,
            connectors: analysis.connectors,
            uniqueWordRatio: analysis.uniqueWordRatio,
          },
        },
      });
    }
    await tx.attempt.update({
      where: { id: attempt.id },
      data: {
        status: "GRADED",
        band,
        submittedAt,
        durationSec,
        ...(attempt.speaking ? {} : { detail: { transcript: opts.transcript } }),
      },
    });
    await tx.grade.upsert({
      where: { attemptId: attempt.id },
      update: {
        source,
        model,
        promptVersion: attempt.prompt!.version,
        band,
        dims: result.dims,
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
        promptVersion: attempt.prompt!.version,
        band,
        dims: result.dims,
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
        create: { attemptId: attempt.id, itemCode: check.code, passed: check.passed, evidence: check.evidence ?? null },
      });
    }
    const profile = await tx.learnerProfile.findUnique({ where: { userId: opts.userId } });
    const bands = (profile?.currentBands as Record<string, number> | null) ?? { L: 0, R: 0, W: 0, S: 0 };
    const previous = bands.S ?? 0;
    bands.S = previous > 0 ? Math.round(previous * 0.4 + band * 0.6) : band;
    await tx.learnerProfile.upsert({
      where: { userId: opts.userId },
      update: { currentBands: bands },
      create: { userId: opts.userId, currentBands: bands },
    });
    for (const check of analysis.checks.filter((c) => !c.passed)) {
      const existing = await tx.issue.findFirst({ where: { userId: opts.userId, skill: "S", label: check.label } });
      if (existing) {
        const count = existing.count + 1;
        await tx.issue.update({
          where: { id: existing.id },
          data: { count, lastSeen: submittedAt, quote: check.evidence ?? existing.quote, status: count >= 3 ? "RECURRING" : "OPEN" },
        });
      } else {
        await tx.issue.create({
          data: {
            userId: opts.userId,
            skill: "S",
            dimension: check.dimension,
            label: check.label,
            quote: check.evidence ?? null,
            status: "OPEN",
          },
        });
      }
    }
    await tx.drill.create({
      data: { userId: opts.userId, attemptId: attempt.id, type: "SPEAK", instruction: result.drill },
    });
    await tx.event.create({
      data: { userId: opts.userId, type: "speaking.graded", payload: { attemptId: attempt.id, band, source } },
    });
  });

  await finishMockSection(attempt.id);

  return {
    band,
    dims: result.dims,
    evidence,
    topFix: result.topFix,
    drill: result.drill,
    patternNote,
    confidence: result.confidence,
    source,
    model,
    target: context.targets.S,
    checks: analysis.checks,
    transcript: opts.transcript,
  };
}
