import type { Call, Report } from "./data";

const levels = [
  "00122222210",
  "00122422200",
  "01122442110",
  "01122242210",
  "00122421100",
  "01122422100",
  "00122422200",
];
const services = [
  ["Hospital Calling Agent", "Appointments"],
  ["General Agent", "Customer support"],
  ["Collaboration Agent", "Partnerships"],
  ["MoU Agent", "Agreements"],
] as const;

// Presentation fixtures never go through the call ingestion API.
export function preview(year: number, beat = 0): Report {
  const scale = Math.pow(0.92, 2026 - year);
  const count = (n: number) => Math.round(n * scale);
  const resolved = [
    850, 1180, 1550, 1120, 1120, 1360, 1190, 1190, 865, 865, 1150, 1690,
  ];
  const escalated = [
    750, 750, 875, 875, 680, 685, 520, 520, 745, 745, 520, 640,
  ];
  // Allocate the last rounding unit by cumulative weight so every view reconciles.
  function distribute(total: number, weights: number[]) {
    const sum = weights.reduce((a, b) => a + b, 0);
    let cumulative = 0;
    return weights.map((n) => {
      const previous = Math.round((total * cumulative) / sum);
      cumulative += n;
      return Math.round((total * cumulative) / sum) - previous;
    });
  }
  const total = count(12480),
    handled = count(5380),
    escalations = count(3100);
  const missed = total - handled - escalations;
  const byMonth = distribute(handled, resolved);
  const transfers = distribute(escalations, escalated);
  const other = distribute(
    missed,
    [1480, 1480, 1130, 1130, 1480, 1480, 950, 950, 600, 600, 675, 850],
  );
  const grid = distribute(
    total,
    levels
      .join("")
      .split("")
      .map((n) => [18, 75, 155, 185, 245][+n]),
  );
  const team = distribute(handled, [1800, 1410, 1200, 970]);
  const assisted = distribute(escalations, [740, 810, 700, 850]);
  const unanswered = distribute(missed, [1150, 925, 1000, 925]);
  const active = simulatedCalls(beat);
  return {
    demo: true,
    previous: {
      total: count(11740),
      resolved: count(5816),
      escalated: count(2916),
    },
    monthly: byMonth.map((n, i) => ({
      m: i + 1,
      total: n + transfers[i] + other[i],
      resolved: n,
      escalated: transfers[i],
    })),
    quality: [98, 60, 82, 65, 83],
    heat: grid.map((n, i) => ({
      d: Math.floor(i / 11) + 1,
      h: 11 + (i % 11),
      n,
    })),
    agents: services.map(([agent, role], i) => ({
      agent,
      role,
      total: team[i] + assisted[i] + unanswered[i],
      resolved: team[i],
      escalated: assisted[i],
      active: 1,
    })),
    active,
    recent: [...active, ...examples],
    notes: [
      {
        id: 1,
        note: "For hospital appointments, confirm the department and preferred time before booking.",
      },
      {
        id: 2,
        note: "If a customer asks to speak to a person, offer a transfer and summarise the issue for the teammate.",
      },
      {
        id: 3,
        note: "Confirm the date, time and time zone before ending a callback request.",
      },
    ],
  };
}

const examples: Call[] = (
  [
    [
      1,
      "Anika Roy",
      "escalated",
      "Can someone help with my invoice?",
      "I’ll connect you with billing.",
    ],
    [
      0,
      "Aditya Das",
      "resolved",
      "Can I move my appointment to Friday?",
      "Your visit is now scheduled for Friday at 10 AM.",
    ],
    [
      2,
      "Nisha Patel",
      "resolved",
      "Where can I send a workshop proposal?",
      "Please email our team at support@karyasaarthi.com.",
    ],
    [
      3,
      "Rohan Kumar",
      "escalated",
      "We need to revise the renewal clause.",
      "I’ll connect you with our agreements team.",
    ],
    [
      1,
      "Tara Singh",
      "resolved",
      "How do I reset my password?",
      "Choose Forgot password on the sign-in page.",
    ],
  ] as const
).map(([index, caller, status, question, answer], i): Call => ({
  id: String(i),
  agent: services[index][0],
  caller: caller,
  status: status,
  elapsed: i === 0 ? 156 : 55 + 19 * i,
  transcript: [
    ["agent", "Hello, I’m Saarthi, an AI assistant. How can I help?"],
    ["caller", question],
    ["agent", answer],
  ],
}));

const scenarios = [
  [
    0,
    "Meera Joshi",
    "Is there an appointment tomorrow?",
    "Which department would you like to visit?",
    "Dermatology, before noon.",
    "There’s a slot at 10 AM. Should I reserve it?",
  ],
  [
    2,
    "Priya Shah",
    "Can we discuss campus collaboration?",
    "What kind of event do you have in mind?",
    "A coding workshop for our students.",
    "Would tomorrow at 5 PM work for a planning call?",
  ],
  [
    3,
    "Kabir Rao",
    "Who should sign the MoU?",
    "Which institution is this for?",
    "Riverside College.",
    "I’ll check the signatory details in your draft.",
  ],
  [
    1,
    "Dev Singh",
    "Can you help me get an invoice?",
    "Which month do you need?",
    "Last month, please.",
    "Open Billing and select the month to download it.",
  ],
  [
    0,
    "Ira Gupta",
    "How do I reschedule my visit?",
    "Which day would suit you?",
    "Next Monday, after lunch.",
    "I can check the afternoon slots for you.",
  ],
  [
    2,
    "Arjun Sen",
    "Do you host workshops?",
    "Yes. How many students are joining?",
    "About sixty students.",
    "I’ll check availability with the workshop team.",
  ],
  [
    3,
    "Sara Ali",
    "Can we renew our agreement?",
    "When does the current term end?",
    "At the end of June.",
    "I’ll ask the agreements team for the renewal form.",
  ],
  [
    1,
    "Neil Roy",
    "I need help signing in.",
    "Can you access your work email?",
    "Yes, I can.",
    "Select Forgot password and check your inbox.",
  ],
  [
    0,
    "Riya Das",
    "Where is the outpatient counter?",
    "Which entrance are you near?",
    "The main gate.",
    "The reception desk is straight ahead on the left.",
  ],
  [
    2,
    "Ishan Jain",
    "Can we arrange an industry visit?",
    "Which week are you considering?",
    "First week of May.",
    "I’ll request dates from our partnerships team.",
  ],
  [
    3,
    "Pari Shah",
    "Can we update our draft?",
    "What should we change?",
    "The name of our coordinator.",
    "I’ll share that request with the review team.",
  ],
  [
    1,
    "Aman Rao",
    "Can I speak to support?",
    "Is this about your workspace?",
    "Yes, I need to add a teammate.",
    "I’ll connect you with the support desk.",
  ],
] as const;
function simulatedCalls(beat: number): Call[] {
  return scenarios.map(([service, caller], i) => {
    const step = (beat + i * 5) % 12;
    const transcript = workflows[i].lines;
    return {
      id: "sim-" + i,
      agent: services[service][0],
      caller,
      status: ["listening", "understanding", "responding", "responding"][
        step % 4
      ],
      elapsed: 156 + i * 13 + beat * 3,
      transcript: transcript.slice(0, 2 + Math.floor(step / 2)),
    };
  });
}

const goals = [
  "Book an appointment",
  "Plan a campus collaboration",
  "Confirm MoU signatories",
  "Handle invoice requests",
  "Reschedule a visit",
  "Organise a workshop",
  "Renew an agreement",
  "Help with sign-in",
  "Guide hospital visitors",
  "Plan an industry visit",
  "Update a draft",
  "Connect to support",
];
export const workflows = scenarios.map(
  ([service, , question, answer, followup, reply], index) => ({
    agent: services[service][0],
    goal: goals[index],
    clip: "sim-" + index,
    lines: [
      ["agent", "Hello, I’m Saarthi, an AI assistant. How can I help?"],
      ["caller", question],
      ["agent", answer],
      ["caller", followup],
      ["agent", reply],
      ["caller", "Yes, please. Thank you."],
      ["agent", "You’re welcome. I’ll send the details shortly."],
    ] as Call["transcript"],
  }),
);
