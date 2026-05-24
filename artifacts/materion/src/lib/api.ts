import axios from "axios";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";

export const api = axios.create({
  baseURL: `${BASE}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("materion_token");
  if (token) config.headers["Authorization"] = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("materion_token");
      window.location.href = `${BASE}/login`;
    }
    return Promise.reject(error);
  }
);

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("pt-BR");
}

export function formatDatetime(date: string | Date | null | undefined): string {
  if (!date) return "—";
  return new Date(date).toLocaleString("pt-BR");
}
