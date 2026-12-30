const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
const net = { offset: 0, best: Infinity, now: () => Date.now() + net.offset };
async function call(path, data = {}) {
  const sent = Date.now();
  const res = await fetch('/api/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout?.(5000) });
  const out = await res.json(), trip = Date.now() - sent;
  if (!res.ok) throw Object.assign(new Error(out.error), { status: res.status });
  // 每支手機的時鐘都不一樣，用來回最快的那次估算主機時間
  if (trip <= net.best) { net.best = trip; net.offset = out.now + trip / 2 - Date.now(); }
  return out;
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
