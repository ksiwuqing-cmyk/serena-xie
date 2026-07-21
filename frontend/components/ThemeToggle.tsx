"use client";

import { useEffect, useState } from "react";

type Mode = "light" | "dark" | "system";

function apply(mode: Mode) {
  const root = document.documentElement;
  const dark = mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
}

export function ThemeToggle() {
  const [mode, setMode] = useState<Mode>("system");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const saved = (localStorage.getItem("propfin-theme") as Mode) || "system";
    setMode(saved);
    apply(saved);
  }, []);

  function choose(m: Mode) {
    setMode(m);
    localStorage.setItem("propfin-theme", m);
    apply(m);
    setOpen(false);
  }

  const label = mode === "system" ? "System" : mode === "dark" ? "Dark" : "Light";

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-slate-200 backdrop-blur transition hover:bg-white/10"
      >
        <span>{mode === "dark" ? "🌙" : mode === "light" ? "☀️" : "🖥️"}</span>
        <span>{label}</span>
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-32 overflow-hidden rounded-xl border border-white/10 bg-slate-900/90 p-1 backdrop-blur-xl shadow-xl">
          {(["light", "dark", "system"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => choose(m)}
              className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/10 capitalize"
            >
              {m}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
