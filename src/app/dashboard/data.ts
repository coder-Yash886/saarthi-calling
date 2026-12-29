export type Counts = { total: number; resolved: number; escalated: number };
export type Call = {
  id: string;
  clip?: string;
  details?: {
    direction: string;
    version: number;
    phone: string;
    facility: string;
    facilityId: string;
    outcome: string;
    summary: string;
    callback: string;
    dnd: boolean;
    recording: string;
    retry: number;
    duration: number;
    failure: string;
    nextAction: string;
    connectivity: string;
    interaction: string;
  };
  agent: string;
  caller: string;
  status: string;
  elapsed: number;
  transcript: [string, string][];
};
export type Report = {
  due?: number;
  hasCalls?: boolean;
  account?: { name: string; email: string; role?: string };
  demo?: boolean;

  monthly: (Counts & { m: number })[];
  previous: Counts;
  agents: (Counts & { agent: string; role?: string; active: number })[];
  active: Call[];
  recent: Call[];
  quality: number[];
  heat: { d: number; h: number; n: number }[];
  notes: { id: number; note: string }[];
};
export const monthNames =
  "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
export function series(report: Report) {
  return monthNames.map((month, i) => {
    const row = report.monthly.find((r) => r.m === i + 1);
    return {
      month,
      total: Number(row?.total || 0),
      resolved: Number(row?.resolved || 0),
      escalated: Number(row?.escalated || 0),
    };
  });
}
