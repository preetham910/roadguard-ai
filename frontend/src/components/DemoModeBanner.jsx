import { Database, Info } from "lucide-react";

export default function DemoModeBanner({
  inferenceMode,
  isSample = false,
  demoNotice,
  compact = false,
}) {
  if (inferenceMode !== "demo" && !isSample) return null;

  return (
    <div
      role="alert"
      className={`rounded-xl border border-amber-400/40 bg-amber-500/10 text-amber-100 animate-fade-in-up ${compact ? "px-3.5 py-2.5 text-xs" : "p-4 text-sm"
        }`}
    >
      <div className="flex items-start gap-3">
        {isSample ? (
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
        ) : (
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
        )}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-amber-300">
              {isSample
                ? "Sample Demonstration Data Active"
                : "Demo Mode Active — Simulated AI Preview"}
            </p>
            <span className="rounded-full border border-amber-400/40 bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-200">
              Sample / Demo
            </span>
          </div>
          <p className="mt-0.5 text-amber-100/90 leading-relaxed">
            {demoNotice ||
              "Records and AI overlays marked as Sample/Demo illustrate the VVCE Mysuru road monitoring workflow using simulated previews (not real trained YOLO predictions)."}
          </p>
        </div>
      </div>
    </div>
  );
}
