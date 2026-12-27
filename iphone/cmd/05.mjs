import * as k from '../kit.mjs';
const T = async (n, f) => { const t = Date.now(); try { const r = await f(); console.log('OK', n, Date.now() - t, r === undefined ? '' : JSON.stringify(r).slice(0, 300)); } catch (e) { console.log('KO', n, Date.now() - t, String(e).slice(0, 300)); } };
const stop = k.film('ajout');
await T('plus', () => k.press(['Plus', 'MoreMenuButton', 'More'], 3000)); await k.sleep(1500); k.shot('a1'); await k.source('a1');
await T('partager', () => k.press(['Partager', 'ShareButton', 'Share'], 3000)); await k.sleep(2500); k.shot('a2'); await k.source('a2');
await T('ecran', async () => { for (let i = 0; i < 5; i++) { if (await k.press(['Sur l’écran d’accueil', 'Ajouter à l’écran d’accueil', 'Add to Home Screen'], 800)) return i; if (!i && await k.press(['Afficher plus', 'En afficher plus', 'View More'], 500)) await k.sleep(800); else { await k.drag([195, 700], [195, 420]); await k.sleep(900); } } return 'absent'; }); await k.sleep(2500); k.shot('a3'); await k.source('a3');
await T('ajouter', () => k.press(['Ajouter', 'Add'], 4000)); await k.sleep(3500); k.shot('a4'); await k.source('a4');
await stop();
