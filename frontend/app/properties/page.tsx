"use client";
import { useEffect, useState } from "react";
import { Topbar } from "../../components/Topbar";
import { GlassCard } from "../../components/GlassCard";
import { getProperties, enrichProperties } from "../../lib/api";
import { PROPERTIES } from "../../lib/mock";
import type { Property } from "../../lib/types";

const occBadge: Record<string, string> = {
  tenant: "bg-emerald-400/15 text-emerald-300",
  vacant: "bg-rose-400/15 text-rose-300",
  owner: "bg-cyan-400/15 text-cyan-300",
};

export default function PropertiesPage() {
  const [properties, setProperties] = useState<Property[]>(PROPERTIES);
  const [fromApi, setFromApi] = useState(false);

  useEffect(() => {
    let alive = true;
    getProperties()
      .then((p) => {
        if (alive && p.length) {
          setProperties(enrichProperties(p));
          setFromApi(true);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const fmt = (n: number) => "$" + n.toLocaleString("en-AU", { maximumFractionDigits: 0 });
  return (
    <>
      <Topbar title="Properties" subtitle={fromApi ? `${properties.length} assets · live` : `${properties.length} assets under management`} />
      <div className="grid gap-5 p-6 md:grid-cols-2 xl:grid-cols-3">
        {properties.map((p) => {
          const equity = (p.current_value || 0) - (p.loan_balance || 0);
          const lvr = p.current_value ? ((p.loan_balance || 0) / p.current_value) * 100 : 0;
          const occ = p.occupancy || "tenant";
          return (
            <GlassCard key={p.id} className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-base font-semibold txt">{p.address}</div>
                  <div className="text-xs txt-soft">{p.owner} · bought {p.purchase_date || "—"}</div>
                </div>
                <span className={"rounded-full px-2.5 py-1 text-xs font-medium " + occBadge[occ]}>{occ}</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div><div className="txt-soft text-xs">Current Value</div><div className="txt font-semibold">{fmt(p.current_value || 0)}</div></div>
                <div><div className="txt-soft text-xs">Equity</div><div className="txt font-semibold">{fmt(equity)}</div></div>
                <div><div className="txt-soft text-xs">Annual Rent</div><div className="txt font-semibold">{fmt(p.rental_income || 0)}</div></div>
                <div><div className="txt-soft text-xs">Loan (LVR {lvr.toFixed(0)}%)</div><div className="txt font-semibold">{fmt(p.loan_balance || 0)}</div></div>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <div className="txt-soft text-xs">Cap growth</div>
                <div className="txt-accent text-sm font-semibold">+{p.cap_growth ?? 0}%</div>
                <div className="ml-auto text-xs txt-soft">YTD exp {fmt(p.ytd_expenses || 0)}</div>
              </div>
            </GlassCard>
          );
        })}
      </div>
    </>
  );
}
