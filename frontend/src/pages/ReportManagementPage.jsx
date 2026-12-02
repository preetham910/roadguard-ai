import { useEffect, useState } from "react";
import {
  Eye,
  FileSpreadsheet,
  FileText,
  Loader2,
  MapPin,
  Search,
} from "lucide-react";
import { reportService } from "../services/reportService";
import { resolveMediaUrl } from "../services/api";
import { exportReportsToCSV, exportReportsToPDF } from "../services/exportService";
import DemoModeBanner from "../components/DemoModeBanner";
import { HazardBadge, SeverityBadge, StatusBadge } from "../components/Badges";
import ReportDetailModal from "../components/ReportDetailModal";

export default function ReportManagementPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [hazardType, setHazardType] = useState("All");
  const [severity, setSeverity] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedReport, setSelectedReport] = useState(null);

  const loadReports = async () => {
    setLoading(true);
    try {
      const data = await reportService.getReports({
        hazard_type: hazardType !== "All" ? hazardType : undefined,
        severity: severity !== "All" ? severity : undefined,
        status: statusFilter !== "All" ? statusFilter : undefined,
        search: search.trim() || undefined,
      });
      setReports(data);
    } catch {
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hazardType, severity, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadReports();
  };

  const handleStatusUpdate = async (reportId, payload) => {
    const updated = await reportService.updateStatus(reportId, payload);
    setReports((prev) => prev.map((r) => (r.id === reportId ? updated : r)));
    setSelectedReport(updated);
  };

  const hasSample = reports.some((r) => r.is_sample || r.inference_mode === "demo");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 animate-fade-in-up">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Maintenance Workflow
          </span>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Road Hazard Report Management
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Search submitted incidents, inspect AI imagery, update repair status, and export CSV/PDF logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={reports.length === 0}
            onClick={() => exportReportsToCSV(reports)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-navy-900 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 disabled:opacity-40"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
            Export CSV
          </button>
          <button
            type="button"
            disabled={reports.length === 0}
            onClick={() => exportReportsToPDF(reports)}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-bold text-navy-950 shadow-glow hover:bg-cyan-400 disabled:opacity-40"
          >
            <FileText className="h-4 w-4" />
            Export PDF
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

      {/* Search & Filters */}
      <form
        onSubmit={handleSearchSubmit}
        className="grid gap-3 rounded-2xl border border-slate-800 bg-navy-900/85 p-4 md:grid-cols-12"
      >
        <div className="relative md:col-span-5">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search road name, area, reporter, or notes..."
            className="w-full rounded-xl border border-slate-700 bg-navy-950 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <select
          value={hazardType}
          onChange={(e) => setHazardType(e.target.value)}
          className="md:col-span-2 rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-xs font-medium text-white focus:border-cyan-400 focus:outline-none"
        >
          <option value="All">All Hazards</option>
          <option value="Pothole">Pothole</option>
          <option value="Road Crack">Road Crack</option>
          <option value="Waterlogging">Waterlogging</option>
        </select>

        <select
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
          className="md:col-span-2 rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-xs font-medium text-white focus:border-cyan-400 focus:outline-none"
        >
          <option value="All">All Severities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
          <option value="Critical">Critical</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="md:col-span-2 rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-xs font-medium text-white focus:border-cyan-400 focus:outline-none"
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
        </select>

        <button
          type="submit"
          className="md:col-span-1 inline-flex items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25"
        >
          Filter
        </button>
      </form>

      {/* Reports Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-navy-900/85">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-cyan-400">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading hazard reports...
          </div>
        ) : reports.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-400">
            No hazard reports match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-navy-950/70 border-b border-slate-800 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">ID</th>
                  <th className="px-4 py-3.5">Preview</th>
                  <th className="px-4 py-3.5">Location & GPS</th>
                  <th className="px-4 py-3.5">Hazard</th>
                  <th className="px-4 py-3.5">Severity</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Remarks</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {reports.map((rep) => (
                  <tr key={rep.id} className="hover:bg-navy-850/70 transition">
                    <td className="px-4 py-3.5 font-mono text-xs text-cyan-300">#{rep.id}</td>
                    <td className="px-4 py-3.5">
                      <img
                        src={resolveMediaUrl(rep.annotated_image_url || rep.image_url)}
                        alt={rep.hazard_type}
                        className="h-12 w-20 rounded-lg border border-slate-700 object-cover"
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-white">{rep.road_name || "VVCE Road"}</p>
                      <p className="text-xs text-slate-400">{rep.area}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-cyan-400 flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {Number(rep.latitude).toFixed(4)}, {Number(rep.longitude).toFixed(4)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <HazardBadge type={rep.hazard_type} />
                      <p className="mt-1 font-mono text-[11px] text-slate-400">
                        Conf: {Number(rep.confidence_score).toFixed(1)}%
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <SeverityBadge severity={rep.severity} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={rep.status} />
                    </td>
                    <td className="px-4 py-3.5 max-w-[200px]">
                      <p className="truncate text-xs text-slate-300">
                        {rep.maintenance_remarks || <span className="text-slate-500">No remarks yet</span>}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedReport(rep)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect / Update
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ReportDetailModal
        report={selectedReport}
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        isAdmin={true}
        onStatusUpdate={handleStatusUpdate}
      />
    </div>
  );
}
