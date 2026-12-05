import { Layers } from "lucide-react";

interface PhaseModulePlaceholderProps {
  title: string;
  phase: string;
  description: string;
}

export function PhaseModulePlaceholder({
  title,
  phase,
  description,
}: PhaseModulePlaceholderProps) {
  return (
    <div className="rounded-xl bg-[#0b1120] border border-slate-800/80 p-8 max-w-2xl">
      <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 text-xs font-medium">
        <Layers className="w-3.5 h-3.5" />
        Scheduled for {phase}
      </div>
      <h1 className="text-2xl font-semibold text-white mt-4">{title}</h1>
      <p className="text-sm text-slate-400 mt-2 leading-relaxed">{description}</p>
    </div>
  );
}
