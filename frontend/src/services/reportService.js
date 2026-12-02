import api, { isBackendUnavailableError } from "./api";
import { computeStatsFromReports, getLocalReports, saveLocalReports } from "../data/sampleData";

export const reportService = {
  async getReports(params = {}) {
    try {
      const { data } = await api.get("/api/reports", { params });
      return data;
    } catch {
      let list = getLocalReports();
      if (params.hazard_type && params.hazard_type !== "All") {
        list = list.filter((r) => r.hazard_type === params.hazard_type);
      }
      if (params.severity && params.severity !== "All") {
        list = list.filter((r) => r.severity === params.severity);
      }
      if (params.status && params.status !== "All") {
        list = list.filter((r) => r.status === params.status);
      }
      if (params.search) {
        const q = params.search.toLowerCase();
        list = list.filter((r) =>
          `${r.id} ${r.hazard_type} ${r.road_name} ${r.area} ${r.description || ""} ${r.reporter_name || ""}`
            .toLowerCase()
            .includes(q)
        );
      }
      return list;
    }
  },

  async getMyReports() {
    try {
      const { data } = await api.get("/api/reports/mine");
      return data;
    } catch {
      return getLocalReports();
    }
  },

  async getReportById(id) {
    try {
      const { data } = await api.get(`/api/reports/${id}`);
      return data;
    } catch {
      const list = getLocalReports();
      return list.find((r) => String(r.id) === String(id)) || list[0];
    }
  },

  async updateStatus(id, payload) {
    try {
      const { data } = await api.put(`/api/reports/${id}/status`, payload);
      return data;
    } catch (err) {
      if (isBackendUnavailableError(err)) {
        const list = getLocalReports();
        let updatedItem = null;
        const next = list.map((r) => {
          if (String(r.id) === String(id)) {
            const prevStatus = r.status;
            const now = new Date().toISOString();
            const newLog = {
              id: Date.now(),
              report_id: r.id,
              updated_by_user_id: 1,
              updated_by_name: "Admin Demo",
              previous_status: prevStatus,
              new_status: payload.status,
              remarks: payload.maintenance_remarks || null,
              created_at: now,
            };
            updatedItem = {
              ...r,
              status: payload.status,
              maintenance_remarks: payload.maintenance_remarks ?? r.maintenance_remarks,
              updated_at: now,
              maintenance_updates: [newLog, ...(r.maintenance_updates || [])],
            };
            return updatedItem;
          }
          return r;
        });
        saveLocalReports(next);
        return updatedItem;
      }
      throw err;
    }
  },

  async getDashboardStats() {
    try {
      const { data } = await api.get("/api/dashboard/stats");
      return data;
    } catch {
      return computeStatsFromReports(getLocalReports(), false);
    }
  },
};
