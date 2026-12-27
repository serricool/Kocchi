// One style, screen by screen, in the app opened from its Home Screen icon.
import * as k from './kit.mjs'; import * as z from './kocchi.mjs';
const app = true;
export const step = async (n, f) => { const t = Date.now(); try { const r = await f(); console.log('OK', n, Date.now() - t, r === undefined ? '' : JSON.stringify(r).slice(0, 900)); return r; } catch (e) { console.log('KO', n, Date.now() - t, String(e).slice(0, 400)); try { k.shot('KO-' + n.replace(/\W+/g, '-')); } catch { /* */ } } };
export const back = () => k.touch('#page .tete .corner', { app });
// Texts cut or out of the screen, read from the page itself.
export const cut = () => k.js(`const W=innerWidth,H=Math.max(innerHeight,document.documentElement.clientHeight),bad=[];for(const n of document.querySelectorAll('body *')){if(n.closest('.ghost,.sr,[hidden],svg')||!n.getClientRects().length)continue;const own=[...n.childNodes].some(c=>c.nodeType===3&&c.textContent.trim());if(!own)continue;const r=document.createRange();r.selectNodeContents(n);const b=r.getBoundingClientRect();if(!b.width)continue;const s=n.closest('.corps,#choose');if(b.left<-1||b.right>W+1||(!s&&(b.bottom>H+1||b.top<40))||(getComputedStyle(n).overflowX!=='visible'&&n.scrollWidth>n.clientWidth+1))bad.push([n.textContent.trim().slice(0,40),n.id||n.className,Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)])}return bad.concat(__errors)`, app);
export async function style(name, { film = true, lang = 'fr', look = {}, only } = {}) {
  const p = `${name}${lang === 'fr' ? '' : '-' + lang}-`, s = async n => { k.shot(p + n); const c = await cut(); if (c.length) console.log('  check', p + n, JSON.stringify(c)); };
  await step(name + ' prepare', () => z.prepare({ app, lang, look: { style: name, nombre: '3', ...look }, state: { status: {} } }));
  z.at(0, 0); const stop = film ? k.film(name) : async () => {}; await k.sleep(500);
  await step(name + ' ready', async () => { await s('1-depart'); });
  await step(name + ' choose', async () => { await z.start(app); await z.compass(0, app); await z.quiet(app, 700); await s('2-choix'); });
  await step(name + ' banner', async () => { await k.js('Releve.prete=true;Releve.dire();return 1', app); await k.sleep(900); await s('3-bandeau'); await k.touch('#later', { app }); await k.sleep(500); });
  await step(name + ' quest', async () => { await k.touch('.band:nth-child(2)', { app }); await z.quiet(app, 1300); await s('4-fleche'); });
  await step(name + ' near', async () => { const q = z.PLACES[1]; k.sim('location', 'set', `${q.lat + 0.00004},${q.lng}`); await k.sleep(3500); await s('5-arrivee'); });
  await step(name + ' more', async () => { await k.touch('#more', { app }); await z.quiet(app); await s('6-plus'); await k.touch('#page .item', { app, text: lang === 'fr' ? 'Menu' : '' }); await z.quiet(app); });
  await step(name + ' menu', async () => { if (lang === 'fr') await s('7-menu'); });
  await step(name + ' search', async () => { await k.js(`const b=[...document.querySelectorAll('#page .item')].find(n=>n.textContent.includes(T('addPlace')));b.id='t-add';return 1`, app); await k.touch('#t-add', { app }); await z.quiet(app); await k.touch('.cherche', { app }); await k.sleep(1500); await s('8-recherche'); });
  await step(name + ' leave', async () => { await back(); await z.quiet(app); await back(); await z.quiet(app); });
  await step(name + ' party', async () => { await k.js(`const b=JSON.parse(localStorage.kocchi);return [b.current,b.status]`, app).then(x => console.log(JSON.stringify(x))); await k.touch('#done', { app }); await z.quiet(app, 500); for (const _ of [1, 2]) { await k.touch('.band', { app }); await z.quiet(app, 700); await k.touch('#done', { app }); if (_ === 1) await z.quiet(app, 500); } for (let i = 1; i < 5; i++) { await k.sleep(300); k.shot(p + '9-fete-' + i); } await z.quiet(app, 800); await s('10-apres'); });
  await stop();
}
