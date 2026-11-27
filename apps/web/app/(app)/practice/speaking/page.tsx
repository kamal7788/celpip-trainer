import { prisma } from "@/lib/db";
import { PageHead } from "@/components/ui";
import { PracticePicker } from "@/components/practice-picker";

export const dynamic = "force-dynamic";

export default async function SpeakingPickerPage() {
  const prompts = await prisma.prompt.findMany({
    where: { skill: "S", active: true },
    orderBy: { taskType: "asc" },
  });

  return (
    <div className="stack" style={{ gap: 20 }}>
      <PageHead
        eyebrow="Speaking · Priority"
        title="Eight CELPIP speaking tasks"
        sub="Prep, record, then grade with a transcript. Audio is stored privately; the recorder never runs in the background."
      />
      <PracticePicker
        kind="speaking"
        items={prompts.map((p) => ({
          id: p.id,
          title: p.title,
          taskType: p.taskType,
          badge: `${p.prepSec ?? 30}s prep · ${p.speakSec ?? 60}s speak`,
          meta: "Record or type a transcript. Target 10.",
          preview: p.body,
        }))}
      />
    </div>
  );
}
