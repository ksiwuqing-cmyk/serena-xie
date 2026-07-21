import { Topbar } from "../../components/Topbar";
import { GlassCard } from "../../components/GlassCard";

const DOCS = [
  { name: "Council Rates 2025.pdf", type: "PDF", prop: "P1", tag: "Council", size: "240 KB" },
  { name: "ANZ Loan Statement Aug.pdf", type: "PDF", prop: "P1", tag: "Mortgage", size: "180 KB" },
  { name: "NRMA Insurance Policy.pdf", type: "PDF", prop: "P3", tag: "Insurance", size: "1.2 MB" },
  { name: "Tenant Lease Agreement.docx", type: "DOCX", prop: "P2", tag: "Tenant", size: "88 KB" },
  { name: "Water Bill Q2.pdf", type: "PDF", prop: "P1", tag: "Water", size: "120 KB" },
  { name: "BAS June Quarter.pdf", type: "PDF", prop: "ALL", tag: "BAS", size: "320 KB" },
  { name: "Building Inspection.jpg", type: "IMG", prop: "P4", tag: "Photo", size: "2.4 MB" },
  { name: "Depreciation Schedule.xlsx", type: "XLSX", prop: "P3", tag: "Tax", size: "54 KB" },
  { name: "Council Letter (scan).pdf", type: "PDF", prop: "P2", tag: "Council", size: "960 KB" },
];

const typeColor: Record<string, string> = {
  PDF: "text-rose-300", DOCX: "text-cyan-300", XLSX: "text-emerald-300", IMG: "text-violet-300",
};

export default function DocumentsPage() {
  return (
    <>
      <Topbar title="Document Center" subtitle="AI-classified · full-text search ready" />
      <div className="p-6">
        <div className="mb-4 flex items-center gap-2 rounded-xl hairline glass px-4 py-2.5">
          <span className="txt-soft text-sm">🔍</span>
          <input placeholder="Search documents, properties, references…" className="flex-1 bg-transparent text-sm txt outline-none placeholder:txt-soft" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DOCS.map((d) => (
            <GlassCard key={d.name} className="p-4">
              <div className="flex items-start justify-between">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-white/10 text-xs font-bold txt-soft">{d.type}</div>
                <span className={"text-xs font-semibold " + typeColor[d.type]}>{d.tag}</span>
              </div>
              <div className="mt-3 truncate text-sm txt" title={d.name}>{d.name}</div>
              <div className="mt-1 flex items-center justify-between text-xs txt-soft">
                <span>Property {d.prop}</span>
                <span>{d.size}</span>
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </>
  );
}
