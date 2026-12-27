// How evenly each celebration is drawn. Only the comparison between styles means something: this Mac is far slower than an iPhone.
import * as k from '../kit.mjs'; import * as z from '../kocchi.mjs'; import { step } from '../style.mjs';
const app = true, P = z.PLACES;
for (const s of ['chiffre', 'manga', 'lahaut', 'maillot', 'maillot', 'estampe', 'sud', 'compteur', 'piscine']) await step(s, async () => {
  await z.prepare({ app, look: { style: s, son: s !== 'maillot' }, state: { status: { [P[1].id]: 'done', [P[2].id]: 'done' }, trio: [P[1].id, P[2].id] } }); z.at(0, 0);
  await z.start(app); await z.compass(0, app); await z.quiet(app, 500); await k.touch('.band', { app }); await z.quiet(app, 900);
  await k.js(`window.__t=[];let a=performance.now();const f=t=>{__t.push(Math.round(t-a));a=t;window.__r=requestAnimationFrame(f)};requestAnimationFrame(f);return 1`, app);
  const t = Date.now(); await k.touch('#done', { app }); for (const i of [1, 2, 3]) { await k.sleep(900); k.shot('fete-' + s + '-' + i); } await z.quiet(app, 200).catch(() => {}); 
  return k.js(`cancelAnimationFrame(__r);const l=__t.slice(1);return {images:l.length,total:l.reduce((a,b)=>a+b,0),pires:l.toSorted((a,b)=>b-a).slice(0,8),milieu:l.toSorted((a,b)=>a-b)[l.length>>1]}`, app);
});
