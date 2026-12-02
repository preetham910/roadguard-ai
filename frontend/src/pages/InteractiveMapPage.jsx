import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";
import { ExternalLink, Filter, Loader2, MapPin, RefreshCw } from "lucide-react";
import { reportService } from "../services/reportService";
import { resolveMediaUrl } from "../services/api";
import DemoModeBanner from "../components/DemoModeBanner";
import { HazardBadge, SeverityBadge, StatusBadge } from "../components/Badges";

const VVCE_CENTER = [12.3352, 76.6175];

const CORRIDORS = [
  { label: "VVCE Campus", coords: [12.3352, 76.6175], zoom: 16 },
  { label: "Gokulam & KRS Rd", coords: [12.3368, 76.6215], zoom: 15 },
  { label: "Mysuru Overview", coords: [12.3295, 76.6165], zoom: 13 },
];

const SEVERITY_COLORS = {
  Low: { color: "#EAB308", fillColor: "#EAB308" },
  Medium: { color: "#F97316", fillColor: "#F97316" },
  High: { color: "#EF4444", fillColor: "#EF4444" },
  Critical: { color: "#DC2626", fillColor: "#991B1B" },
};

function MapFlyController({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) {
      map.flyTo(target.coords, target.zoom, { duration: 0.7 });
    }
  }, [target, map]);
  return null;
}

export default function InteractiveMapPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hazardFilter, setHazardFilter] = useState("All");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [flyTarget, setFlyTarget] = useState(null);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const data = await reportService.getReports({
        hazard_type: hazardFilter !== "All" ? hazardFilter : undefined,
        severity: severityFilter !== "All" ? severityFilter : undefined,
      });
      setReports(data);
    } catch {
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hazardFilter, severityFilter]);

  const hasSample = reports.some((r) => r.is_sample || r.inference_mode === "demo");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 animate-fade-in-up">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Geospatial Telemetry · OpenStreetMap
          </span>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            VVCE & Mysuru Interactive Hazard Map
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Click any severity-coded marker to inspect road damage imagery, GPS coordinates, and repair status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {CORRIDORS.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={() => setFlyTarget({ ...c, ts: Date.now() })}
              className="rounded-lg border border-slate-700 bg-navy-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-400/50 hover:text-cyan-300"
            >
              {c.label}
            </button>
          ))}
          <button
            onClick={fetchReports}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-navy-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/50"
          >
            <RefreshCw className={`h-4 w-4 text-cyan-400 ${loading ? "animate-spin" : ""}`} />
            Refresh ({reports.length})
          </button>
        </div>
      </div>

      {hasSample && (
        <DemoModeBanner
          inferenceMode="demo"
          isSample={reports.some((r) => r.is_sample)}
          compact
        />
      )}

      {/* Filters & Legend */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-navy-900/85 p-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <Filter className="h-4 w-4 text-cyan-400" />
            Filters:
          </div>

          <select
            value={hazardFilter}
            onChange={(e) => setHazardFilter(e.target.value)}
            aria-label="Filter by hazard type"
            className="rounded-lg border border-slate-700 bg-navy-950 px-3 py-1.5 text-xs font-medium text-white focus:border-cyan-400 focus:outline-none"
          >
            <option value="All">All Hazard Types</option>
            <option value="Pothole">Pothole</option>
            <option value="Road Crack">Road Crack</option>
            <option value="Waterlogging">Waterlogging</option>
          </select>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            aria-label="Filter by severity"
            className="rounded-lg border border-slate-700 bg-navy-950 px-3 py-1.5 text-xs font-medium text-white focus:border-cyan-400 focus:outline-none"
          >
            <option value="All">All Severities</option>
            <option value="Low">Low (Yellow)</option>
            <option value="Medium">Medium (Orange)</option>
            <option value="High">High (Red)</option>
            <option value="Critical">Critical (Dark Red)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          {[
            { label: "Low", hex: "#EAB308" },
            { label: "Medium", hex: "#F97316" },
            { label: "High", hex: "#EF4444" },
            { label: "Critical", hex: "#991B1B" },
          ].map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1.5 text-slate-300">
              <span
                className="h-3 w-3 rounded-full border border-white/40"
                style={{ backgroundColor: item.hex }}
              />
              {item.label}
            </span>
          ))}
        </div>
      </div>

      {/* Leaflet Map */}
      <div className="relative overflow-hidden rounded-2xl border border-cyan-500/25 shadow-2xl">
        {loading && (
          <div className="absolute right-4 top-4 z-[1000] flex items-center gap-2 rounded-lg bg-navy-950/90 px-3 py-1.5 text-xs text-cyan-300 border border-cyan-500/30">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading hazards...
          </div>
        )}
        <MapContainer
          center={VVCE_CENTER}
          zoom={14}
          style={{ height: "580px", width: "100%" }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapFlyController target={flyTarget} />

          {reports.map((rep) => {
            const palette = SEVERITY_COLORS[rep.severity] || SEVERITY_COLORS.Medium;
            const radius = rep.severity === "Critical" ? 12 : rep.severity === "High" ? 10 : 8;

            return (
              <CircleMarker
                key={rep.id}
                center={[rep.latitude, rep.longitude]}
                radius={radius}
                pathOptions={{
                  color: "#ffffff",
                  weight: 1.5,
                  fillColor: palette.fillColor,
                  fillOpacity: 0.92,
                }}
              >
                <Popup maxWidth={290}>
                  <div className="space-y-2.5 p-1 text-slate-100">
                    <img
                      src={resolveMediaUrl(rep.annotated_image_url || rep.image_url)}
                      alt={rep.hazard_type}
                      className="h-32 w-full rounded-lg object-cover border border-slate-700"
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <HazardBadge type={rep.hazard_type} />
                      <SeverityBadge severity={rep.severity} />
                      <StatusBadge status={rep.status} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white leading-snug">
                        {rep.road_name || "VVCE Campus Road"}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {rep.area || "Gokulam III Stage"}, {rep.city || "Mysuru"}
                      </p>
                    </div>
                    <div className="space-y-1 text-[11px] text-slate-300 border-t border-slate-800 pt-2">
                      <p className="font-mono text-cyan-300 flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {Number(rep.latitude).toFixed(5)}, {Number(rep.longitude).toFixed(5)}
                      </p>
                      <p>Confidence: {Number(rep.confidence_score).toFixed(1)}%</p>
                      <p>Reported: {new Date(rep.reported_at).toLocaleString("en-IN")}</p>
                    </div>
                    {rep.detection_result_id && (
                      <Link
                        to={`/results/${rep.detection_result_id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:underline"
                      >
                        Inspect Detection <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}
