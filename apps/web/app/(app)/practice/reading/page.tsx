import { prisma } from "@/lib/db";
import { PageHead } from "@/components/ui";
import { PracticePicker } from "@/components/practice-picker";

export const dynamic = "force-dynamic";

export default async function ReadingPickerPage() {
  const sets = await prisma.questionSet.findMany({
    where: { skill: "R", active: true },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { questions: true } } },
  });

  return (
    <div className="stack" style={{ gap: 20 }}>
      <PageHead
        eyebrow="Reading · Maintenance"
        title="Passage, questions, explanations"
        sub="Passage on the left, every question visible. Submit once; review explanations and retry the set."
      />
      <PracticePicker
        kind="reading"
        items={sets.map((s) => ({
          id: s.id,
          title: s.title,
          taskType: s.taskType,
          badge: `${s._count.questions} questions`,
          meta: "About 10 minutes. No notes needed.",
          preview: s.passage.slice(0, 150) + "…",
        }))}
      />
    </div>
  );
}
