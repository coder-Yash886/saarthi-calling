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
export function preview(year: number): Report {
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
      active: i === 1 ? 0 : 1,
    })),
    active: examples.slice(0, 3),
    recent: examples,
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
      0,
      "Meera Joshi",
      "listening",
      "Is there an appointment available tomorrow morning?",
      "Which department would you like to visit?",
    ],
    [
      2,
      "Priya Shah",
      "responding",
      "Could we discuss a campus collaboration?",
      "Would tomorrow at 5 PM work for a call with our partnerships team?",
    ],
    [
      3,
      "Kabir Rao",
      "understanding",
      "Who should sign the MoU?",
      "I’ll check the signatory details in your draft.",
    ],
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
