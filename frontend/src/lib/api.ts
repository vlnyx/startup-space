import axios from "axios";
import { useAuthStore } from "@/stores/authStore";
import type { AuthResponse } from "@/types/models";

export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string> | null = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (
      error.response?.status === 401 &&
      !original?._retry &&
      !original?.url?.includes("/auth/refresh") &&
      !original?.url?.includes("/auth/login") &&
      !original?.url?.includes("/auth/register")
    ) {
      original._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post<AuthResponse>("/api/auth/refresh", {}, { withCredentials: true })
            .then(({ data }) => {
              useAuthStore.getState().setAuth(data.accessToken, data.user);
              return data.accessToken;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }

        const newToken = await refreshPromise;
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        useAuthStore.getState().logout();
      }
    }
    return Promise.reject(error);
  }
);