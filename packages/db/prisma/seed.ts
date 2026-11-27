import { PrismaClient } from "@prisma/client";
import {
  CHECKLIST_ITEMS,
  LISTENING_SETS,
  READING_SETS,
  SPEAKING_PROMPTS,
  WRITING_PROMPTS,
} from "@celpip/content";

const prisma = new PrismaClient();

async function main() {
  for (const p of WRITING_PROMPTS) {
    await prisma.prompt.upsert({
      where: { slug: p.slug },
      update: {
        title: p.title,
        body: p.body,
        bullets: p.bullets,
        bulletKeywords: p.bulletKeywords,
        tone: p.tone,
        difficulty: p.difficulty,
        active: true,
      },
      create: {
        slug: p.slug,
        skill: p.skill,
        taskType: p.taskType,
        title: p.title,
        body: p.body,
        bullets: p.bullets,
        bulletKeywords: p.bulletKeywords,
        tone: p.tone,
        difficulty: p.difficulty,
      },
    });
  }

  for (const p of SPEAKING_PROMPTS) {
    await prisma.prompt.upsert({
      where: { slug: p.slug },
      update: {
        title: p.title,
        body: p.body,
        bullets: p.bullets,
        bulletKeywords: p.bulletKeywords,
        prepSec: p.prepSec,
        speakSec: p.speakSec,
        difficulty: p.difficulty,
        active: true,
      },
      create: {
        slug: p.slug,
        skill: p.skill,
        taskType: p.taskType,
        title: p.title,
        body: p.body,
        bullets: p.bullets,
        bulletKeywords: p.bulletKeywords,
        prepSec: p.prepSec,
        speakSec: p.speakSec,
        difficulty: p.difficulty,
      },
    });
  }

  for (const set of [...LISTENING_SETS, ...READING_SETS]) {
    const row = await prisma.questionSet.upsert({
      where: { slug: set.slug },
      update: {
        title: set.title,
        passage: set.passage,
        difficulty: set.difficulty,
        active: true,
      },
      create: {
        slug: set.slug,
        skill: set.skill,
        taskType: set.taskType,
        title: set.title,
        passage: set.passage,
        difficulty: set.difficulty,
      },
    });
    for (const [i, q] of set.questions.entries()) {
      await prisma.question.upsert({
        where: { setId_seq: { setId: row.id, seq: i + 1 } },
        update: { prompt: q.prompt, options: q.options, answer: q.answer, explanation: q.explanation ?? null },
        create: {
          setId: row.id,
          seq: i + 1,
          prompt: q.prompt,
          options: q.options,
          answer: q.answer,
          explanation: q.explanation ?? null,
        },
      });
    }
  }

  for (const item of CHECKLIST_ITEMS) {
    await prisma.checklistItem.upsert({
      where: { code: item.code },
      update: { label: item.label, rule: item.rule, active: true },
      create: {
        skill: item.skill,
        taskType: item.taskType,
        code: item.code,
        label: item.label,
        rule: item.rule,
      },
    });
  }

  console.log(
    `Seeded ${WRITING_PROMPTS.length} writing prompts, ${SPEAKING_PROMPTS.length} speaking prompts, ` +
      `${LISTENING_SETS.length + READING_SETS.length} question sets, ${CHECKLIST_ITEMS.length} checklist items.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
