"use client";

import { ThemeToggle } from "./ThemeToggle";

export function Topbar({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="sticky top-0 z-40 flex items-center justify-between border-b hairline glass px-6 py-4 backdrop-blur-xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight txt">{title}</h1>
        {subtitle && <p className="text-sm txt-soft">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-300 sm:flex">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          AI agents online
        </div>
        <ThemeToggle />
        <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 text-sm font-bold text-slate-900">
          S
        </div>
      </div>
    </header>
  );
}
