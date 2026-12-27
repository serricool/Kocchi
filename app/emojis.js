/* © 2026 Léo Fournier - serricool. All rights reserved. */
// Un emoji n'est jamais au milieu de sa ligne de texte, et l'écart change d'un téléphone à l'autre.
// On mesure donc le dessin lui-même, puis on pose son milieu exactement où il faut.
'use strict';
const Emojis = (() => {
  const POLICE = '-apple-system, system-ui, sans-serif', N = 160, S = 96, vus = new Map();
  let toile = null, ligne = null;
  // Écart entre le milieu du dessin et son point d'ancrage (milieu de la largeur, ligne de base), en parts de sa taille.
  function ecart(e) {
    if (vus.has(e)) return vus.get(e);
    if (!toile) { const c = document.createElement('canvas'); c.width = c.height = N; toile = c.getContext('2d', { willReadFrequently: true }); }
    const g = toile, base = N * .72; g.clearRect(0, 0, N, N); g.font = `${S}px ${POLICE}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#000'; g.fillText(e, N / 2, base);
    const d = g.getImageData(0, 0, N, N).data; let x0 = N, x1 = -1, y0 = N, y1 = -1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (d[(y * N + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const r = x1 < 0 ? { x: 0, y: -.35 } : { x: ((x0 + x1 + 1) / 2 - N / 2) / S, y: ((y0 + y1 + 1) / 2 - base) / S };
    if (vus.size > 300) vus.clear(); vus.set(e, r); return r;
  }
  // Dans un dessin : le milieu de l'emoji tombe en (x, y).
  function trace(g, e, x, y, s) {
    const c = ecart(e); g.font = `${s}px ${POLICE}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(e, x - c.x * s, y - c.y * s);
  }
  // Dans la page : où tombe la ligne de base, par rapport au milieu de la ligne.
  function base() {
    if (ligne !== null || !document.body) return ligne || 0;
    const n = document.createElement('div'), p = document.createElement('i'); n.className = 'emoji-mesure'; n.append('x', p); document.body.append(n);
    const a = n.getBoundingClientRect(), b = p.getBoundingClientRect(); n.remove(); return ligne = (b.bottom - (a.top + a.bottom) / 2) / 100;
  }
  function pose(e) {
    const n = document.createElement('span'), c = ecart(e); n.className = 'emoji'; n.textContent = e; n.style.translate = `${(-c.x).toFixed(3)}em ${(-c.y - base()).toFixed(3)}em`; return n;
  }
  const met = (n, e) => { if (n && n.textContent !== e) n.replaceChildren(pose(e)); };
  return { trace, pose, met };
})();
