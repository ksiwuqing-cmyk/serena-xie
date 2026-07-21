"use client";
import { useEffect, useRef, useState } from "react";
import { Topbar } from "../../components/Topbar";
import { GlassCard } from "../../components/GlassCard";
import { getBills, getProperties, enrichProperties, uploadBill, reviewBill, type ApiBill } from "../../lib/api";
import { BILLS } from "../../lib/mock";
import type { Property } from "../../lib/types";

const catLabel: Record<string, string> = {
  electricity: "Electricity", water: "Water", gas: "Gas", council: "Council",
  body_corp: "Body Corp", land_tax: "Land Tax", internet: "Internet",
  insurance: "Insurance", mortgage: "Mortgage", repair: "Repair",
  property_management: "PM Fee", other: "Other",
};

function toApiBill(b: (typeof BILLS)[number]): ApiBill {
  return {
    id: b.id, source_file: b.source_file, issuer: b.issuer, category: b.category,
    amount: b.amount, currency: b.currency, due_date: b.due_date, gst: b.gst,
    reference: b.reference, period: null, property_id: b.property_id,
    confidence: b.confidence, status: b.status, needs_review: b.needs_review,
    is_duplicate: b.is_duplicate, duplicate_of: null, is_anomaly: b.is_anomaly,
    anomaly_reason: b.anomaly_reason, notes: [], created_at: null,
  };
}

function Badge({ b }: { b: ApiBill }) {
  if (b.is_anomaly) return <span className="rounded-full bg-rose-400/15 px-2 py-0.5 text-xs text-rose-300">anomaly</span>;
  if (b.is_duplicate) return <span className="rounded-full bg-violet-400/15 px-2 py-0.5 text-xs text-violet-300">duplicate</span>;
  if (b.status === "review") return <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-xs text-amber-300">review</span>;
  if (b.status === "accepted") return <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-xs text-emerald-300">accepted</span>;
  return <span className="rounded-full bg-slate-400/15 px-2 py-0.5 text-xs text-slate-300">pending</span>;
}

export default function BillsPage() {
  const [bills, setBills] = useState<ApiBill[]>([]);
  const [addrMap, setAddrMap] = useState<Record<string, string>>({});
  const [fromApi, setFromApi] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([getBills(), getProperties()])
      .then(([b, p]) => {
        if (!alive) return;
        setBills(b.length ? b : BILLS.map(toApiBill));
        setAddrMap(Object.fromEntries(enrichProperties(p).map((x) => [x.id, x.address])));
        setFromApi(b.length > 0);
      })
      .catch(() => {
        if (alive) setBills(BILLS.map(toApiBill));
      });
    return () => {
      alive = false;
    };
  }, []);

  async function refresh() {
    try {
      const b = await getBills();
      if (b.length) setBills(b);
    } catch {}
  }

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await uploadBill(file);
      await refresh();
    } catch {
      alert("Upload failed — is the MVP backend running on :8000?");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function onReview(id: string, decision: "accept" | "reject") {
    setBusyId(id);
    try {
      const updated = await reviewBill(id, decision);
      setBills((prev) => prev.map((b) => (b.id === id ? updated : b)));
    } catch {
      alert("Review failed — is the MVP backend running on :8000?");
    } finally {
      setBusyId(null);
    }
  }

  const fmt = (n: number) => "$" + n.toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <>
      <Topbar title="Bills" subtitle={fromApi ? `${bills.length} bills · live` : `${bills.length} bills · demo`} />
      <div className="flex items-center justify-between px-6 pt-4">
        <span className="text-xs txt-soft">Upload a PDF bill to run it through the AI chain (OCR → parse → match → dedup).</span>
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="rounded-xl bg-emerald-400/90 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-emerald-300 disabled:opacity-50"
        >
          {uploading ? "Processing…" : "+ Upload PDF"}
        </button>
        <input ref={fileRef} type="file" accept="application/pdf" hidden onChange={onUpload} />
      </div>
      <div className="p-6">
        <GlassCard className="overflow-hidden">
          <div className="grid grid-cols-[1.4fr_1fr_0.8fr_0.8fr_0.7fr_1.1fr] gap-3 border-b hairline px-5 py-3 text-xs font-medium uppercase tracking-wider txt-soft">
            <span>Issuer / Category</span><span>Property</span><span>Amount</span><span>Due</span><span>Status</span><span>Review</span>
          </div>
          <div className="divide-y hairline">
            {bills.map((b) => (
              <div key={b.id} className="grid grid-cols-[1.4fr_1fr_0.8fr_0.8fr_0.7fr_1.1fr] items-center gap-3 px-5 py-3 text-sm transition hover:bg-white/5">
                <div>
                  <div className="txt">{b.issuer || "—"}</div>
                  <div className="text-xs txt-soft">{catLabel[b.category] || b.category} · {(b.confidence ?? 0).toFixed(2)} conf</div>
                </div>
                <div className="txt-soft">{addrMap[b.property_id || ""] || b.property_id || "—"}</div>
                <div className="txt font-semibold">{b.amount != null ? fmt(b.amount) : "—"}</div>
                <div className="txt-soft">{b.due_date || "—"}</div>
                <div><Badge b={b} /></div>
                <div>
                  {b.status === "review" ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() => onReview(b.id, "accept")}
                        disabled={busyId === b.id}
                        className="rounded-lg bg-emerald-400/20 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-400/30 disabled:opacity-50"
                      >Accept</button>
                      <button
                        onClick={() => onReview(b.id, "reject")}
                        disabled={busyId === b.id}
                        className="rounded-lg bg-rose-400/20 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-400/30 disabled:opacity-50"
                      >Reject</button>
                    </div>
                  ) : (
                    <span className="text-xs txt-soft">{b.status}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </>
  );
}
