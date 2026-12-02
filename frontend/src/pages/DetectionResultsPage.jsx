import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Cpu,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  ScanLine,
  UploadCloud,
} from "lucide-react";
import { detectionService } from "../services/detectionService";
import { extractApiError, resolveMediaUrl } from "../services/api";
import DemoModeBanner from "../components/DemoModeBanner";
import { HazardBadge, SeverityBadge, StatusBadge } from "../components/Badges";

export default function DetectionResultsPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const initialResult = location.state?.initialResult || null;

  const [result, setResult] = useState(initialResult);
  const [allResults, setAllResults] = useState([]);
  const [loading, setLoading] = useState(!initialResult);
  const [error, setError] = useState("");
  const [showSegmented, setShowSegmented] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!initialResult || String(initialResult.id) !== String(id || initialResult.id)) {
        setLoading(true);
      }
      setError("");
      try {
        const list = await detectionService.getResults();
        if (active) setAllResults(list);
        if (id) {
          const data = await detectionService.getResultById(id);
          if (active) setResult(data);
        } else if (list.length > 0) {
          if (active) setResult(list[0]);
        } else if (active) {
          setResult(null);
          setError("No detection results found yet. Upload a road image or MP4 video to run detection.");
        }
      } catch (err) {
        if (active && !initialResult) {
          setError(extractApiError(err, "Unable to load detection result."));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, initialResult]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-cyan-400">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        Loading AI detection analysis...
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <p className="text-rose-300">{error || "Detection result unavailable."}</p>
        <Link
          to="/upload"
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-navy-950"
        >
          <UploadCloud className="h-4 w-4" /> Upload Road Media
        </Link>
      </div>
    );
  }

  const hazardType = result.primary_hazard_type || result.hazard_type;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 animate-fade-in-up">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to User Dashboard
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              AI Detection Result #{result.id}
            </h1>
            {allResults.length > 1 && (
              <select
                value={result.id}
                onChange={(e) => navigate(`/results/${e.target.value}`)}
                aria-label="Switch detection result"
                className="rounded-lg border border-slate-700 bg-navy-900 px-3 py-1.5 text-xs font-medium text-cyan-300 focus:border-cyan-400 focus:outline-none"
              >
                {allResults.map((item) => (
                  <option key={item.id} value={item.id}>
                    #{item.id} · {item.primary_hazard_type || item.hazard_type} ({item.road_name || "VVCE"})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold ${
              result.inference_mode === "yolo"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : "border-amber-400/40 bg-amber-500/15 text-amber-200"
            }`}
          >
            <Cpu className="h-3 w-3" />
            {result.inference_mode === "yolo" ? "YOLO AI" : "DEMO MODE"}
          </span>
          <HazardBadge type={hazardType} />
          <SeverityBadge severity={result.severity} />
          {result.status && <StatusBadge status={result.status} />}
        </div>
      </div>

      {result.report_id && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              Hazard Report <strong>#{result.report_id}</strong> saved to database with GPS coordinates ({Number(result.latitude).toFixed(5)}, {Number(result.longitude).toFixed(5)}).
            </span>
          </div>
          <Link to="/map" className="font-semibold text-cyan-300 hover:underline">
            View on Interactive Map →
          </Link>
        </div>
      )}

      <DemoModeBanner
        inferenceMode={result.inference_mode}
        isSample={false}
        demoNotice={result.demo_notice}
      />

      {/* Side-by-Side Image Comparison */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-navy-900/85 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
              Original Uploaded Media {result.media_type === "video" ? "(Extracted Keyframe)" : ""}
            </h2>
            <span className="font-mono text-xs text-slate-400">
              {result.preprocessing_info?.original_dimensions || "Original"}
            </span>
          </div>
          <div className="overflow-hidden rounded-xl border border-slate-700 bg-black">
            <img
              src={resolveMediaUrl(result.original_image_url)}
              alt="Original road surface"
              className="h-80 w-full object-contain"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-cyan-500/30 bg-navy-900/85 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-2">
              <ScanLine className="h-4 w-4" />
              {showSegmented ? "Segmented Damaged-Road Area" : "AI-Detected Bounding Boxes"}
            </h2>
            {result.segmentation_available && result.segmented_image_url && (
              <div className="inline-flex rounded-lg border border-slate-700 bg-navy-950 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setShowSegmented(false)}
                  className={`rounded-md px-2.5 py-1 font-medium ${!showSegmented ? "bg-cyan-500 text-navy-950" : "text-slate-300"
                    }`}
                >
                  Bounding Boxes
                </button>
                <button
                  type="button"
                  onClick={() => setShowSegmented(true)}
                  className={`rounded-md px-2.5 py-1 font-medium ${showSegmented ? "bg-cyan-500 text-navy-950" : "text-slate-300"
                    }`}
                >
                  Segmentation Mask
                </button>
              </div>
            )}
          </div>
          <div className="overflow-hidden rounded-xl border border-slate-700 bg-black">
            <img
              src={resolveMediaUrl(
                showSegmented && result.segmented_image_url
                  ? result.segmented_image_url
                  : result.annotated_image_url
              )}
              alt="AI annotated road hazard"
              className="h-80 w-full object-contain"
            />
          </div>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-navy-900/85 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Detection Confidence
          </p>
          <p className="mt-2 font-mono text-3xl font-bold text-cyan-300">
            {Number(result.confidence_score).toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Model: {result.model_name}</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-navy-900/85 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Maximize2 className="h-3.5 w-3.5 text-cyan-400" />
            Damaged Road Area
          </p>
          <p className="mt-2 font-mono text-3xl font-bold text-white">
            {Number(result.damaged_area_ratio || 0).toFixed(2)}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Segmentation: {result.segmentation_available ? "Available" : "Box Estimate"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-navy-900/85 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-cyan-400" />
            GPS Location
          </p>
          <p className="mt-2 font-mono text-sm font-bold text-white">
            {result.latitude ? `${Number(result.latitude).toFixed(5)}° N` : "N/A"},{" "}
            {result.longitude ? `${Number(result.longitude).toFixed(5)}° E` : ""}
          </p>
          <p className="mt-1 text-xs text-slate-400 truncate">
            {result.road_name || "VVCE Campus"}, {result.area || "Mysuru"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-navy-900/85 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-cyan-400" />
            Detection Timestamp
          </p>
          <p className="mt-2 text-sm font-bold text-white">
            {new Date(result.detected_at || result.reported_at).toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Report ID: #{result.report_id || result.id}
          </p>
        </div>
      </div>

      {/* Bounding Box Detections & OpenCV Preprocessing Metadata */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-navy-900/85 p-6">
          <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-white">
            <Layers className="h-5 w-5 text-cyan-400" />
            Localized Hazard Instances ({(result.detections || []).length})
          </h3>
          {(result.detections || []).length === 0 ? (
            <p className="text-sm text-slate-400">No bounding-box hazards exceeded the confidence threshold.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                    <th className="py-2.5 pr-4">#</th>
                    <th className="py-2.5 pr-4">Class</th>
                    <th className="py-2.5 pr-4">Confidence</th>
                    <th className="py-2.5 pr-4">Area %</th>
                    <th className="py-2.5">Bounding Box [x1, y1, x2, y2]</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {result.detections.map((d, idx) => (
                    <tr key={idx}>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-400">{idx + 1}</td>
                      <td className="py-3 pr-4">
                        <HazardBadge type={d.class_name} />
                      </td>
                      <td className="py-3 pr-4 font-mono text-cyan-300">
                        {Number(d.confidence).toFixed(1)}%
                      </td>
                      <td className="py-3 pr-4 font-mono text-slate-200">
                        {Number(d.area_percentage).toFixed(2)}%
                      </td>
                      <td className="py-3 font-mono text-xs text-slate-400">
                        [{d.bbox.map((v) => Math.round(v)).join(", ")}]
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-800 bg-navy-900/85 p-6 space-y-3">
          <h3 className="flex items-center gap-2 text-base font-bold text-white">
            <Cpu className="h-5 w-5 text-cyan-400" />
            OpenCV Preprocessing
          </h3>
          <div className="space-y-2 text-xs">
            {Object.entries(result.preprocessing_info || {}).map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-slate-800/70 pb-1.5">
                <span className="text-slate-400 capitalize">{k.replace(/_/g, " ")}</span>
                <span className="font-mono text-slate-200">{String(v)}</span>
              </div>
            ))}
          </div>
          {result.description && (
            <div className="pt-2">
              <p className="text-xs font-semibold text-slate-400 mb-1">Citizen Notes</p>
              <p className="text-xs text-slate-200 leading-relaxed">{result.description}</p>
            </div>
          )}
          <Link
            to="/map"
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 py-2.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
          >
            <MapPin className="h-4 w-4" />
            Locate on Mysuru Hazard Map
          </Link>
        </div>
      </div>
    </div>
  );
}
