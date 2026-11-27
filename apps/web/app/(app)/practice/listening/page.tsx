import { prisma } from "@/lib/db";
import { PageHead } from "@/components/ui";
import { PracticePicker } from "@/components/practice-picker";

export const dynamic = "force-dynamic";

export default async function ListeningPickerPage() {
  const sets = await prisma.questionSet.findMany({
    where: { skill: "L", active: true },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { questions: true } } },
  });

  return (
    <div className="stack" style={{ gap: 20 }}>
      <PageHead
        eyebrow="Listening · Maintenance"
        title="Listen once, answer once"
        sub="Audio plays once using the browser voice. No rewind. Questions stay visible, and the script is revealed after scoring."
      />
      <PracticePicker
        kind="listening"
        items={sets.map((s) => ({
          id: s.id,
          title: s.title,
          taskType: s.taskType,
          badge: `${s._count.questions} questions`,
          meta: "About 8 minutes. Headphones recommended.",
          preview: "Audio passage. The script is revealed after scoring.",
        }))}
      />
    </div>
  );
}
