// What is special to Kocchi!: invented places, settings, and the path through its screens.
import * as k from './kit.mjs';
export const HERE = [48.8566, 2.3522]; // the simulated walker; every place around is invented
export const STYLES = ['chiffre', 'pixel', 'manga', 'lahaut', 'maillot', 'estampe', 'hi8', 'cassette', 'neon', 'sud', 'compteur', 'piscine'];
export const LANGS = ['fr', 'en', 'nl', 'es', 'de', 'it', 'pt'];
const move = ([lat, lng], deg, m) => [lat + Math.cos(deg * Math.PI / 180) * m / 111320, lng + Math.sin(deg * Math.PI / 180) * m / (111320 * Math.cos(lat * Math.PI / 180))];
export const PLACES = [['☕', 'Café des Nuages', 'Chocolat chaud', 40, 42], ['📚', 'Librairie Papillon', 'Livres rares', 130, 145], ['🖼️', 'Galerie Mirabelle', 'Dessins drôles', 250, 320], ['🥐', 'Boulangerie Tournesol', 'Brioche tiède', 10, 640], ['🗼', 'Tour de l’Horloge bleue', 'Vue sur les toits', 200, 1250]]
  .map(([emoji, name, desc, deg, m]) => { const [lat, lng] = move(HERE, deg, m); return { id: lat.toFixed(5) + ',' + lng.toFixed(5), lat, lng, emoji, name, desc, note: '' }; });
export const at = (deg, m) => k.sim('location', 'set', move(HERE, deg, m).map(x => x.toFixed(6)).join(','));
export const walk = (deg, from, to, speed = 1.4) => k.sim('location', 'start', '--speed=' + speed, '--interval=1', move(HERE, deg, from).join(','), move(HERE, deg, to).join(','));
// Puts places and settings in the phone's memory, then opens the page again as a user would find it.
export async function prepare({ look = {}, state = {}, lang = 'fr', app } = {}) {
  const s = { places: PLACES, status: {}, current: null, test: null, ...state }, l = { style: 'chiffre', menu: 'kocchi', son: true, nombre: '3', ...look };
  await k.js(`localStorage.setItem('kocchi',${JSON.stringify(JSON.stringify(s))});localStorage.setItem('kocchi-look',${JSON.stringify(JSON.stringify(l))});localStorage.setItem('kocchi-lang','${lang}');document.cookie='kocchi-lang=${lang}; path=/Kocchi/; max-age=31536000';sessionStorage.setItem('kocchi-safari',1);setTimeout(()=>location.reload(),150)`, app);
  await k.sleep(1800); await k.js('await document.fonts.ready;return 1', app, 30000);
}
// The simulator has no compass: the page is given one, pointing at `deg`.
export const compass = (deg, app) => k.js(`clearInterval(window.__c);window.__c=setInterval(()=>{const e=new Event('deviceorientation');Object.assign(e,{webkitCompassHeading:${deg},webkitCompassAccuracy:5,beta:25});dispatchEvent(e)},100)`, app);
export async function start(app) { // answers the questions of iOS (position, then compass), also one left from before
  for (let i = 0; i < 3; i++) {
    if (await k.js("return document.querySelector('#sheet:not([hidden]) .go')!==null", app)) await k.touch('#sheet .go', { app });
    await k.allow(1800);
    if (await k.js("return !document.getElementById('choose').hidden||!document.getElementById('page').hidden", app)) return;
  }
  throw new Error('the choice of places never came');
}
export const quiet = (app, ms = 400) => k.js(`const t=Date.now();while(Date.now()-t<9000&&(document.body.matches('.busy,.settling')||document.querySelector('.ghost')))await new Promise(o=>setTimeout(o,60));await new Promise(o=>setTimeout(o,${ms}));return 1`, app);
// Opens the app from its icon; `fresh` closes it first, so that iOS asks its questions again.
export const icon = async () => { k.sim('launch', 'com.apple.springboard'); await k.sleep(1500); for (let i = 0; i < 4; i++) { if (await k.press(['Kocchi!'], 1200)) return; await k.drag([330, 420], [40, 420]); await k.sleep(900); } throw new Error('no icon'); };
export async function fresh() { for (const b of ['com.apple.webapp', 'com.apple.WebClipViewService']) { try { k.sim('terminate', b); console.log('closed', b); } catch { /* not this one */ } } try { k.sim('privacy', 'reset', 'all'); } catch (e) { console.log(String(e.stderr || e).slice(0, 120)); } await icon(); await k.sleep(4000); }
