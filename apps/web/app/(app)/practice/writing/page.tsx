import { requirePageUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Badge, Card, PageHead } from "@/components/ui";
import { PromptPicker, type PickerPrompt } from "@/components/prompt-picker";

export const dynamic = "force-dynamic";

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

export default async function WritingPracticePage() {
  const userId = (await requirePageUser()).id;

  const [prompts, profile] = await Promise.all([
    prisma.prompt.findMany({
      where: { skill: "W", active: true },
      orderBy: [{ taskType: "asc" }, { difficulty: "asc" }],
    }),
    prisma.learnerProfile.findUnique({ where: { userId } }),
  ]);

  const pickerPrompts: PickerPrompt[] = prompts.map((p) => ({
    id: p.id,
    title: p.title,
    taskType: p.taskType,
    tone: p.tone,
    difficulty: p.difficulty,
    body: p.body,
    bullets: strings(p.bullets),
  }));

  const target = profile?.targetW ?? 12;

  return (
    <div className="stack" style={{ gap: 22 }}>
      <PageHead
        eyebrow="Writing · priority"
        title="Timed writing practice"
        sub="Task 1 emails and Task 2 surveys. Every attempt is graded on the four CELPIP dimensions with strict W12 gates."
        actions={<Badge tone="primary">Target {target}</Badge>}
      />

      <Card className="rise">
        <div className="card-head">
          <div>
            <div className="card-title">The W12 gate</div>
            <p className="card-sub">Any red box caps the attempt below 12. This is stricter than CELPIP's rubric on purpose.</p>
          </div>
          <Badge tone="warn">Strict mode</Badge>
        </div>
        <div className="chip-row">
          <span className="pill">150–200 words</span>
          <span className="pill">3–4 paragraphs</span>
          <span className="pill">3+ varied connectors</span>
          <span className="pill">0 mechanics slips</span>
          <span className="pill">tone matches recipient</span>
          <span className="pill">all bullets covered</span>
          <span className="pill">no vague wording</span>
        </div>
      </Card>

      <PromptPicker prompts={pickerPrompts} />
    </div>
  );
}
