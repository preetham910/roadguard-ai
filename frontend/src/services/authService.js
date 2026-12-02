import api from "./api";

export const authService = {
  async register(payload) {
    const response = await api.post("/api/auth/register", {
      full_name: payload.full_name,
      email: payload.email,
      password: payload.password,
      phone: payload.phone ?? null,
    });
    return { status: response.status, data: response.data };
  },

  async login(payload) {
    const response = await api.post("/api/auth/login", {
      email: payload.email,
      password: payload.password,
    });
    return response.data;
  },

  async me() {
    const response = await api.get("/api/auth/me");
    return response.data;
  },
};
