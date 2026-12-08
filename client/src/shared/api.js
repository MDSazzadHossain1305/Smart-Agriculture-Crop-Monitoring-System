const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');
export const getToken = () => sessionStorage.getItem('krishi-token');
export function setToken(t) {
  if (t) sessionStorage.setItem('krishi-token', t);
  else sessionStorage.removeItem('krishi-token');
}
export async function api(path, method = 'GET', body) {
  const token = getToken();
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Error(data.message || `Request failed (${res.status})`);
  return data;
}
export const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const money = (n) => new Intl.NumberFormat('en-BD', { style: 'currency', currency: 'BDT', maximumFractionDigits: 2 }).format(n || 0);
