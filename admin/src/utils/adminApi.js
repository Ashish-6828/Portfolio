export const TOKEN_KEY = "portfolio_admin_token";
export const PORTFOLIO_URL = (
  import.meta.env.VITE_PORTFOLIO_URL ||
  (import.meta.env.DEV ? "http://localhost:5173" : "https://aashishkumaryadav.netlify.app")
).replace(/\/+$/, "");

export const SPRITES = [
  "screen", "stack", "phone", "server", "db", "key", "terminal", "rocket",
  "pen", "route", "drop", "compress", "chat", "heart", "school", "trophy", "medal", "cap"
];

export const ICONS = [
  "", "javascript", "typescript", "react", "nextdotjs", "html5", "css3",
  "tailwindcss", "bootstrap", "redux", "nodedotjs", "express", "socketdotio",
  "mongodb", "postgresql", "sqlite", "firebase", "jsonwebtokens", "electron",
  "googleappsscript", "git", "github", "figma", "expo", "linkedin", "leetcode",
  "instagram", "discord", "whatsapp"
];

export const TONES = ["neon", "ink", "butter", "white"];

export async function adminApi(url, opts = {}, onUnauthorized) {
  const token = localStorage.getItem(TOKEN_KEY) || "";
  const headers = { ...(opts.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (opts.body && !(opts.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(url, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    if (onUnauthorized) onUnauthorized();
    throw new Error(data.error || "Session expired. Please login again.");
  }
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export async function uploadAssetFile(file, onUnauthorized) {
  const fd = new FormData();
  fd.append("file", file);
  const res = await adminApi("/api/admin/upload", { method: "POST", body: fd }, onUnauthorized);
  return res.url;
}
