import { GlassCard } from "./GlassCard";

export function StatCard({
  label,
  value,
  delta,
  positive,
  accent = "emerald",
}: {
  label: string;
  value: string;
  delta?: string;
  positive?: boolean;
  accent?: "emerald" | "cyan" | "amber" | "rose" | "violet";
}) {
  const tint: Record<string, string> = {
    emerald: "from-emerald-400/20 to-transparent text-emerald-300",
    cyan: "from-cyan-400/20 to-transparent text-cyan-300",
    amber: "from-amber-400/20 to-transparent text-amber-300",
    rose: "from-rose-400/20 to-transparent text-rose-300",
    violet: "from-violet-400/20 to-transparent text-violet-300",
  };
  return (
    <GlassCard className="relative overflow-hidden p-5">
      <div className={"pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br " + tint[accent]} />
      <div className="text-xs font-medium uppercase tracking-wider txt-soft">{label}</div>
      <div className="mt-2 text-2xl font-semibold txt">{value}</div>
      {delta && (
        <div className={"mt-1 text-xs font-medium " + (positive ? "text-emerald-400" : "text-rose-400")}>
          {positive ? "▲" : "▼"} {delta}
        </div>
      )}
    </GlassCard>
  );
}
