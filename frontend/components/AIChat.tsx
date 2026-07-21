"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "../lib/types";
import { aiAnswer } from "../lib/mock";

const SUGGESTIONS = [
  "Which property had the highest repair cost?",
  "How much council did we pay this year?",
  "Which loan is best for refinancing?",
  "Generate a property report",
];

export function AIChat() {
  const [msgs, setMsgs] = useState<ChatMessage[]>([
    { role: "assistant", content: "Hi, I'm your PropFin AI Assistant. Ask me anything about your portfolio, bills, or cashflow.", ts: Date.now() },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setBusy(true);
    setMsgs((m) => [...m, { role: "user", content: q, ts: Date.now() }]);
    setInput("");
    setTimeout(() => {
      setMsgs((m) => [...m, { role: "assistant", content: aiAnswer(q), ts: Date.now() }]);
      setBusy(false);
    }, 450);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto pr-1">
        {msgs.map((m, i) => (
          <div key={i} className={"flex " + (m.role === "user" ? "justify-end" : "justify-start")}>
            <div
              className={
                "max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed " +
                (m.role === "user"
                  ? "bg-gradient-to-br from-emerald-500 to-cyan-500 text-slate-900"
                  : "glass txt")
              }
            >
              {m.content}
            </div>
          </div>
        ))}
        {busy && <div className="text-xs txt-soft">AI is thinking…</div>}
        <div ref={endRef} />
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => send(s)}
            className="rounded-full hairline glass px-3 py-1 text-xs txt-soft transition hover:bg-white/10"
          >
            {s}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="mt-3 flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your portfolio…"
          className="flex-1 rounded-xl hairline surface px-4 py-2.5 text-sm txt outline-none placeholder:txt-soft focus:border-emerald-400/50"
        />
        <button
          type="submit"
          className="rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:opacity-90"
        >
          Send
        </button>
      </form>
    </div>
  );
}
