import type { Bill, Stats } from "../types";

function bill(p: Partial<Bill> & Pick<Bill, "id" | "issuer" | "category" | "amount" | "property_id">): Bill {
  return {
    source_file: `${p.category}_${p.id}.pdf`,
    currency: "AUD",
    due_date: null,
    gst: null,
    reference: null,
    confidence: 1,
    status: "accepted",
    needs_review: false,
    is_duplicate: false,
    is_anomaly: false,
    anomaly_reason: null,
    ...p,
  };
}

export const BILLS: Bill[] = [
  bill({ id: "b1", issuer: "City of Sydney Council", category: "council", amount: 1250.0, property_id: "P1", due_date: "2025-08-15", gst: 113.64, reference: "SYD-12345", confidence: 1.0 }),
  bill({ id: "b2", issuer: "Sydney Water", category: "water", amount: 188.2, property_id: "P1", due_date: "2025-08-20", confidence: 0.98 }),
  bill({ id: "b3", issuer: "Origin Energy", category: "electricity", amount: 142.55, property_id: "P2", due_date: "2025-08-22", confidence: 0.99 }),
  bill({ id: "b4", issuer: "NRMA Insurance", category: "insurance", amount: 2100.0, property_id: "P3", due_date: "2025-09-01", confidence: 0.97, status: "review", needs_review: true }),
  bill({ id: "b5", issuer: "ANZ Home Loan", category: "mortgage", amount: 5240.0, property_id: "P1", due_date: "2025-08-31", confidence: 1.0 }),
  bill({ id: "b6", issuer: "Owners Corporation", category: "body_corp", amount: 640.0, property_id: "P4", due_date: "2025-09-10", confidence: 0.94, status: "review", needs_review: true }),
  bill({ id: "b7", issuer: "Revenue NSW", category: "land_tax", amount: 3350.0, property_id: "P2", due_date: "2025-08-18", confidence: 0.99 }),
  bill({ id: "b8", issuer: "Origin Energy", category: "electricity", amount: 1430.0, property_id: "P2", due_date: "2025-09-05", confidence: 0.91, is_anomaly: true, anomaly_reason: "10x median for electricity", status: "review", needs_review: true }),
  bill({ id: "b9", issuer: "Telstra", category: "internet", amount: 89.95, property_id: "P1", due_date: "2025-09-12", confidence: 1.0 }),
  bill({ id: "b10", issuer: "City of Sydney Council", category: "council", amount: 1250.0, property_id: "P1", due_date: "2025-08-15", gst: 113.64, reference: "SYD-12345", confidence: 1.0, is_duplicate: true, status: "review", needs_review: true, anomaly_reason: "Duplicate of b1" }),
  bill({ id: "b11", issuer: "AGL", category: "gas", amount: 95.4, property_id: "P3", due_date: "2025-09-08", confidence: 0.96 }),
  bill({ id: "b12", issuer: "Ray White PM", category: "property_management", amount: 410.0, property_id: "P2", due_date: "2025-08-25", confidence: 1.0 }),
  bill({ id: "b13", issuer: "NRMA Insurance", category: "insurance", amount: 1980.0, property_id: "P1", due_date: "2025-09-15", confidence: 0.98 }),
  bill({ id: "b14", issuer: "ABC Repairs", category: "repair", amount: 560.0, property_id: "P4", due_date: "2025-08-28", confidence: 0.92, status: "review", needs_review: true }),
];

export function computeStats(): Stats {
  const acc = (f: (b: Bill) => boolean) => BILLS.filter(f).length;
  return {
    total_properties: 4,
    total_bills: BILLS.length,
    pending_review: acc((b) => b.status === "review"),
    accepted: acc((b) => b.status === "accepted"),
    rejected: acc((b) => b.status === "rejected"),
    duplicates: acc((b) => b.is_duplicate),
    anomalies: acc((b) => b.is_anomaly),
    total_amount: BILLS.reduce((s, b) => s + b.amount, 0),
  };
}
