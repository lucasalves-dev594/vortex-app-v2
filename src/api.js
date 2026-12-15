// Cliente da API do Vortex. A URL pode ser trocada com VITE_API_URL (ex.: para rodar a API local).
const API = (import.meta.env.VITE_API_URL || "https://vortex-api-mydk.onrender.com").replace(/\/$/, "");
const KEY = "vortex_token";

export const getToken = () => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};
export const setToken = (t) => {
  try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch { /* sem storage */ }
};

let onUnauthorized = () => {};
export const setOnUnauthorized = (fn) => { onUnauthorized = fn; };

function message(detail, status) {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return String(detail[0].msg).replace(/^Value error, /, "");
  return `Erro ${status}`;
}

export async function api(path, { method = "GET", body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    payload = new URLSearchParams(form).toString();
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(API + path, { method, headers, body: payload });
  } catch {
    throw new Error("Sem conexão com o servidor. Tente de novo em instantes.");
  }
  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch { /* sem corpo */ }
  if (!res.ok) {
    if (res.status === 401 && token) { setToken(null); onUnauthorized(); }
    throw new Error(message(data?.detail, res.status));
  }
  return data;
}

export async function login(email, password) {
  const d = await api("/auth/login", { method: "POST", form: { username: email, password } });
  setToken(d.access_token);
}

export async function signup({ name, email, password }) {
  await api("/auth/register", { method: "POST", body: { name, email, password } });
  await login(email, password);
}
