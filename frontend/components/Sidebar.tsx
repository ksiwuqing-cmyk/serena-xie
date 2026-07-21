"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Dashboard", icon: "▦" },
  { href: "/properties", label: "Properties", icon: "🏠" },
  { href: "/bills", label: "Bills", icon: "🧾" },
  { href: "/documents", label: "Documents", icon: "📁" },
  { href: "/assistant", label: "AI Assistant", icon: "✦" },
];

export function Sidebar() {
  const path = usePathname();
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r hairline glass p-5 backdrop-blur-xl md:flex">
      <div className="mb-8 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-lg font-black text-slate-900 shadow-lg">
          P
        </div>
        <div>
          <div className="text-sm font-semibold tracking-tight txt">PropFin OS</div>
          <div className="text-[11px] txt-soft">Property Finance OS</div>
        </div>
      </div>
      <nav className="flex flex-col gap-1">
        {NAV.map((n) => {
          const active = path === n.href;
          return (
            <Link
              key={n.href}
              href={n.href}
              className={
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition " +
                (active
                  ? "bg-white/10 txt shadow-inner"
                  : "txt-soft hover:bg-white/5 hover:txt")
              }
            >
              <span className="text-base opacity-80">{n.icon}</span>
              <span>{n.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto rounded-xl hairline glass p-3 text-[11px] leading-relaxed txt-soft">
        MVP prototype · mock data
        <br />
        AI CFO · Property Manager · Analyst
      </div>
    </aside>
  );
}
