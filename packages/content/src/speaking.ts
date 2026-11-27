export interface SeedSpeakingPrompt {
  slug: string;
  skill: "S";
  taskType: string;
  title: string;
  body: string;
  bullets: string[];
  bulletKeywords: string[][];
  prepSec: number;
  speakSec: number;
  difficulty: number;
}

export const SPEAKING_PROMPTS: SeedSpeakingPrompt[] = [
  {
    slug: "s1-study-advice",
    skill: "S",
    taskType: "S1",
    title: "Advice for a friend",
    body: "A close friend wants to improve their English before a job interview in six weeks. Give them practical advice.",
    bullets: ["Give two or three practical steps", "Explain why each step helps", "End with encouragement"],
    bulletKeywords: [
      ["first", "second", "recommend", "suggest", "start"],
      ["because", "help", "improve", "result", "so"],
      ["you can", "believe", "keep", "confident", "succeed"],
    ],
    prepSec: 30,
    speakSec: 90,
    difficulty: 2,
  },
  {
    slug: "s2-solved-problem",
    skill: "S",
    taskType: "S2",
    title: "A problem you solved",
    body: "Talk about a time you solved a difficult problem at work, school, or home. Describe what happened and what you learned.",
    bullets: ["Describe the situation", "Explain what you did", "Say what you learned"],
    bulletKeywords: [
      ["problem", "situation", "happened", "when"],
      ["decided", "solution", "fixed", "asked", "changed"],
      ["learned", "realised", "lesson", "now"],
    ],
    prepSec: 30,
    speakSec: 60,
    difficulty: 1,
  },
  {
    slug: "s3-market-scene",
    skill: "S",
    taskType: "S3",
    title: "A busy market",
    body: "Imagine a busy outdoor market on a sunny Saturday: colourful fruit stalls, a musician, children with balloons, and a long line at a coffee cart. Describe the scene in detail.",
    bullets: ["Describe the setting", "Describe two or three people", "Suggest what might happen next"],
    bulletKeywords: [
      ["market", "sunny", "stalls", "crowd", "outdoor"],
      ["vendor", "children", "musician", "line", "coffee"],
      ["next", "might", "probably", "soon", "will"],
    ],
    prepSec: 30,
    speakSec: 60,
    difficulty: 1,
  },
  {
    slug: "s4-classroom-future",
    skill: "S",
    taskType: "S4",
    title: "Classrooms in ten years",
    body: "Predict how classrooms will change in the next ten years. Think about technology, teachers, and how students will learn.",
    bullets: ["Make two or three predictions", "Give reasons for each", "Say whether the change is positive"],
    bulletKeywords: [
      ["predict", "will", "future", "ten years", "change"],
      ["because", "technology", "online", "teacher", "reason"],
      ["positive", "however", "risk", "better", "worse"],
    ],
    prepSec: 30,
    speakSec: 60,
    difficulty: 2,
  },
  {
    slug: "s5-two-job-offers",
    skill: "S",
    taskType: "S5",
    title: "Two job offers",
    body: "A friend has two job offers: a higher-paying job with a long commute, or a lower-paying job close to home with flexible hours. Compare the options and persuade your friend to choose one.",
    bullets: ["Compare the two options", "Give your recommendation", "Address the main objection"],
    bulletKeywords: [
      ["salary", "commute", "flexible", "option", "compare"],
      ["recommend", "choose", "better", "should"],
      ["however", "admittedly", "although", "worry", "but"],
    ],
    prepSec: 60,
    speakSec: 60,
    difficulty: 3,
  },
  {
    slug: "s6-missed-deadline",
    skill: "S",
    taskType: "S6",
    title: "The missed deadline",
    body: "You missed an important deadline because a family emergency took you out of town. Explain the situation to your manager and propose how to fix it.",
    bullets: ["Explain what happened", "Take responsibility", "Propose a clear recovery plan"],
    bulletKeywords: [
      ["missed", "deadline", "emergency", "family", "away"],
      ["apologise", "responsibility", "sorry", "understand"],
      ["plan", "will", "finish", "by", "update", "today"],
    ],
    prepSec: 60,
    speakSec: 60,
    difficulty: 3,
  },
  {
    slug: "s7-car-free-downtown",
    skill: "S",
    taskType: "S7",
    title: "Car-free downtown",
    body: "Some cities want to ban private cars from the downtown core. Do you support this idea? Give your opinion and support it.",
    bullets: ["State your opinion clearly", "Give two reasons with examples", "Acknowledge the other side"],
    bulletKeywords: [
      ["agree", "disagree", "support", "opinion", "believe"],
      ["because", "safety", "pollution", "business", "example"],
      ["however", "admittedly", "concern", "but", "although"],
    ],
    prepSec: 30,
    speakSec: 90,
    difficulty: 3,
  },
  {
    slug: "s8-found-wallet",
    skill: "S",
    taskType: "S8",
    title: "The wallet on the bus",
    body: "You found a wallet on the bus with cash, a bank card, and an address inside. Describe the situation and explain what you would do step by step.",
    bullets: ["Describe what you found", "Explain your first action", "Say how you would return it"],
    bulletKeywords: [
      ["wallet", "bus", "cash", "card", "address"],
      ["first", "check", "call", "police", "station"],
      ["return", "contact", "visit", "owner", "identity"],
    ],
    prepSec: 30,
    speakSec: 60,
    difficulty: 2,
  },
];
