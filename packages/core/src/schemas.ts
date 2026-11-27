import { z } from "zod";

export const DimSchema = z.enum(["content", "vocab", "delivery", "task"]);

export const GradeResultSchema = z.object({
  band: z.number().int().min(0).max(12),
  dims: z.object({
    content: z.number().int().min(0).max(12),
    vocab: z.number().int().min(0).max(12),
    delivery: z.number().int().min(0).max(12),
    task: z.number().int().min(0).max(12),
  }),
  evidence: z
    .array(
      z.object({
        quote: z.string().max(300),
        dim: DimSchema,
        why: z.string().max(300),
      }),
    )
    .max(8),
  topFix: z.string().max(300),
  drill: z.string().max(300),
  patternNote: z.string().max(300).optional(),
  confidence: z.number().min(0).max(1).optional(),
});

export type GradeResultInput = z.infer<typeof GradeResultSchema>;

export const StartAttemptSchema = z
  .object({
    promptId: z.string().min(1).optional(),
    questionSetId: z.string().min(1).optional(),
  })
  .refine((d) => Boolean(d.promptId) !== Boolean(d.questionSetId), {
    message: "Provide exactly one of promptId or questionSetId",
  });

export const SubmitObjectiveSchema = z.object({
  answers: z
    .array(
      z.object({
        questionKey: z.string().min(1),
        selected: z.number().int().min(0).max(20),
      }),
    )
    .min(1)
    .max(60),
});

export const SubmitSpeakingSchema = z.object({
  transcript: z.string().min(5).max(12000),
});

export const StartMockSchema = z.object({
  type: z.enum(["full", "L", "R", "W", "S"]),
});

export const SaveDraftSchema = z.object({
  text: z.string().max(5000),
});

export const SubmitWritingSchema = z.object({
  text: z.string().max(5000),
});

export const UpdateProfileSchema = z.object({
  targetL: z.number().int().min(0).max(12).optional(),
  targetR: z.number().int().min(0).max(12).optional(),
  targetW: z.number().int().min(0).max(12).optional(),
  targetS: z.number().int().min(0).max(12).optional(),
});
