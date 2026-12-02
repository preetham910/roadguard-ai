import axios from "axios";

// Production builds on Cloudflare Pages MUST set VITE_API_URL to the Render backend URL.
// Local Vite development defaults to http://127.0.0.1:8010 if VITE_API_URL is omitted.
const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? "http://127.0.0.1:8010" : "")
).replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
  headers: {
    Accept: "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("roadguard_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const path = window.location.pathname;
      if (path !== "/login" && path !== "/register") {
        localStorage.removeItem("roadguard_token");
        localStorage.removeItem("roadguard_user");
      }
    }
    return Promise.reject(error);
  }
);

export const isBackendUnavailableError = (err) => {
  if (!err) return false;
  if (!err.response) return true;
  const status = err.response.status;
  return status >= 500 && !err.response.data?.detail;
};

export const extractApiError = (err, fallback = "Request failed. Please try again.") => {
  if (isBackendUnavailableError(err)) {
    const target = API_BASE_URL || "the configured backend API";
    return `Cannot connect to the RoadGuard backend server at ${target}. Please verify the backend service is running.`;
  }
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d) => d?.msg || JSON.stringify(d)).join(" · ");
  }
  if (typeof err?.response?.data?.message === "string" && err.response.data.message.trim()) {
    return err.response.data.message;
  }
  return err?.message || fallback;
};

export const resolveMediaUrl = (url) => {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) return url;
  return `${API_BASE_URL}${url}`;
};

export default api;
