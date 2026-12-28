// Every style in every language: looks for text that is cut or runs off the screen, on the main pages.
import * as k from './kit.mjs'; import * as z from './kocchi.mjs'; import { cut } from './style.mjs';
const app = true, click = (css, word) => k.js(`const n=[...document.querySelectorAll(${JSON.stringify(css)})].filter(n=>!n.closest('.ghost')&&n.getClientRects().length&&(${word ? `n.textContent.includes(T('${word}'))` : 'true'}))[0];if(!n)throw new Error('missing ${css} ${word || ''}');n.click();return 1`, app);
export async function langs(styles = z.STYLES, codes = z.LANGS, pictures = false) {
  await z.prepare({ app }); await z.start(app); // the questions of iOS, once
  for (const s of styles) for (const l of codes) {
    const see = async n => { await z.quiet(app, 120); const c = await cut(); if (c.length) { console.log(`check ${s} ${l} ${n}`, JSON.stringify(c)); k.shot(`${s}-${l}-${n}`); } else if (pictures) k.shot(`${s}-${l}-${n}`); };
    try {
      await z.prepare({ app, lang: l, look: { style: s, son: false } }); await see('1-depart');
      await click('#sheet .go'); await k.js("for(let i=0;i<60&&document.getElementById('choose').hidden;i++)await new Promise(o=>setTimeout(o,100));return 1", app); await see('2-choix');
      await click('.band:nth-child(3)'); await z.quiet(app, 500); await see('3-fleche');
      await click('#more'); await see('4-plus'); await click('#page .item', 'menu'); await see('5-menu');
      await click('#page .item', 'look'); await see('6-apparence'); await click('#page .tete .corner'); await z.quiet(app); await click('#page .item', 'settings'); await see('7-reglages');
      await click('#page .item', 'offer'); await see('8-nombre'); await click('#page .tete .corner'); await z.quiet(app); await click('#page .tete .corner'); await z.quiet(app); await click('#page .item', 'addPlace'); await see('9-ajout');
      console.log('done', s, l);
    } catch (e) { console.log('KO', s, l, String(e).slice(0, 300)); k.shot(`KO-${s}-${l}`); }
  }
}
