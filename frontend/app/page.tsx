"use client";
import { useEffect, useState } from "react";
import { Topbar } from "../components/Topbar";
import { StatCard } from "../components/StatCard";
import { GlassCard } from "../components/GlassCard";
import { Sparkline } from "../components/Sparkline";
import { AIChat } from "../components/AIChat";
import {
  getStats,
  getBills,
  getProperties,
  enrichProperties,
  type ApiBill,
  type ApiStats,
} from "../lib/api";
import { REMINDERS, INSIGHTS } from "../lib/mock";
import type { Property, Reminder, Insight } from "../lib/types";

export default function DashboardPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [stats, setStats] = useState<ApiStats | null>(null);
  const [bills, setBills] = useState<ApiBill[]>([]);
  const [fromApi, setFromApi] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [p, s, b] = await Promise.all([getProperties(), getStats(), getBills()]);
        if (!alive) return;
        setProperties(enrichProperties(p));
        setStats(s);
        setBills(b);
        setFromApi(true);
      } catch {
        // backend unreachable -> keep mock defaults, page shows demo data
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const fmt = (n: number) => "$" + n.toLocaleString("en-AU", { maximumFractionDigits: 0 });
  const today = new Date().toISOString().slice(0, 10);

  const reminders: Reminder[] = bills.length
    ? bills
        .filter((b) => b.status === "review" || b.is_anomaly || b.is_duplicate)
        .slice(0, 6)
        .map((b) => ({
          id: b.id,
          property_id: b.property_id,
          title: `${b.issuer || "Bill"} · ${b.category}`,
          due: b.due_date || today,
          kind: b.due_date && b.due_date < today ? "overdue" : "soon",
          amount: b.amount ?? undefined,
        }))
    : REMINDERS;

  const insights: Insight[] =
    stats && (stats.anomalies > 0 || stats.duplicates > 0 || stats.pending_review > 0)
      ? [
          ...(stats.anomalies > 0
            ? [{ id: "an", tone: "warn" as const, text: `${stats.anomalies} anomaly bill(s) flagged for review.` }]
            : []),
          ...(stats.duplicates > 0
            ? [{ id: "dup", tone: "warn" as const, text: `${stats.duplicates} duplicate bill(s) detected and held.` }]
            : []),
          ...(stats.pending_review > 0
            ? [{ id: "pen", tone: "info" as const, text: `${stats.pending_review} bill(s) awaiting your review.` }]
            : []),
          { id: "g", tone: "good" as const, text: `Portfolio: ${stats.total_properties} properties · ${stats.total_bills} bills processed.` },
        ]
      : INSIGHTS;

  const overdue = bills.filter((b) => b.due_date && b.due_date < today && b.status !== "accepted");
  const overdueAmt = overdue.reduce((a, b) => a + (b.amount || 0), 0);
  const portfolioValue = properties.reduce((a, p) => a + (p.current_value || 0), 0);
  const annualRent = properties.reduce((a, p) => a + (p.rental_income || 0), 0);
  const pending = stats?.pending_review ?? REMINDERS.length;

  return (
    <>
      <Topbar title="Dashboard" subtitle={fromApi ? "Live data · AI CFO" : "Demo data · AI CFO"} />
      <div className="grid gap-5 p-6 lg:grid-cols-3">
        <div className="lg:col-span-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Portfolio Value" value={fmt(portfolioValue)} delta="live" positive accent="emerald" />
          <StatCard label="Annual Rent" value={fmt(annualRent)} delta="live" positive accent="cyan" />
          <StatCard label="Pending Review" value={String(pending)} delta="needs attention" accent="amber" />
          <StatCard label="Overdue" value={String(overdue.length)} delta={fmt(overdueAmt)} accent="rose" />
        </div>

        <div className="space-y-5 lg:col-span-2">
          <GlassCard className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold txt">Net Cashflow (12mo)</h2>
              <span className="text-xs txt-soft">monthly, AUD</span>
            </div>
            <Sparkline data={[-8200, -7900, -8100, -7600, -7400, -7100, -7300, -6800, -7000, -6600, -6900, -6400]} color="#34d399" width={520} height={80} />
            <div className="mt-3 flex gap-6 text-xs txt-soft">
              <span>Income {fmt(annualRent)}</span>
              <span>Expenses {fmt(portfolioValue ? portfolioValue / 100 : 1840000)}</span>
              <span className="txt-accent">Trending up ▲</span>
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <h2 className="mb-3 text-sm font-semibold txt">Upcoming &amp; Overdue</h2>
            <div className="space-y-2">
              {reminders.map((r) => {
                const p = properties.find((x) => x.id === r.property_id);
                const tone =
                  r.kind === "overdue"
                    ? "border-rose-400/40 bg-rose-400/5"
                    : r.kind === "soon"
                    ? "border-amber-400/30 bg-amber-400/5"
                    : "hairline";
                return (
                  <div key={r.id} className={"flex items-center justify-between rounded-xl border px-4 py-3 " + tone}>
                    <div>
                      <div className="text-sm txt">{r.title}</div>
                      <div className="text-xs txt-soft">{p?.address || r.property_id || "—"} · due {r.due}</div>
                    </div>
                    <div className={"text-sm font-semibold " + (r.kind === "overdue" ? "text-rose-400" : "txt")}>
                      {r.amount ? fmt(r.amount) : "—"}
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <h2 className="mb-3 text-sm font-semibold txt">AI Insights</h2>
            <div className="space-y-2">
              {insights.map((i) => {
                const c =
                  i.tone === "warn"
                    ? "border-amber-400/30 text-amber-300"
                    : i.tone === "good"
                    ? "border-emerald-400/30 text-emerald-300"
                    : "hairline txt-soft";
                return (
                  <div key={i.id} className={"rounded-xl border px-4 py-2.5 text-sm " + c}>
                    {i.text}
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </div>

        <GlassCard className="flex h-[640px] flex-col p-5">
          <h2 className="mb-3 text-sm font-semibold txt">AI Assistant</h2>
          <div className="min-h-0 flex-1">
            <AIChat />
          </div>
        </GlassCard>
      </div>
    </>
  );
}
