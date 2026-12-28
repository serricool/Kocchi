// Opens the app in Safari, adds it to the Home Screen and opens it from there, as anyone would.
import { execFileSync } from 'node:child_process'; import * as k from './kit.mjs'; import { step } from './style.mjs';
export async function setup() {
  execFileSync('xcrun', ['simctl', 'bootstatus', k.UDID, '-b']);
  await step('finger', () => k.session());
  await step('open', async () => { for (let i = 0; i < 4; i++) { try { k.sim('openurl', 'http://localhost:8123/Kocchi/'); } catch (e) { console.log(String(e).slice(0, 150)); } try { await k.js('return 1', false, 25000); return; } catch { /* a first start of Safari can take a minute */ } } throw new Error('the page never opened'); });
  await k.sleep(2500); k.shot('install-1-safari');
  await step('tip', () => k.press(['Fermer', 'xmark.circle.fill'], 2500)); await k.sleep(800);
  await step('share', async () => { let ok = false; for (let i = 0; i < 4 && !ok; i++) { if (!await k.press(['Plus'], 3000)) await k.tap(334, 788); await k.sleep(1800); k.shot('install-2-menu'); ok = await k.press(['Partager', 'ShareButton'], 4000); } if (!ok) throw new Error('no share button'); await k.sleep(9000); k.shot('install-3-partager'); });
  await step('home screen', async () => { for (let i = 0; i < 7; i++) { if (await k.press(['Sur l’écran d’accueil', 'Ajouter à l’écran d’accueil'], 900)) return; if (await k.press(['En voir plus', 'Afficher plus', 'Voir plus'], 300)) await k.sleep(1200); else { await k.drag([195, 700], [195, 420]); await k.sleep(900); } if (i === 6) { await k.source('install-share'); throw new Error('not in the list'); } } });
  await k.sleep(3000); k.shot('install-4-ajouter');
  await step('add', async () => { if (!await k.press(['Ajouter'], 5000)) throw new Error('no button'); await k.sleep(3500); k.shot('install-5-icone'); });
  await step('icon', async () => { if (!await k.press(['Kocchi!'], 5000)) throw new Error('no icon'); console.log(JSON.stringify(await k.js('return [navigator.standalone,innerWidth,innerHeight,document.documentElement.clientHeight,navigator.userAgent]', true, 40000))); await k.sleep(1500); k.shot('install-6-ouverte'); });
}
// The share sheet is already open: go on from there.
export async function goOn() {
  await step('finger', () => k.session());
  await step('home screen', async () => { for (let i = 0; i < 4; i++) if (await k.press(['Sur l’écran d’accueil'], 8000)) return; throw new Error('not in the list'); });
  await k.sleep(5000); k.shot('install-4-ajouter');
  await step('add', async () => { if (!await k.press(['Ajouter'], 15000)) throw new Error('no button'); await k.sleep(5000); k.shot('install-5-icone'); });
  await step('icon', async () => { if (!await k.press(['Kocchi!'], 15000)) throw new Error('no icon'); console.log(JSON.stringify(await k.js('return [navigator.standalone,innerWidth,innerHeight]', true, 60000))); k.shot('install-6-ouverte'); });
}
