import { Topbar } from "../../components/Topbar";
import { GlassCard } from "../../components/GlassCard";
import { AIChat } from "../../components/AIChat";

export default function AssistantPage() {
  return (
    <>
      <Topbar title="AI Assistant" subtitle="Ask about portfolio, bills, cashflow, reports" />
      <div className="p-6">
        <div className="mx-auto max-w-3xl">
          <GlassCard className="flex h-[70vh] flex-col p-5">
            <AIChat />
          </GlassCard>
        </div>
      </div>
    </>
  );
}
