export interface LeadRecord {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string | null;
  status: string;
  source: string;
  value: number;
  lastContact: string;
  nextFollowUp: string;
  disposition: string | null;
  assignedTo: string;
  assignedUserId?: string | null;
  notes: string;
  city: string;
  createdAt: string;
  updatedAt?: string;
}

export interface FollowUpRecord {
  id: string;
  code: string;
  leadId: string;
  leadName: string;
  phone: string;
  type: string;
  dueAt: string;
  dueAtIso?: string | null;
  needsDate?: boolean;
  bucket?: "done" | "overdue" | "today" | "upcoming" | "needs_date";
  status: string;
  template?: string | null;
  createdAt?: string;
}

export interface TeamMemberRecord {
  id: string;
  name: string;
  role: string;
  calls: number;
  connects: number;
  connectRate?: number;
  conversion: number;
  avatar: string | null;
}

export interface CallLogRecord {
  id: string;
  leadId: string;
  userId?: string | null;
  phone: string;
  durationSeconds: number;
  disposition: string;
  notes: string;
  createdAt: string;
  lead?: {
    id: string;
    code: string;
    name: string;
    phone: string;
  };
}
