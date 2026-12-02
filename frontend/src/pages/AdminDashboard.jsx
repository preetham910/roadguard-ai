import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Cpu,
  Droplets,
  Layers,
  Loader2,
  MapPin,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { reportService } from "../services/reportService";
import DemoModeBanner from "../components/DemoModeBanner";
import { HazardBadge, SeverityBadge, StatusBadge } from "../components/Badges";

const HAZARD_COLORS = {
  Pothole: "#EF4444",
  "Road Crack": "#F59E0B",
  Waterlogging: "#22D3EE",
};

const SEVERITY_COLORS = {
  Low: "#EAB308",
  Medium: "#F97316",
  High: "#EF4444",
  Critical: "#991B1B",
};

const TOOLTIP_STYLE = {
  backgroundColor: "#0F172A",
  borderColor: "rgba(34, 211, 238, 0.3)",
  borderRadius: "10px",
  color: "#F8FAFC",
  fontSize: "12px",
};

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    reportService
      .getDashboardStats()
      .then(setStats)
      .catch((err) => setError(err.response?.data?.detail || "Failed to load admin analytics."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center text-cyan-400">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        Loading municipal analytics...
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-rose-300">
        {error || "Unable to load dashboard stats."}
      </div>
    );
  }

  const kpis = [
    { label: "Total Hazards", value: stats.total_hazards, icon: Activity, color: "text-cyan-400" },
    { label: "Total Potholes", value: stats.total_potholes, icon: AlertTriangle, color: "text-rose-400" },
    { label: "Total Cracks", value: stats.total_cracks, icon: Layers, color: "text-amber-400" },
    { label: "Waterlogging", value: stats.total_waterlogging, icon: Droplets, color: "text-cyan-300" },
    { label: "Critical", value: stats.critical_hazards, icon: AlertOctagon, color: "text-red-500" },
    { label: "Pending", value: stats.pending_reports, icon: Clock, color: "text-slate-300" },
    { label: "Resolved", value: stats.resolved_reports, icon: CheckCircle2, color: "text-emerald-400" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8 animate-fade-in-up">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Municipal Smart-City Command
          </span>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Admin Analytics Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Real-time overview of road hazards, severity priorities, and repair turnaround across VVCE & Mysuru.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold ${stats.yolo_model_loaded
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-amber-400/40 bg-amber-500/10 text-amber-200"
              }`}
          >
            <Cpu className="h-4 w-4" />
            {stats.yolo_model_loaded ? "YOLO Model Loaded" : "Sample / Demo Mode"}
          </div>
          <Link
            to="/admin/reports"
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-navy-950 shadow-glow hover:bg-cyan-400"
          >
            <ClipboardList className="h-4 w-4" />
            Manage Reports
          </Link>
          <Link
            to="/map"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:border-cyan-400/50"
          >
            <MapPin className="h-4 w-4 text-cyan-400" />
            Open Map
          </Link>
        </div>
      </div>

      {!stats.yolo_model_loaded && (
        <DemoModeBanner inferenceMode="demo" isSample={Boolean(stats.is_sample)} compact />
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-7">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-slate-800 bg-navy-900/85 p-4 transition hover:border-cyan-500/35"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {kpi.label}
                </span>
                <Icon className={`h-4 w-4 ${kpi.color}`} />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold text-white">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-navy-900/85 p-6">
          <h2 className="mb-4 text-base font-bold text-white">Hazard Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.hazard_distribution}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={4}
                >
                  {stats.hazard_distribution.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={HAZARD_COLORS[entry.name] || "#22D3EE"}
                    />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex justify-center gap-4 text-xs">
            {stats.hazard_distribution.map((item) => (
              <span key={item.name} className="flex items-center gap-1.5 text-slate-300">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: HAZARD_COLORS[item.name] || "#22D3EE" }}
                />
                {item.name} ({item.count})
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-navy-900/85 p-6">
          <h2 className="mb-4 text-base font-bold text-white">Severity Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.severity_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {stats.severity_distribution.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={SEVERITY_COLORS[entry.name] || "#22D3EE"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-navy-900/85 p-6">
          <h2 className="mb-4 text-base font-bold text-white">Monthly Detection Trends</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.monthly_trends}>
                <defs>
                  <linearGradient id="cyanArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#22D3EE"
                  strokeWidth={2.5}
                  fill="url(#cyanArea)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Detection Activity */}
      <div className="rounded-2xl border border-slate-800 bg-navy-900/85 p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Recent Detection Activity</h2>
          <Link to="/admin/reports" className="text-xs font-semibold text-cyan-400 hover:underline">
            View All Reports →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <th className="py-3 pr-4">Report</th>
                <th className="py-3 pr-4">Road Location</th>
                <th className="py-3 pr-4">Hazard</th>
                <th className="py-3 pr-4">Severity</th>
                <th className="py-3 pr-4">Confidence</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">Reported</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {stats.recent_activity.map((item) => (
                <tr key={item.id} className="hover:bg-navy-850/70 transition">
                  <td className="py-3 pr-4 font-mono text-xs text-cyan-300">
                    <Link to={`/results/${item.detection_result_id || item.id}`} className="hover:underline">
                      #{item.id}
                    </Link>
                  </td>
                  <td className="py-3 pr-4 font-medium text-white">{item.road_name}</td>
                  <td className="py-3 pr-4">
                    <HazardBadge type={item.hazard_type} />
                  </td>
                  <td className="py-3 pr-4">
                    <SeverityBadge severity={item.severity} />
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-300">
                    {Number(item.confidence_score).toFixed(1)}%
                  </td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="py-3 text-xs text-slate-400">
                    {new Date(item.reported_at).toLocaleDateString("en-IN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
