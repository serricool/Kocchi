// Small toolbox: the iPhone (simctl), the finger (Appium), the page (server.mjs).
import { execFileSync, spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
export const UDID = process.env.UDID, OUT = process.env.OUT || path.join(process.env.GITHUB_WORKSPACE, 'out');
fs.mkdirSync(OUT, { recursive: true });
export const sleep = ms => new Promise(ok => setTimeout(ok, ms));
export const sim = (cmd, ...a) => execFileSync('xcrun', ['simctl', cmd, UDID, ...a.map(String)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const SESSION = path.join(process.env.RUNNER_TEMP, 'session');
async function http(method, url, body, ms = 900000) { const r = await fetch(url, { method, body: body && JSON.stringify(body), headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(ms) }); return r.json(); }
export async function session() {
  if (fs.existsSync(SESSION)) return fs.readFileSync(SESSION, 'utf8');
  const r = await http('POST', 'http://localhost:4723/session', { capabilities: { alwaysMatch: { platformName: 'iOS', 'appium:automationName': 'XCUITest', 'appium:udid': UDID, 'appium:noReset': true, 'appium:isHeadless': true, 'appium:newCommandTimeout': 0, 'appium:wdaLaunchTimeout': 600000, 'appium:wdaConnectionTimeout': 600000, 'appium:showXcodeLog': false, 'appium:skipLogCapture': true, 'appium:waitForIdleTimeout': 0 } } });
  if (!r.value.sessionId) throw new Error(JSON.stringify(r.value).slice(0, 1500));
  fs.writeFileSync(SESSION, r.value.sessionId); return r.value.sessionId;
}
export async function wd(method, p, body) { const r = await http(method, `http://localhost:4723/session/${await session()}${p}`, body, 120000); if (r.value && r.value.error) throw new Error(`${p}: ${r.value.message}`.slice(0, 400)); return r.value; }
export const mobile = (name, args = {}) => wd('POST', '/execute/sync', { script: 'mobile: ' + name, args: [args] });
export async function drag(...pts) { // [x, y] in points; the last one is where the finger lifts
  const [a, ...rest] = pts; await wd('POST', '/actions', { actions: [{ type: 'pointer', id: 'f', parameters: { pointerType: 'touch' }, actions: [{ type: 'pointerMove', duration: 0, x: Math.round(a[0]), y: Math.round(a[1]) }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 60 }, ...rest.map(([x, y]) => ({ type: 'pointerMove', duration: 250, x: Math.round(x), y: Math.round(y) })), { type: 'pointerUp', button: 0 }] }] }); }
export const tap = (x, y) => drag([x, y]);
export async function find(...names) { for (const s of names) { const l = await wd('POST', '/elements', { using: '-ios predicate string', value: `(label == "${s}" OR name == "${s}") AND visible == 1` }); if (l.length) return Object.values(l.at(-1))[0]; } return null; }
export async function press(names, wait = 6000) { names = [names].flat(); for (const end = Date.now() + wait; ;) { const e = await find(...names); if (e) { try { await wd('POST', `/element/${e}/click`, {}); return true; } catch { /* gone in the meantime: look again */ } } if (Date.now() > end) return false; await sleep(300); } }
export const shot = name => { const f = path.join(OUT, name + '.png'); sim('io', 'screenshot', f); console.log('picture', name); return f; };
export const source = async name => fs.writeFileSync(path.join(OUT, name + '.xml'), await wd('GET', '/source'));
export async function js(code, app, ms = 15000) { const r = await http('POST', 'http://localhost:8123/__run', { code, app, ms }, ms + 5000); if (r.error) throw new Error(r.error); return r.ok; }
export function film(name) { const p = spawn('xcrun', ['simctl', 'io', UDID, 'recordVideo', '--codec=h264', '--force', path.join(OUT, name + '.mp4')], { stdio: 'ignore' }); return () => new Promise(ok => { p.on('exit', ok); p.kill('SIGINT'); setTimeout(() => { p.kill('SIGKILL'); ok(); }, 15000); }); }
// Touches an element of the page with the finger, at its real place on the screen.
export async function touch(css, { app, text, dy } = {}) {
  const b = await js(`const l=[...document.querySelectorAll(${JSON.stringify(css)})].filter(n=>!n.closest('.ghost')&&n.getClientRects().length&&(${JSON.stringify(text || '')}===''||n.textContent.includes(${JSON.stringify(text || '')})));const n=l[0];if(!n)return null;n.scrollIntoView({block:'nearest'});const r=n.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]`, app);
  if (!b) throw new Error('not on the page: ' + css + ' ' + (text || ''));
  await tap(b[0], b[1] + (dy || 0) + (app ? 0 : 47)); // in Safari the page starts under the clock
}
export async function allow(wait = 2500) { let some = false; for (let end = Date.now() + wait; Date.now() < end; await sleep(250)) if (await press(['Autoriser', 'Autoriser lorsque l’app est active', 'Autoriser une fois', 'Allow', 'Allow While Using App', 'Allow Once'], 0)) { some = true; end = Date.now() + wait; await sleep(500); } return some; }
