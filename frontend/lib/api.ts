// API client for the PropFin MVP backend (spikes/mvp-scaffold).
// Pages call these and fall back to mock data when the backend is unreachable.
import { PROPERTIES } from "./mock";
import type { Property } from "./types";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

export interface ApiProperty {
  id: string;
  name: string;
  address: string;
  owner: string;
  created_at: string | null;
}

export interface ApiBill {
  id: string;
  source_file: string;
  issuer: string | null;
  category: string;
  amount: number | null;
  currency: string;
  due_date: string | null;
  gst: number | null;
  reference: string | null;
  period: string | null;
  property_id: string | null;
  confidence: number;
  status: string;
  needs_review: boolean;
  is_duplicate: boolean;
  duplicate_of: string | null;
  is_anomaly: boolean;
  anomaly_reason: string | null;
  notes: string[];
  created_at: string | null;
}

export interface ApiStats {
  total_properties: number;
  total_bills: number;
  pending_review: number;
  accepted: number;
  rejected: number;
  duplicates: number;
  anomalies: number;
  total_amount: number;
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(API_URL + path, {
      ...init,
      signal: ctrl.signal,
      headers: { ...(init?.headers || {}), Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`API ${res.status} ${path}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(t);
  }
}

export function getProperties(): Promise<ApiProperty[]> {
  return req<ApiProperty[]>("/api/properties");
}

export function getBills(params?: { status?: string; property_id?: string }): Promise<ApiBill[]> {
  const q = new URLSearchParams();
  if (params?.status) q.set("status", params.status);
  if (params?.property_id) q.set("property_id", params.property_id);
  const qs = q.toString();
  return req<ApiBill[]>(`/api/bills${qs ? "?" + qs : ""}`);
}

export function getStats(): Promise<ApiStats> {
  return req<ApiStats>("/api/stats");
}

export function uploadBill(file: File): Promise<ApiBill> {
  const fd = new FormData();
  fd.append("file", file);
  return req<ApiBill>("/api/ingest", { method: "POST", body: fd });
}

export function reviewBill(id: string, decision: "accept" | "reject", note?: string): Promise<ApiBill> {
  return req<ApiBill>(`/api/bills/${id}/review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ decision, note: note ?? null }),
  });
}

// Merge real API properties with UI-only enrichment fields from mock (by id).
export function enrichProperties(api: ApiProperty[]): Property[] {
  return api.map((a) => {
    const m = PROPERTIES.find((p) => p.id === a.id);
    return {
      ...(m || {}),
      id: a.id,
      name: a.name,
      address: a.address,
      owner: a.owner,
    } as Property;
  });
}
