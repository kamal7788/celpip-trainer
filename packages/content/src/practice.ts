export interface SeedQuestion {
  prompt: string;
  options: string[];
  answer: number;
  explanation?: string;
}

export interface SeedQuestionSet {
  slug: string;
  skill: "L" | "R";
  taskType: string;
  title: string;
  passage: string;
  difficulty: number;
  questions: SeedQuestion[];
}

export const LISTENING_SETS: SeedQuestionSet[] = [
  {
    slug: "l1-library-renovation",
    skill: "L",
    taskType: "L1",
    title: "Library renovation announcement",
    difficulty: 1,
    passage:
      "Good morning, everyone. This is a message for all library members about our upcoming renovation. The main library on King Street will close for repairs from Monday, March seventh, until Friday, April fifteenth. During this period, the branch on Pine Avenue will stay open from nine in the morning until eight in the evening, and it will offer all the same services, including printing and study rooms. If you have books on hold, they will be moved to the Pine Avenue branch automatically. Please note that the drop box at the main entrance will not be available, so returns should be made inside the branch. We are also extending the borrowing period from two weeks to four weeks for the duration of the closure. If you have questions, please call the library information line at five five five, zero one two three. Thank you for your patience, and we look forward to welcoming you back in the spring.",
    questions: [
      {
        prompt: "Why is the main library closing?",
        options: ["For repairs", "For a holiday", "For a sale", "For a staff meeting"],
        answer: 0,
      },
      {
        prompt: "When does the closure begin?",
        options: ["March 7", "March 15", "April 1", "April 15"],
        answer: 0,
      },
      {
        prompt: "Which branch stays open during the closure?",
        options: ["King Street", "Pine Avenue", "Park Road", "Market Square"],
        answer: 1,
      },
      {
        prompt: "How late is the open branch on weekdays?",
        options: ["6 p.m.", "7 p.m.", "8 p.m.", "9 p.m."],
        answer: 2,
      },
      {
        prompt: "What happens to books on hold?",
        options: ["They are cancelled", "They move to Pine Avenue", "They are returned to the publisher", "They stay at King Street"],
        answer: 1,
      },
      {
        prompt: "Where should members return books?",
        options: ["At the main drop box", "Inside the branch", "At the city office", "By mail"],
        answer: 1,
      },
      {
        prompt: "How long can members borrow books during the closure?",
        options: ["One week", "Two weeks", "Three weeks", "Four weeks"],
        answer: 3,
      },
      {
        prompt: "What should people do with questions?",
        options: ["Send an email", "Visit the website", "Call the information line", "Ask at the main entrance"],
        answer: 2,
      },
    ],
  },
  {
    slug: "l2-garden-orientation",
    skill: "L",
    taskType: "L2",
    title: "Community garden orientation",
    difficulty: 2,
    passage:
      "Welcome to the Riverbend Community Garden. My name is Dana, and I coordinate the volunteer program. Before we start, here are a few important details. Each volunteer is assigned one raised bed near the east fence, and your tools are stored in the green shed beside the compost area. Please sign the tool log every time you borrow something, because we lost three shovels last month. Watering is allowed before ten in the morning or after six in the evening, when the sun is not too strong. The garden is open every day from sunrise to sunset, but the gate is locked on Wednesday afternoons for maintenance. On the first Saturday of each month, we hold a shared harvest lunch at noon; bring a dish if you can, but it is not required. Finally, if you see damaged plants or pests, take a photo and send it to the garden email address on the notice board. Do not use pesticides without talking to me first. Any questions?",
    questions: [
      {
        prompt: "Who is speaking?",
        options: ["A garden volunteer coordinator", "A city planner", "A shop owner", "A teacher"],
        answer: 0,
      },
      {
        prompt: "Where are the tools kept?",
        options: ["In the east fence", "In the green shed", "In the compost area", "At the main gate"],
        answer: 1,
      },
      {
        prompt: "Why must volunteers sign the tool log?",
        options: ["To pay a fee", "Because tools were lost", "To reserve a bed", "To book the shed"],
        answer: 1,
      },
      {
        prompt: "When is watering allowed?",
        options: ["At noon", "Before 10 a.m. or after 6 p.m.", "Only on Saturdays", "Any time"],
        answer: 1,
      },
      {
        prompt: "When is the gate locked?",
        options: ["Sunday mornings", "Wednesday afternoons", "Friday evenings", "The first Saturday"],
        answer: 1,
      },
      {
        prompt: "What happens on the first Saturday of the month?",
        options: ["A tool sale", "A shared harvest lunch", "A pest inspection", "A gate repair"],
        answer: 1,
      },
      {
        prompt: "What should volunteers do about pests?",
        options: ["Use pesticides immediately", "Ignore them", "Take a photo and email the garden", "Call the city"],
        answer: 2,
      },
      {
        prompt: "What does Dana say about pesticides?",
        options: ["Use them freely", "Ask her first", "Only use them in summer", "They are required"],
        answer: 1,
      },
    ],
  },
];

export const READING_SETS: SeedQuestionSet[] = [
  {
    slug: "r1-urban-trees",
    skill: "R",
    taskType: "R1",
    title: "The value of urban trees",
    difficulty: 2,
    passage:
      "Cities are increasingly treating trees as infrastructure rather than decoration. A mature street tree can intercept thousands of litres of rainwater each year, reducing pressure on storm drains during heavy storms. Trees also lower surface temperatures: shaded asphalt can be ten to fifteen degrees cooler than exposed pavement, which matters during heat waves that disproportionately affect older residents and people without air conditioning. Research on shopping districts has found that customers are willing to spend more time on tree-lined streets, and some studies report higher sales. Yet planting a tree is the easy part. Maintenance is where many programs fail. Young trees need regular watering for the first three years, and pruning must be done by trained staff to avoid dangerous branches. Budgets often cover planting but not long-term care, so survival rates fall. Some cities now require developers to fund a maintenance account for every tree they plant, an approach that shifts the cost to those who benefit most from new construction. Critics argue that such fees slow housing projects, but supporters say the alternative, losing trees after a few summers, wastes both money and the environmental benefits the planting was meant to deliver.",
    questions: [
      {
        prompt: "What is the main idea of the passage?",
        options: ["Trees are mainly decorative", "Cities should treat trees as infrastructure with long-term care", "Developers should stop planting trees", "Storm drains are more important than trees"],
        answer: 1,
      },
      {
        prompt: "How do trees help during heavy storms?",
        options: ["They block wind", "They absorb rainwater", "They cool the air", "They reduce traffic"],
        answer: 1,
      },
      {
        prompt: "Why does shade matter during heat waves?",
        options: ["It makes streets prettier", "It lowers surface temperatures", "It increases sales", "It reduces pruning"],
        answer: 1,
      },
      {
        prompt: "What does research on shopping districts suggest?",
        options: ["Trees reduce sales", "Customers spend more time on tree-lined streets", "Trees cause parking problems", "Shops prefer bare streets"],
        answer: 1,
      },
      {
        prompt: "According to the passage, what is the hardest part of urban tree programs?",
        options: ["Buying trees", "Choosing locations", "Long-term maintenance", "Advertising"],
        answer: 2,
      },
      {
        prompt: "Why do survival rates sometimes fall?",
        options: ["Trees are planted too deep", "Budgets cover planting but not care", "Cities plant too many trees", "Residents remove them"],
        answer: 1,
      },
      {
        prompt: "What do some cities require from developers?",
        options: ["Free trees for residents", "A maintenance account for each tree", "Larger parking lots", "Annual reports"],
        answer: 1,
      },
      {
        prompt: "What is the critics' concern about the fees?",
        options: ["They are too low", "They slow housing projects", "They harm trees", "They are hard to collect"],
        answer: 1,
      },
    ],
  },
  {
    slug: "r2-remote-work-policy",
    skill: "R",
    taskType: "R2",
    title: "A new remote work policy",
    difficulty: 2,
    passage:
      "To: All staff\nFrom: People Operations\nSubject: Updated hybrid work policy\n\nStarting next quarter, employees may work remotely up to three days per week, provided that their team has at least one shared in-office day. Managers will publish team schedules two weeks in advance. The change follows a six-month pilot in which 68 percent of participants reported better focus at home, while 54 percent said they missed informal conversations with colleagues. Meeting rooms will be reduced from twelve to eight, and the freed space will become quiet rooms for video calls and focused work. Employees who work remotely must remain reachable during core hours, from ten in the morning to three in the afternoon, and must attend client meetings in person when requested. Home internet costs will not be reimbursed, but the company will provide a one-time allowance of three hundred dollars for equipment. Staff who joined during the pilot and have not yet received onboarding in the office must complete a half-day session before their first remote week. Questions can be sent to the People Operations mailbox before the end of the month.",
    questions: [
      {
        prompt: "What is the maximum number of remote days per week?",
        options: ["One", "Two", "Three", "Five"],
        answer: 2,
      },
      {
        prompt: "What must each team have?",
        options: ["A weekly video call", "At least one shared in-office day", "A new manager", "A quiet room"],
        answer: 1,
      },
      {
        prompt: "How far in advance are team schedules published?",
        options: ["One week", "Two weeks", "One month", "One quarter"],
        answer: 1,
      },
      {
        prompt: "What did most pilot participants report?",
        options: ["Better focus at home", "More meetings", "Lower pay", "Worse internet"],
        answer: 0,
      },
      {
        prompt: "What will happen to meeting rooms?",
        options: ["They will increase", "They will be reduced", "They will move floors", "They will be rented out"],
        answer: 1,
      },
      {
        prompt: "What are core hours?",
        options: ["9 a.m. to 5 p.m.", "10 a.m. to 3 p.m.", "8 a.m. to noon", "Noon to 6 p.m."],
        answer: 1,
      },
      {
        prompt: "What equipment support is offered?",
        options: ["Monthly internet payment", "A one-time three-hundred-dollar allowance", "A company phone", "Free coffee"],
        answer: 1,
      },
      {
        prompt: "What must new staff do before their first remote week?",
        options: ["Submit a schedule", "Complete a half-day office onboarding", "Buy a desk", "Meet a client"],
        answer: 1,
      },
    ],
  },
];
