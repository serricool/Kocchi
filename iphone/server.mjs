// Serves the app at /Kocchi/ and adds a small helper to the page, so that a test can read it and prepare its data.
// Only this local copy is changed; the files of the app are not.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(process.argv[2]), TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webmanifest: 'application/manifest+json', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2' };
const HELPER = `(() => { const id = Math.random().toString(36).slice(2), post = (u, b) => fetch(u, { method: 'POST', body: JSON.stringify(b) });
  const log = []; addEventListener('error', e => log.push(String(e.message || (e.target && (e.target.src || e.target.href))) + ' ' + (e.filename || '') + ':' + (e.lineno || '')), true); addEventListener('unhandledrejection', e => log.push('promise ' + e.reason)); window.__errors = log;
  (async () => { for (;;) { try { const r = await (await post('/__poll', { id, app: navigator.standalone === true })).json(); if (r.code) { let v; try { v = { ok: await (0, eval)('(async () => {' + r.code + '})()') }; } catch (e) { v = { error: e + ' ' + String(e.stack || '').slice(0, 200) }; } await post('/__result', { n: r.n, ...v }); } } catch { await new Promise(ok => setTimeout(ok, 500)); } } })(); })();`;
let n = 0; const queue = [], waiting = new Map(), polls = [];
const body = q => new Promise(ok => { let s = ''; q.on('data', d => { s += d; }); q.on('end', () => ok(s ? JSON.parse(s) : {})); });
const send = (r, v, type = 'application/json') => { r.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }); r.end(typeof v === 'string' || Buffer.isBuffer(v) ? v : JSON.stringify(v)); };
function match() { for (let i = 0; i < queue.length; i++) { const p = polls.findLastIndex(p => queue[i].app === undefined || p.app === queue[i].app); if (p < 0) continue; const [poll] = polls.splice(p, 1), [job] = queue.splice(i--, 1); clearTimeout(poll.t); send(poll.r, { n: job.n, code: job.code }); } }
http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/__poll') { const b = await body(q), p = { ...b, r }; p.t = setTimeout(() => { const i = polls.indexOf(p); if (i >= 0) { polls.splice(i, 1); send(r, {}); } }, 20000); r.on('close', () => { const i = polls.indexOf(p); if (i >= 0) { polls.splice(i, 1); clearTimeout(p.t); } }); polls.push(p); return match(); }
  if (u.pathname === '/__result') { const b = await body(q), w = waiting.get(b.n); if (w) { waiting.delete(b.n); send(w, b); } return send(r, {}); }
  if (u.pathname === '/__run') { const b = await body(q), job = { n: ++n, code: b.code, app: b.app }; waiting.set(job.n, r); setTimeout(() => { if (waiting.delete(job.n)) { const i = queue.indexOf(job); if (i >= 0) queue.splice(i, 1); send(r, { error: 'no answer from the page' }); } }, b.ms || 15000); queue.push(job); return match(); }
  let f = u.pathname.replace(/^\/Kocchi\//, '/'); if (f.endsWith('/')) f += 'index.html';
  if (f === '/app/__helper.js') return send(r, HELPER, TYPES.js);
  const full = path.join(root, path.normalize(f)); if (!full.startsWith(root) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) { r.writeHead(404); return r.end(); }
  let data = fs.readFileSync(full);
  if (f === '/index.html') data = String(data).replace("script-src 'self'", "script-src 'self' 'unsafe-eval'").replace('<script src="app/version.js">', '<script src="app/__helper.js"></script>\n<script src="app/version.js">');
  send(r, data, TYPES[full.split('.').pop()] || 'application/octet-stream');
}).listen(8123).keepAliveTimeout = 600000;
