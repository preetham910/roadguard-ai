import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, History, MapPin, Save, X } from "lucide-react";
import { resolveMediaUrl } from "../services/api";
import { HazardBadge, SeverityBadge, StatusBadge } from "./Badges";
import DemoModeBanner from "./DemoModeBanner";

export default function ReportDetailModal({
  report,
  isOpen,
  onClose,
  isAdmin = false,
  onStatusUpdate,
}) {
  const [status, setStatus] = useState("Pending");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState("annotated");

  useEffect(() => {
    if (report) {
      setStatus(report.status || "Pending");
      setRemarks(report.maintenance_remarks || "");
      setError("");
      setViewMode("annotated");
    }
  }, [report]);

  if (!isOpen || !report) return null;

  const activeImage =
    viewMode === "original"
      ? resolveMediaUrl(report.image_url)
      : viewMode === "segmented" && report.segmented_image_url
      ? resolveMediaUrl(report.segmented_image_url)
      : resolveMediaUrl(report.annotated_image_url || report.image_url);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!onStatusUpdate) return;
    setSaving(true);
    setError("");
    try {
      await onStatusUpdate(report.id, { status, maintenance_remarks: remarks });
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to update report status.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-cyan-500/25 bg-navy-900 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800 bg-navy-900/95 px-6 py-4 backdrop-blur">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-lg font-bold text-white">Hazard Report #{report.id}</h3>
            <HazardBadge type={report.hazard_type} />
            <SeverityBadge severity={report.severity} />
            <StatusBadge status={report.status} />
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <DemoModeBanner inferenceMode={report.inference_mode} compact />

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Visual Inspection
                </span>
                <div className="inline-flex rounded-lg border border-slate-700 bg-navy-950 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setViewMode("original")}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      viewMode === "original" ? "bg-cyan-500 text-navy-950" : "text-slate-300"
                    }`}
                  >
                    Original
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("annotated")}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      viewMode === "annotated" ? "bg-cyan-500 text-navy-950" : "text-slate-300"
                    }`}
                  >
                    YOLO Boxes
                  </button>
                  {report.segmented_image_url && (
                    <button
                      type="button"
                      onClick={() => setViewMode("segmented")}
                      className={`rounded-md px-2.5 py-1 font-medium transition ${
                        viewMode === "segmented" ? "bg-cyan-500 text-navy-950" : "text-slate-300"
                      }`}
                    >
                      Segmented
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-700/80 bg-black">
                <img
                  src={activeImage}
                  alt={`Hazard Report #${report.id}`}
                  className="h-64 w-full object-contain"
                />
              </div>

              {report.detection_result_id && (
                <Link
                  to={`/results/${report.detection_result_id}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
                >
                  Open Full AI Detection Result Page
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>

            <div className="space-y-4">
              <div className="rounded-xl border border-slate-800 bg-navy-850 p-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Location</span>
                  <span className="font-medium text-white text-right">
                    {report.road_name}, {report.area}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">GPS Coordinates</span>
                  <span className="font-mono text-xs text-cyan-300 flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {Number(report.latitude).toFixed(5)}, {Number(report.longitude).toFixed(5)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Confidence</span>
                  <span className="font-mono font-semibold text-white">
                    {Number(report.confidence_score).toFixed(1)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Damaged Area</span>
                  <span className="font-mono text-white">
                    {Number(report.damaged_area_ratio || 0).toFixed(2)}% of frame
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Reported By</span>
                  <span className="text-slate-200">{report.reporter_name || "Citizen"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Reported Time</span>
                  <span className="text-slate-200">
                    {new Date(report.reported_at).toLocaleString("en-IN")}
                  </span>
                </div>
                {report.description && (
                  <div className="pt-2 border-t border-slate-800">
                    <span className="block text-xs text-slate-400 mb-1">Reporter Notes</span>
                    <p className="text-slate-200 text-xs leading-relaxed">{report.description}</p>
                  </div>
                )}
              </div>

              {isAdmin && (
                <form
                  onSubmit={handleSave}
                  className="rounded-xl border border-cyan-500/20 bg-navy-850 p-4 space-y-3"
                >
                  <h4 className="text-sm font-semibold text-white">Update Maintenance Status</h4>
                  {error && (
                    <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
                      {error}
                    </p>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Maintenance Remarks
                    </label>
                    <textarea
                      rows={3}
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Enter crew dispatch notes, repair method, or inspection update..."
                      className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-navy-950 hover:bg-cyan-400 disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? "Saving Update..." : "Save Maintenance Update"}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Maintenance Log History */}
          {report.maintenance_updates && report.maintenance_updates.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-navy-850 p-4">
              <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                <History className="h-4 w-4 text-cyan-400" />
                Maintenance Audit Trail
              </h4>
              <div className="space-y-2.5">
                {report.maintenance_updates.map((upd) => (
                  <div
                    key={upd.id}
                    className="flex flex-col justify-between gap-1 rounded-lg border border-slate-800 bg-navy-950/60 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center"
                  >
                    <div>
                      <span className="font-semibold text-cyan-300">{upd.new_status}</span>
                      {upd.previous_status && (
                        <span className="text-slate-500"> (from {upd.previous_status})</span>
                      )}
                      {upd.remarks && <p className="mt-0.5 text-slate-300">{upd.remarks}</p>}
                    </div>
                    <div className="text-slate-400 sm:text-right shrink-0">
                      <p>{upd.updated_by_name}</p>
                      <p>{new Date(upd.created_at).toLocaleString("en-IN")}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
