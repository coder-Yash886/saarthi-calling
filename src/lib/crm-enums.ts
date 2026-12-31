export const VALID_LEAD_STATUSES = [
  "new",
  "contacted",
  "site-visit",
  "negotiation",
  "closed-won",
  "closed-lost",
  "not-reachable",
] as const;

export type LeadStatus = (typeof VALID_LEAD_STATUSES)[number];

export function isValidLeadStatus(value: string): value is LeadStatus {
  return (VALID_LEAD_STATUSES as readonly string[]).includes(value);
}

export interface DispositionMeta {
  connected: boolean;
  leadStatus?: LeadStatus;
  label: string;
}

export const CALL_DISPOSITIONS: Record<string, DispositionMeta> = {
  interested: { connected: true, leadStatus: "contacted", label: "Interested" },
  "site-visit-scheduled": {
    connected: true,
    leadStatus: "site-visit",
    label: "Site Visit Scheduled",
  },
  "callback-requested": {
    connected: true,
    leadStatus: "contacted",
    label: "Callback Requested",
  },
  negotiation: { connected: true, leadStatus: "negotiation", label: "Negotiation" },
  "closed-won": { connected: true, leadStatus: "closed-won", label: "Closed Won" },
  "closed-lost": { connected: true, leadStatus: "closed-lost", label: "Closed Lost" },
  answered: { connected: true, label: "Answered" },
  busy: { connected: false, label: "Busy" },
  "no-answer": { connected: false, label: "No Answer" },
  "not-reachable": {
    connected: false,
    leadStatus: "not-reachable",
    label: "Not Reachable",
  },
  failed: { connected: false, label: "Failed" },
  voicemail: { connected: false, label: "Voicemail" },
};

export function getDispositionMeta(disposition: string): DispositionMeta | null {
  return CALL_DISPOSITIONS[disposition] ?? null;
}
