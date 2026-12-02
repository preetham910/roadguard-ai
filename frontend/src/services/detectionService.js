import api from "./api";

export const detectionService = {
  async getModelStatus() {
    const { data } = await api.get("/api/detection/model-status");
    return data;
  },

  async uploadMedia(file, onProgress) {
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await api.post("/api/detection/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (evt) => {
        if (onProgress && evt.total) {
          onProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      },
    });
    return data;
  },

  async analyzeMedia(payload) {
    const { data } = await api.post("/api/detection/analyze", payload);
    return data;
  },

  async getResults() {
    const { data } = await api.get("/api/detection/results");
    return data;
  },

  async getResultById(id) {
    const { data } = await api.get(`/api/detection/results/${id}`);
    return data;
  },
};
