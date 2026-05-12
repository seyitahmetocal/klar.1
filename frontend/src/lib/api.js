import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

const client = axios.create({
  baseURL: API,
  // No withCredentials — proxy returns ACAO:* which is incompatible with credentials.
  // We rely on Bearer token (memory + localStorage) instead of cookies.
});

// In-memory token cache — survives iframe localStorage restrictions
let memUserToken = null;
let memAdminToken = null;

export function setUserToken(t) {
  memUserToken = t;
  try { if (t) localStorage.setItem("klar_token", t); else localStorage.removeItem("klar_token"); } catch {}
}
export function setAdminToken(t) {
  memAdminToken = t;
  try { if (t) localStorage.setItem("klar_admin_token", t); else localStorage.removeItem("klar_admin_token"); } catch {}
}
export function getUserToken() {
  if (memUserToken) return memUserToken;
  try { return localStorage.getItem("klar_token"); } catch { return null; }
}
export function getAdminToken() {
  if (memAdminToken) return memAdminToken;
  try { return localStorage.getItem("klar_admin_token"); } catch { return null; }
}

// Hydrate memory from localStorage on first load (best-effort)
try {
  memUserToken = localStorage.getItem("klar_token");
  memAdminToken = localStorage.getItem("klar_admin_token");
} catch {}

client.interceptors.request.use((cfg) => {
  const url = cfg.url || "";
  const isAdmin = url.startsWith("/admin") || url === "/auth/admin-login";
  const token = isAdmin ? getAdminToken() : getUserToken();
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

export function formatApiError(detail) {
  if (detail == null) return "Bir şeyler ters gitti.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail.map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e))).join(" ");
  if (detail && typeof detail.msg === "string") return detail.msg;
  return String(detail);
}

export default client;
