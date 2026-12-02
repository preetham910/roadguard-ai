import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  Loader2,
  MapPin,
  PlusCircle,
  ScanLine,
  UploadCloud,
  Wrench,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { detectionService } from "../services/detectionService";
import { extractApiError, resolveMediaUrl } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import DemoModeBanner from "../components/DemoModeBanner";
import { HazardBadge, SeverityBadge, StatusBadge } from "../components/Badges";

const HAZARD_COLORS = {
  Pothole: "#EF4444",
  "Road Crack": "#F59E0B",
  Waterlogging: "#22D3EE",
};

export default function UserDashboard() {
  const { user } = useAuth();
  const [results, setResults] = useState([]);
  const [modelStatus, setModelStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");

  useEffect(() => {
    Promise.all([detectionService.getModelStatus(), detectionService.getResults()])
      .then(([statusData, list]) => {
        setModelStatus(statusData);
        setResults(list);
      })
      .catch((err) => {
        setError(extractApiError(err, "Failed to load your detection submissions."));
      })
      .finally(() => setLoading(false));
  }, []);

  const total = results.length;
  const pending = results.filter((r) => (r.status || "Pending") === "Pending").length;
  const inProgress = results.filter((r) => r.status === "In Progress").length;
  const resolved = results.filter((r) => r.status === "Resolved").length;

  const chartData = ["Pothole", "Road Crack", "Waterlogging"].map((cls) => ({
    name: cls,
    count: results.filter((r) => (r.primary_hazard_type || r.hazard_type) === cls).length,
  }));

  const filtered =
    filterStatus === "All"
      ? results
      : results.filter((r) => (r.status || "Pending") === filterStatus);

  const hasSampleItems = results.some((r) => r.is_sample || r.inference_mode === "demo");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8 animate-fade-in-up">
      {/* Welcome Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Citizen Telemetry Overview
          </span>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Welcome back, {user?.full_name?.split(" ")[0] || "Reporter"}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Track your VVCE & Mysuru road hazard submissions, AI confidence scores, and repair progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/map"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-navy-900 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/50"
          >
            <MapPin className="h-4 w-4 text-cyan-400" />
            Explore Hazard Map
          </Link>
          <Link
            to="/upload"
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-xs font-bold text-navy-950 shadow-glow hover:bg-cyan-400"
          >
            <PlusCircle className="h-4 w-4" />
            Upload Road Media
          </Link>
        </div>
      </div>

      {/* Clearly Labelled Demo Mode Banner when trained YOLO weights are unavailable */}
      {(hasSampleItems || (modelStatus && !modelStatus.yolo_model_loaded)) && (
        <DemoModeBanner
          inferenceMode="demo"
          isSample={false}
          compact
        />
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Submissions", value: total, icon: FileCheck2, color: "text-cyan-400" },
          { label: "Pending Review", value: pending, icon: Clock, color: "text-amber-400" },
          { label: "In Progress", value: inProgress, icon: Wrench, color: "text-cyan-300" },
          { label: "Resolved Hazards", value: resolved, icon: CheckCircle2, color: "text-emerald-400" },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-800 bg-navy-900/80 p-5 transition hover:border-cyan-500/35"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {card.label}
                </span>
                <Icon className={`h-5 w-5 ${card.color}`} />
              </div>
              <p className="mt-3 font-mono text-3xl font-bold text-white">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Quick Action + Personal Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-2xl border border-cyan-500/25 bg-gradient-to-br from-navy-900 via-navy-900 to-cyan-950/30 p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold text-cyan-300">
              <ScanLine className="h-3.5 w-3.5" />
              AI Road Inspector
            </span>
            <h2 className="text-xl font-bold text-white">
              Spotted a pothole, crack, or waterlogging?
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Upload a road image (JPG/PNG) or dashcam clip (MP4), or use your device camera to
              tag GPS coordinates and run instant RoadGuard AI analysis.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/upload"
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-navy-950 shadow-glow hover:bg-cyan-400"
            >
              <UploadCloud className="h-4 w-4" />
              Go to Upload Page
            </Link>
            {results[0] && (
              <Link
                to={`/results/${results[0].id}`}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-navy-950/70 px-4 py-3 text-sm font-semibold text-slate-200 hover:border-cyan-400/50"
              >
                Latest AI Result
              </Link>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-navy-900/80 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Submitted Hazards by Category</h2>
            <span className="font-mono text-[11px] text-slate-400">
              {modelStatus?.yolo_model_loaded ? "Live YOLO" : "Sample / Demo Data"}
            </span>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0F172A",
                    borderColor: "rgba(34,211,238,0.3)",
                    borderRadius: "10px",
                    color: "#F8FAFC",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={HAZARD_COLORS[entry.name] || "#22D3EE"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Submissions Grid */}
      <section className="rounded-2xl border border-slate-800 bg-navy-900/80 p-6 space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-white">Recent Hazard Detections</h2>
            <p className="text-xs text-slate-400">
              Select any card to open the full AI Detection Results inspector.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["All", "Pending", "In Progress", "Resolved"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${filterStatus === st
                    ? "bg-cyan-500 text-navy-950"
                    : "border border-slate-700 bg-navy-950 text-slate-300 hover:border-cyan-500/40"
                  }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-cyan-400">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading submissions...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-navy-950/60 py-12 text-center text-sm text-slate-400">
            No detection submissions match this filter.{" "}
            <Link to="/upload" className="text-cyan-400 font-semibold hover:underline">
              Upload a new road image
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => {
              const hazard = item.primary_hazard_type || item.hazard_type;
              return (
                <Link
                  key={item.id}
                  to={`/results/${item.id}`}
                  className="group overflow-hidden rounded-xl border border-slate-800 bg-navy-950/85 transition duration-200 hover:-translate-y-0.5 hover:border-cyan-500/40"
                >
                  <div className="relative h-40 bg-black overflow-hidden">
                    <img
                      src={resolveMediaUrl(item.annotated_image_url || item.original_image_url)}
                      alt={hazard}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute right-2.5 top-2.5 rounded-md bg-navy-950/90 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-amber-300 border border-amber-400/35">
                      {item.inference_mode === "yolo" ? "YOLO AI" : "DEMO MODE"}
                    </span>
                  </div>
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <HazardBadge type={hazard} />
                      <SeverityBadge severity={item.severity} />
                    </div>
                    <p className="text-sm font-semibold text-white truncate">
                      {item.road_name || "VVCE Campus Road"}
                    </p>
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Conf: {Number(item.confidence_score).toFixed(1)}%</span>
                      <StatusBadge status={item.status || "Pending"} />
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-800 pt-2 text-[11px] text-slate-500">
                      <span>{new Date(item.detected_at || item.reported_at).toLocaleDateString("en-IN")}</span>
                      <span className="inline-flex items-center gap-1 text-cyan-400 font-medium">
                        View AI Result <ExternalLink className="h-3 w-3" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
