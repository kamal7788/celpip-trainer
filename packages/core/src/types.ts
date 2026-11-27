export type Skill = "L" | "R" | "W" | "S";
export type Dim = "content" | "vocab" | "delivery" | "task";
export type Tone = "formal" | "informal" | "neutral";

export interface WritingPromptMeta {
  tone?: Tone;
  bullets?: string[];
  bulletKeywords?: string[][];
}

export interface WritingCheck {
  code: string;
  label: string;
  passed: boolean;
  evidence?: string;
  dimension: Dim;
}

export interface BulletCoverage {
  bullet: string;
  covered: boolean;
  hit?: string;
}

export interface WritingAnalysis {
  wordCount: number;
  paragraphCount: number;
  connectors: string[];
  uniqueConnectors: number;
  bannedVague: string[];
  mechanics: string[];
  checks: WritingCheck[];
  bulletCoverage: BulletCoverage[];
  dims: Record<Dim, number>;
  cap: number;
}

export interface GradeResult {
  band: number;
  dims: Record<Dim, number>;
  evidence: { quote: string; dim: Dim; why: string }[];
  topFix: string;
  drill: string;
  patternNote?: string;
  confidence?: number;
}
