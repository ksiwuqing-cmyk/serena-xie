import type { Reminder, Insight } from "./types";
import { PROPERTIES } from "./data/properties";
import { BILLS, computeStats } from "./data/bills";

export { PROPERTIES, BILLS };

export function getStats() {
  return computeStats();
}

export const REMINDERS: Reminder[] = [
  { id: "r1", property_id: "P2", title: "Electricity due (Origin)", due: "2025-08-22", kind: "soon", amount: 142.55 },
  { id: "r2", property_id: "P2", title: "Land Tax due (Revenue NSW)", due: "2025-08-18", kind: "overdue", amount: 3350.0 },
  { id: "r3", property_id: "P1", title: "Council due (City of Sydney)", due: "2025-08-15", kind: "overdue", amount: 1250.0 },
  { id: "r4", property_id: "P1", title: "Mortgage repayment (ANZ)", due: "2025-08-31", kind: "soon", amount: 5240.0 },
  { id: "r5", property_id: "P3", title: "Insurance renewal (NRMA)", due: "2025-09-01", kind: "soon", amount: 2100.0 },
];

export const INSIGHTS: Insight[] = [
  { id: "i1", tone: "warn", text: "P2 electricity bill is 10x the category median — possible anomaly, flagged for review." },
  { id: "i2", tone: "warn", text: "3 overdue bills totalling $4,600 — recommend scheduling payments this week." },
  { id: "i3", tone: "good", text: "P3 (Manly) shows strongest capital growth at 9.1% YoY." },
  { id: "i4", tone: "info", text: "P4 (North Sydney) is vacant — consider reviewing rental yield strategy." },
];

// Demo AI answers keyed by keyword so the prototype feels alive without a backend.
export function aiAnswer(q: string): string {
  const s = q.toLowerCase();
  if (s.includes("repair") && s.includes("highest"))
    return "Based on YTD data, P4 (North Sydney) has the highest repair spend. The most recent repair was ABC Repairs for $560 on 2025-08-28 (confidence 0.92, pending review).";
  if (s.includes("council") && (s.includes("how much") || s.includes("total")))
    return "Council rates paid this financial year total $2,500 across P1 (City of Sydney, $1,250 x2 — one flagged as duplicate).";
  if (s.includes("refinanc"))
    return "P1 (Bondi) loan balance is $1.12M at ~5.6% est. With 7.8% capital growth, it is the strongest refinancing candidate to release equity. Would you like a comparison report?";
  if (s.includes("report") || s.includes("报告"))
    return "I can generate a property report. Pick a property (P1–P4) and I will produce rental income, expenses, cashflow, ROI and capital growth summary.";
  if (s.includes("cashflow") || s.includes("现金流"))
    return "Portfolio monthly net cashflow is approximately -$8.2k before tax, driven by mortgage repayments. Rental income covers ~62% of holding costs.";
  return "I'm the PropFin AI Assistant. Ask me about: which property has the highest repair cost, council totals this year, refinancing opportunities, or request a property report.";
}
