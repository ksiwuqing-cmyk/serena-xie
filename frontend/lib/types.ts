// Shared domain types — mirror the MVP API (spikes/mvp-scaffold) shapes.

export type BillCategory =
  | "electricity"
  | "water"
  | "gas"
  | "council"
  | "body_corp"
  | "land_tax"
  | "internet"
  | "insurance"
  | "mortgage"
  | "repair"
  | "property_management"
  | "other";

export type BillStatus = "pending" | "accepted" | "review" | "rejected";

export interface Property {
  id: string;
  name?: string;
  address: string;
  owner: string;
  // UI-only enrichments (from mock in the prototype; optional when real-only)
  purchase_date?: string | null;
  current_value?: number;
  rental_income?: number;
  suburb?: string;
  state?: string;
  occupancy?: "tenant" | "vacant" | "owner";
  loan_balance?: number;
  ytd_expenses?: number;
  cap_growth?: number; // %
}

export interface Bill {
  id: string;
  source_file: string;
  issuer: string;
  category: BillCategory;
  amount: number;
  currency: string;
  due_date: string | null;
  gst: number | null;
  reference: string | null;
  property_id: string | null;
  confidence: number;
  status: BillStatus;
  needs_review: boolean;
  is_duplicate: boolean;
  is_anomaly: boolean;
  anomaly_reason: string | null;
}

export interface Stats {
  total_properties: number;
  total_bills: number;
  pending_review: number;
  accepted: number;
  rejected: number;
  duplicates: number;
  anomalies: number;
  total_amount: number;
}

// AI Assistant message
export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  ts: number;
}

// Dashboard timeline entries
export interface Reminder {
  id: string;
  property_id: string | null;
  title: string;
  due: string; // ISO
  kind: "today" | "tomorrow" | "overdue" | "soon";
  amount?: number;
}

export interface Insight {
  id: string;
  tone: "info" | "warn" | "good";
  text: string;
}
