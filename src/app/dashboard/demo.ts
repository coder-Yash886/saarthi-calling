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
const conversation: Call = {
  id: "order",
  agent: "Maya AI",
  caller: "Johnson",
  elapsed: 156,
  status: "listening",
  transcript: [
    ["caller", "My order hasn’t arrived yet. Can you check where it is?"],
    [
      "agent",
      "Let me check your order status. I’ll be right back with an update. Just give me a moment.",
    ],
  ],
};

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
    agents: ["Maya", "Alex", "Nova", "Rexo"].map((name, i) => ({
      agent: name + " AI",
      role: i === 1 ? "Delivery Support" : "Customer Support",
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
        note: "Before looking up an order, confirm the order number and ask when delivery was expected.",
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

const examples: Call[] = [
  conversation,
  ...[
    [
      "Nova",
      "Priya Shah",
      "responding",
      "Can I schedule a call tomorrow?",
      "Yes. Would 5 PM work for you?",
    ],
    [
      "Rexo",
      "Kabir Rao",
      "understanding",
      "Does this plan include six users?",
      "Let me check which plan you have.",
    ],
    [
      "Alex",
      "Anika Roy",
      "escalated",
      "My parcel was delivered to the wrong address.",
      "I’ll connect you with the delivery team.",
    ],
    [
      "Maya",
      "Aditya Das",
      "resolved",
      "How can I get my invoice?",
      "Open your order and select Download invoice.",
    ],
    [
      "Nova",
      "Nisha Patel",
      "resolved",
      "Can I change my appointment?",
      "Yes, I’ve moved it to Tuesday at four.",
    ],
    [
      "Rexo",
      "Rohan Kumar",
      "escalated",
      "I need help with a duplicate payment.",
      "I’ll transfer this to billing.",
    ],
    [
      "Alex",
      "Tara Singh",
      "resolved",
      "Where is my parcel?",
      "It’s out for delivery today.",
    ],
  ].map(([agent, caller, status, question, answer], i): Call => ({
    id: String(i),
    agent: agent + " AI",
    caller,
    status,
    elapsed: 55 + 19 * i,
    transcript: [
      ["agent", "Hello, I’m " + agent + ", an AI assistant. How can I help?"],
      ["caller", question],
      ["agent", answer],
    ],
  })),
];
