export type SeedTone = "formal" | "informal" | "neutral";

export interface SeedPrompt {
  slug: string;
  skill: "W";
  taskType: "T1" | "T2";
  title: string;
  body: string;
  bullets: string[];
  bulletKeywords: string[][];
  tone: SeedTone;
  difficulty: number;
}

export const WRITING_PROMPTS: SeedPrompt[] = [
  {
    slug: "w1-building-noise",
    skill: "W",
    taskType: "T1",
    title: "Building noise complaint",
    body: "You live in an apartment building. Construction noise has disturbed your family for three weeks. Write an email to the building manager.",
    bullets: [
      "Describe the noise problem and when it happens",
      "Explain how it affects your family",
      "Request two specific actions with a deadline",
    ],
    bulletKeywords: [
      ["noise", "construction", "drilling"],
      ["children", "sleep", "school", "family"],
      ["contractor", "notice", "deadline", "Friday"],
    ],
    tone: "formal",
    difficulty: 2,
  },
  {
    slug: "w1-damaged-delivery",
    skill: "W",
    taskType: "T1",
    title: "Damaged delivery refund",
    body: "You ordered a desk lamp online. It arrived cracked and the replacement box was crushed. Write an email to customer service.",
    bullets: [
      "Give order details and describe the damage",
      "Explain the inconvenience caused",
      "Request a refund or replacement by a specific date",
    ],
    bulletKeywords: [
      ["order", "arrived", "damaged", "cracked"],
      ["inconvenience", "delay", "unable", "work"],
      ["refund", "replacement", "Friday", "deadline"],
    ],
    tone: "formal",
    difficulty: 2,
  },
  {
    slug: "w1-housewarming",
    skill: "W",
    taskType: "T1",
    title: "Housewarming invitation",
    body: "Write an email to a close friend inviting them to your housewarming party.",
    bullets: [
      "Give the date, time and address",
      "Explain why you want them there",
      "Ask them to bring a dish and confirm attendance",
    ],
    bulletKeywords: [
      ["Saturday", "address", "date", "7"],
      ["want", "friend", "celebrate", "missed"],
      ["dish", "bring", "confirm", "RSVP"],
    ],
    tone: "informal",
    difficulty: 1,
  },
  {
    slug: "w1-restaurant-complaint",
    skill: "W",
    taskType: "T1",
    title: "Restaurant complaint",
    body: "You had a reservation at a restaurant. Your table was 45 minutes late and the food was cold. Write to the manager.",
    bullets: [
      "Describe what went wrong",
      "Explain the impact on your evening",
      "Request a specific resolution",
    ],
    bulletKeywords: [
      ["reservation", "late", "cold", "table"],
      ["evening", "guests", "disappointed", "occasion"],
      ["refund", "voucher", "apology", "resolution"],
    ],
    tone: "formal",
    difficulty: 2,
  },
  {
    slug: "w1-professor-extension",
    skill: "W",
    taskType: "T1",
    title: "Assignment extension request",
    body: "You need more time for a course assignment because of a family emergency. Write an email to your professor.",
    bullets: [
      "Explain the situation briefly",
      "State your current progress",
      "Propose a new deadline",
    ],
    bulletKeywords: [
      ["family", "emergency", "hospital", "situation"],
      ["progress", "draft", "completed", "research"],
      ["deadline", "extension", "Friday", "week"],
    ],
    tone: "formal",
    difficulty: 3,
  },
  {
    slug: "w1-landlord-heater",
    skill: "W",
    taskType: "T1",
    title: "Broken heater",
    body: "Your apartment heater stopped working in winter. Write an email to your landlord.",
    bullets: [
      "Describe the problem and when it started",
      "Explain the effect on your household",
      "Request a repair visit and confirm a time",
    ],
    bulletKeywords: [
      ["heater", "heat", "broken", "stopped"],
      ["cold", "children", "temperature", "family"],
      ["repair", "technician", "visit", "tomorrow"],
    ],
    tone: "formal",
    difficulty: 2,
  },
  {
    slug: "w2-bike-lanes",
    skill: "W",
    taskType: "T2",
    title: "Bike lanes or parking",
    body: "Survey: Should the city build more bike lanes or add more parking spaces? Choose one option and support your choice.",
    bullets: [
      "State your choice",
      "Give two or three reasons with examples",
      "Acknowledge the other option briefly",
    ],
    bulletKeywords: [
      ["bike", "lanes", "parking"],
      ["traffic", "safety", "climate", "commute"],
      ["parking", "however", "admittedly", "although"],
    ],
    tone: "neutral",
    difficulty: 2,
  },
  {
    slug: "w2-work-from-home",
    skill: "W",
    taskType: "T2",
    title: "Work from home or office",
    body: "Survey: Would you prefer to work from home or in an office? Choose one option and support your choice.",
    bullets: [
      "State your preference",
      "Give two or three reasons with examples",
      "Concede one benefit of the other option",
    ],
    bulletKeywords: [
      ["home", "office"],
      ["commute", "focus", "family", "productivity"],
      ["however", "admittedly", "colleagues", "team"],
    ],
    tone: "neutral",
    difficulty: 2,
  },
  {
    slug: "w2-transit-fares",
    skill: "W",
    taskType: "T2",
    title: "Transit fares or service",
    body: "Survey: Should the city raise transit fares to expand service, or keep fares low and limit expansion? Choose one option.",
    bullets: [
      "State your position",
      "Support it with two or three reasons and examples",
      "Acknowledge the trade-off",
    ],
    bulletKeywords: [
      ["fare", "fares", "transit"],
      ["service", "expansion", "buses", "reliable"],
      ["trade-off", "however", "admittedly", "cost"],
    ],
    tone: "neutral",
    difficulty: 3,
  },
  {
    slug: "w2-online-university",
    skill: "W",
    taskType: "T2",
    title: "Online or in-person classes",
    body: "Survey: Should universities offer more online courses or keep most classes in person? Choose one option.",
    bullets: [
      "State your position",
      "Give two or three reasons with examples",
      "Acknowledge the other side",
    ],
    bulletKeywords: [
      ["online", "in person", "courses"],
      ["flexible", "access", "commute", "learning"],
      ["however", "admittedly", "social", "campus"],
    ],
    tone: "neutral",
    difficulty: 2,
  },
];

export interface SeedChecklistItem {
  skill: "W";
  taskType: string;
  code: string;
  label: string;
  rule: Record<string, string | number | boolean>;
}

export const CHECKLIST_ITEMS: SeedChecklistItem[] = [
  { skill: "W", taskType: "T1", code: "W_WORDS", label: "150–200 words", rule: { min: 150, max: 200 } },
  { skill: "W", taskType: "T1", code: "W_PARAGRAPHS", label: "3–4 paragraphs", rule: { min: 3 } },
  { skill: "W", taskType: "T1", code: "W_CONNECTORS", label: "3+ varied connectors", rule: { minUnique: 3 } },
  { skill: "W", taskType: "T1", code: "W_VAGUE", label: "No vague words", rule: { banned: true } },
  { skill: "W", taskType: "T1", code: "W_MECHANICS", label: "0 spelling/punctuation flags", rule: { strict: true } },
  { skill: "W", taskType: "T1", code: "W_TONE", label: "Tone matches recipient", rule: { strict: true } },
  { skill: "W", taskType: "T1", code: "W_BULLETS", label: "All prompt bullets covered", rule: { required: true } },
  { skill: "W", taskType: "T2", code: "W2_WORDS", label: "150–200 words", rule: { min: 150, max: 200 } },
  { skill: "W", taskType: "T2", code: "W2_PARAGRAPHS", label: "3+ paragraphs", rule: { min: 3 } },
  { skill: "W", taskType: "T2", code: "W2_CONNECTORS", label: "3+ varied connectors", rule: { minUnique: 3 } },
  { skill: "W", taskType: "T2", code: "W2_VAGUE", label: "No vague words", rule: { banned: true } },
  { skill: "W", taskType: "T2", code: "W2_MECHANICS", label: "0 spelling/punctuation flags", rule: { strict: true } },
  { skill: "W", taskType: "T2", code: "W2_BULLETS", label: "All prompt bullets covered", rule: { required: true } },
];
