// The question about the position arrives while the keyboard opens.
import * as k from './kit.mjs'; import * as z from './kocchi.mjs'; import { step } from './style.mjs';
const app = true, look = () => k.js(`const c=document.querySelector('.cherche');return {focus:document.activeElement===c,tape:c&&c.value,vue:visualViewport.height,texte:[...document.querySelectorAll('#page .corps p,#page .corps .item')].filter(n=>!n.closest('.ghost')).map(n=>n.textContent)}`, app);
const see = async n => { k.shot(n); console.log('  ', n, JSON.stringify(await look()).slice(0, 900), 'clavier', !!(await k.find('q', 'a', 'espace', 'space'))); };
async function run(n, answer) {
  await step(n + ' permission', async () => { for (const b of ['com.apple.mobilesafari', 'com.apple.webapp', 'com.apple.WebKit.WebContent']) { try { k.sim('privacy', 'reset', 'location', b); } catch (e) { console.log(b, String(e.stderr || e).slice(0, 120)); } } });
  await step(n + ' prepare', async () => { await z.prepare({ app, state: { places: [], status: {} } }); await z.fresh(); });
  const stop = k.film(n);
  await step(n + ' open', async () => { k.shot(n + '-0'); await k.touch('.choix', { app }); await z.quiet(app); await see(n + '-1-page'); });
  await step(n + ' touch', async () => { await k.touch('.cherche', { app }); for (let i = 0; i < 3; i++) { await k.sleep(500); k.shot(n + '-2-question-' + i); } await k.source(n + '-question'); });
  await step(n + ' answer', async () => { console.log(await k.press(answer, 4000)); await k.sleep(1200); await see(n + '-3-apres'); if (await k.press(answer, 800)) { console.log('second question'); await k.sleep(1000); await see(n + '-3b'); } });
  await step(n + ' type', async () => { if (!(await look()).focus) { console.log('keyboard lost: touching again'); await k.touch('.cherche', { app }); await k.sleep(800); } await k.mobile('keys', { keys: [...'tour eiffel'] }).catch(e => console.log(String(e).slice(0, 200))); await k.sleep(9500); await see(n + '-4-resultats'); });
  await step(n + ' retry', async () => { if (await k.js(`const b=[...document.querySelectorAll('#page .item')].find(n=>n.textContent.includes(T('retry')));if(b)b.id='t-retry';return !!b`, app)) { await k.touch('#t-retry', { app }); await k.sleep(6000); await see(n + '-5-reessayer'); } else console.log('no retry button'); });
  await stop();
}
await run('oui', ['Autoriser', 'Autoriser lorsque l’app est active', 'Autoriser une fois']);
await step('add', async () => { await k.touch('.trouve', { app }); await z.quiet(app); k.shot('oui-6-lieu'); await k.touch('.ajouter', { app }); await z.quiet(app, 1200); k.shot('oui-7-depart'); await k.touch('#sheet .go', { app }); await k.sleep(2500); k.shot('oui-8-demarrer'); await k.source('oui-8'); });
await k.allow(1500);
await run('non', ['Ne pas autoriser', 'Refuser']);
