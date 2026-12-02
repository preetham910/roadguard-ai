import { AlertTriangle, CheckCircle2, Clock, Droplets, Layers, Wrench } from "lucide-react";

export function HazardBadge({ type }) {
  const styles = {
    Pothole: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    "Road Crack": "bg-amber-500/15 text-amber-300 border-amber-500/30",
    Waterlogging: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  };
  const cls = styles[type] || "bg-slate-700/40 text-slate-300 border-slate-600";

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {type === "Waterlogging" ? (
        <Droplets className="h-3 w-3" />
      ) : type === "Road Crack" ? (
        <Layers className="h-3 w-3" />
      ) : (
        <AlertTriangle className="h-3 w-3" />
      )}
      {type}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  const styles = {
    Low: "bg-yellow-500/15 text-yellow-300 border-yellow-500/35",
    Medium: "bg-orange-500/15 text-orange-300 border-orange-500/35",
    High: "bg-red-500/15 text-red-300 border-red-500/35",
    Critical: "bg-red-900/50 text-red-200 border-red-500/70 shadow-[0_0_12px_rgba(220,38,38,0.25)]",
  };
  const dots = {
    Low: "bg-yellow-400",
    Medium: "bg-orange-400",
    High: "bg-red-500",
    Critical: "bg-red-700 ring-2 ring-red-400",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        styles[severity] || "bg-slate-700 text-slate-300 border-slate-600"
      }`}
    >
      <span className={`h-2 w-2 rounded-full ${dots[severity] || "bg-slate-400"}`} />
      {severity}
    </span>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    Pending: "bg-slate-700/50 text-slate-200 border-slate-600",
    "In Progress": "bg-cyan-500/15 text-cyan-300 border-cyan-500/35",
    Resolved: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        styles[status] || styles.Pending
      }`}
    >
      {status === "Resolved" ? (
        <CheckCircle2 className="h-3 w-3" />
      ) : status === "In Progress" ? (
        <Wrench className="h-3 w-3" />
      ) : (
        <Clock className="h-3 w-3" />
      )}
      {status}
    </span>
  );
}
