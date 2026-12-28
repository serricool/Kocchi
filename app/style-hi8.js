/* © 2026 Léo Fournier. All rights reserved. */
/* Caméscope : la rue filmée sur une bande Hi8. Deux plans du même quartier (large et rapproché), rangés en couleurs neutres ;
   le code leur donne la teinte de la distance, le grain, les lignes et la bavure de couleur, une fois par cran de zoom. */
const Hi8 = (() => {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), dice = q => () => (q = q * 16807 % 2147483647) / 2147483647;
  const ENCRE = '#08080c', BLANC = '#fbfbf6', ROUGE = '#ff3a26', CYAN = '#2fe6e0', DOT = 'KHi8Text, -apple-system, system-ui, sans-serif';
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  // Hauteur d'une ligne de la vidéo, en points : toujours un nombre entier de pixels du téléphone, pour des lignes nettes.
  const ligne = () => { const z = devicePixelRatio || 1; return Math.max(1, Math.round(1.7 * z)) / z; };

  /* ---------- Images ---------- */
  const pic = {}, wait = {};
  const load = k => wait[k] = wait[k] || new Promise(r => { const i = new Image(); i.onload = () => { pic[k] = i; r(i); }; i.onerror = () => { delete wait[k]; r(null); }; i.src = `app/hi8-${k}.webp`; });

  /* ---------- Le caméscope : une image neutre entre, une image de bande sort ---------- */
  // Teintes de l'ombre à la lumière, par distance. Elles suivent les couleurs chaud / froid de l'appli.
  const TON = [
    [15, '3a0206', '9c0a06', 'ea2a12', 'ffb27c'], [30, '3e0304', 'a81406', 'f43e14', 'ffbe80'], [48, '380402', 'ae2606', 'fb5e14', 'ffd488'], [62, '3a0a02', 'b03a06', 'ff841a', 'ffe690'],
    [120, '48200a', 'c0600e', 'ffa030', 'fff2b8'], [210, '4a2e20', 'c0803e', 'ffc068', 'fff8de'], [400, '40302e', 'a88662', 'f6d6a2', 'fffcf0'], [600, '161b28', '556a80', 'b0c8dc', 'fcfefa'], [850, '0e1424', '46607f', '98bcdf', 'f8fcff']
  ].map(([d, ...c]) => [Math.log(d), c.map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)))]);
  const CRAN = [0, .36, .7, 1];
  function courbe(stops) {
    const t = new Uint8ClampedArray(768);
    for (let i = 0; i < 256; i++) { const x = i / 255; let k = 0; while (k < 2 && x > CRAN[k + 1]) k++; const f = (x - CRAN[k]) / (CRAN[k + 1] - CRAN[k]); for (let j = 0; j < 3; j++) t[j * 256 + i] = stops[k][j] + (stops[k + 1][j] - stops[k][j]) * f; }
    return t;
  }
  function teinte(d) {
    const x = Math.log(d); let i = 0; while (i < TON.length - 2 && x > TON[i + 1][0]) i++;
    const [a, A] = TON[i], [b, B] = TON[i + 1], f = clamp((x - a) / (b - a));
    return courbe(A.map((c, j) => c.map((v, k) => v + (B[j][k] - v) * f)));
  }
  let grain = null;
  function bruit() {
    if (grain) return grain;
    const r = dice(77), a = new Float32Array(4096), b = new Float32Array(4096); let u = 0, v = 0;
    for (let i = 0; i < 4096; i++) { const n = r() + r() + r() - 1.5; u += (n - u) * .62; v += (n - v) * .07; a[i] = u; b[i] = v; }
    return grain = [a, b];
  }
  let atelier = null;
  // `ton` : courbe de couleur ; `mou` : force du décalage des lignes, pour une image en pause.
  function filme(out, src, [sx, sy, sw, sh], w, n, { ton, seed = 1, sat = 1, miroir = false, mou = 0, doux = .75, bruit: fort = 1 }) {
    atelier = atelier || mk(1, 1).getContext('2d', { willReadFrequently: true });
    const c = atelier.canvas; if (c.width !== w || c.height !== n) { c.width = w; c.height = n; }
    atelier.setTransform(miroir ? -1 : 1, 0, 0, 1, miroir ? w : 0, 0); atelier.imageSmoothingQuality = 'high'; atelier.drawImage(src, sx, sy, sw, sh, 0, 0, w, n);
    const a = atelier.getImageData(0, 0, w, n).data;
    if (out.width !== w || out.height !== n * 2) { out.width = w; out.height = n * 2; }
    const g = out.getContext('2d'), im = g.createImageData(w, n * 2), o = im.data, r = dice(seed * 7919 + 11), [N, C] = bruit();
    let j = 0;
    for (let y = 0; y < n; y++) {
      j = j * .74 + (r() - .5) * .95;
      const bas = y - (n - 6); let dx = j + (y & 1 ? .35 : 0) + (bas > 0 ? bas ** 1.6 * 1.5 : 0);
      if (mou) dx += mou * (Math.sin(y * .05 + seed) * 2.4 + (r() - .5) * 5 + 26 * Math.exp(-(((y / n - .56) / .035) ** 2)));
      const q = r() * 4096 | 0, h = r() * 4096 | 0, trait = (r() - .5) * .018, row = y * w * 4, dst = y * 2 * w * 4;
      let cr = 0, cb = 0, lp = -1;
      for (let x = 0; x < w; x++) {
        const p = clamp(x - dx, 0, w - 1.01), i = p | 0, f = p - i, s = row + i * 4;
        const R = a[s] + (a[s + 4] - a[s]) * f, G = a[s + 1] + (a[s + 5] - a[s + 1]) * f, B = a[s + 2] + (a[s + 6] - a[s + 2]) * f, l = .3 * R + .59 * G + .11 * B;
        if (lp < 0) { lp = l; cr = R - l; cb = B - l; }
        lp += (l - lp) * .4; cr += (R - l - cr) * .24; cb += (B - l - cb) * .2; // la couleur traîne vers la droite
        const k = (N[(q + x) & 4095] * .078 * fort + trait) * (1.2 - l / 420) * 255, v = l + doux * (l - lp) + k, u = C[(h + x) & 4095] * 46, e = dst + x * 4;
        o[e] = ton[clamp(v + sat * cr + u, 0, 255) | 0]; o[e + 1] = ton[256 + (clamp(v - sat * (.51 * cr + .19 * cb) - u * .4, 0, 255) | 0)]; o[e + 2] = ton[512 + (clamp(v + sat * cb + u * .5, 0, 255) | 0)]; o[e + 3] = 255;
      }
      o.copyWithin(dst + w * 4, dst, dst + w * 4);
    }
    g.putImageData(im, 0, 0);
  }

  /* ---------- Le zoom : un cran tous les quarts d'octave, le plan rapproché prend la suite à mi-chemin ---------- */
  const PRES = 11, LOIN = 950, clamp2 = d => Math.max(15, Math.min(LOIN, d)), dist = n => LOIN / 2 ** (n / 4);
  const cran = (d, last) => { const x = 4 * Math.log2(LOIN / clamp(d, 15, LOIN)); return last !== undefined && Math.abs(x - last) < .62 ? last : Math.round(x); };
  const zoom = (d, k, large) => { d = clamp2(d); const z = k === 'rue' ? 1.25 * (640 / d) ** .4 : 1.2 * (55 / d) ** (d > 55 ? .16 : .32); return Math.max(1, large ? z / 1.35 : z); };
  // Trois cadrages du quartier, un par bande : large, serré sur le bout de la rue, serré sur les vitrines. La flèche garde celui de la bande touchée.
  const PRISE = [{ z: 1, x: 0, y: 14 }, { z: 1.45, x: .62, y: 46 }, { z: 1.2, x: -.3, y: 92 }];
  const VISE = { rue: [.44, .6], pres: [.36, .62] }, plan = n => n < PRES ? 'rue' : 'pres';
  // Ce que voit l'objectif : un rectangle de l'image, serré autour du point visé.
  function cadre(k, z, w, h, dx) { const i = pic[k], u = Math.min(i.width, i.height * w / h) / z, v = u * h / w, [x, y] = VISE[k]; return [(i.width - u) * clamp(x + dx), (i.height - v) * y, u, v]; }
  function tourne(c, n, z, w, h, V, k = plan(n)) { filme(c, pic[k], cadre(k, z * V.z, w, h, V.x), Math.round(w), Math.ceil(h / ligne()), { ton: teinte(dist(n)), seed: n + 3, sat: n < PRES ? 1.45 : 1.75 }); }

  /* ---------- L'incrustation ---------- */
  function run(rows, f) { rows.forEach((r, y) => { for (let x = 0; x < r.length;) { if (r[x] !== '#') { x++; continue; } let e = x; while (r[e] === '#') e++; f(x, y, e - x); x = e; } }); }
  function blocs(g, rows, x, y, cw, ch, bord, fill = BLANC, frange = .7) {
    const put = (c, d, m) => { g.fillStyle = c; run(rows, (a, b, n) => g.fillRect(x + a * cw - m + d, y + b * ch - m, n * cw + 2 * m, ch + 2 * m)); };
    put(ENCRE, 0, bord); if (frange) { put(ROUGE, frange, 0); put(CYAN, -frange, 0); } put(fill, 0, 0);
  }
  const FLECHE = [[0, -1.02], [.8, -.08], [.29, -.08], [.29, .98], [-.29, .98], [-.29, -.08], [-.8, -.08]], K = 19, CASE = 6;
  function fleche(c, deg) {
    const a = deg * Math.PI / 180, P = FLECHE.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]), z = Math.min(3, devicePixelRatio || 1), m = 4, S = K * CASE + 2 * m;
    const dans = (x, y) => { let q = false; for (let i = 0, j = 6; i < 7; j = i++) { const [e, b] = P[i], [p, s] = P[j]; if (b > y !== s > y && x < (p - e) * (y - b) / (s - b) + e) q = !q; } return q; };
    const rows = Array.from({ length: K }, (_, y) => Array.from({ length: K }, (_, x) => dans((x + .5) / K * 2.1 - 1.05, (y + .5) / K * 2.1 - 1.05) ? '#' : '.').join(''));
    if (c.width !== Math.round(S * z)) c.width = c.height = Math.round(S * z);
    const g = c.getContext('2d'); g.setTransform(z, 0, 0, z, 0, 0); g.clearRect(0, 0, S, S); blocs(g, rows, m, m, CASE, CASE, 2.6);
  }
  // L'emoji du lieu, en gros points cernés de noir, comme s'il sortait du générateur de titres.
  const emo = new Map(), EM = 26;
  function emoji(e) {
    if (emo.has(e)) return emo.get(e);
    const z = 6, big = mk(EM * z, EM * z), b = big.getContext('2d', { willReadFrequently: true }), c = mk(EM + 4, EM + 4), g = c.getContext('2d'), on = [];
    b.fillStyle = BLANC; Emojis.trace(b, e, EM * z / 2, EM * z / 2, EM * z * .86);
    const d = b.getImageData(0, 0, EM * z, EM * z).data;
    for (let y = 0; y < EM; y++) for (let x = 0; x < EM; x++) { let r = 0, v = 0, u = 0, a = 0; for (let j = 0; j < z; j++) for (let i = 0; i < z; i++) { const q = ((y * z + j) * EM * z + x * z + i) * 4, k = d[q + 3]; r += d[q] * k; v += d[q + 1] * k; u += d[q + 2] * k; a += k; } if (a / z / z > 110) on.push([x, y, `rgb(${[r, v, u].map(t => Math.round(t / a)).join()})`]); }
    g.fillStyle = ENCRE; on.forEach(([x, y]) => { g.fillRect(x + 1, y + 1, 3, 3); g.fillRect(x, y + 2, 5, 1); g.fillRect(x + 2, y, 1, 5); }); on.forEach(([x, y, c]) => { g.fillStyle = c; g.fillRect(x + 2, y + 2, 1, 1); });
    if (emo.size > 40) emo.clear(); emo.set(e, c); return c;
  }
  const copie = c => { const n = mk(c.width, c.height); n.getContext('2d').drawImage(c, 0, 0); return n; };

  /* ---------- La neige d'une bande qui saute ---------- */
  const flocons = {};
  function neige(n, image = 0) { // n lignes de haut, trois images possibles
    const id = n + '/' + image; if (flocons[id]) return flocons[id];
    const c = mk(390, n * 2), g = c.getContext('2d'), im = g.createImageData(390, n * 2), o = im.data, r = dice(41 + image * 97 + n);
    for (let y = 0; y < n; y++) {
      const k = .1 + r() * .22, fin = Math.min(1, 1.5 - Math.abs(y - (n - 1) / 2) / (n / 2) * 1.25), sol = 1.35 - .55 * fin; let v = r(), u = v;
      for (let x = 0; x < 390; x++) { if (r() < k) u = r(); v += (u - v) * .5; const t = clamp((v - .4) * 3.4), a = clamp((v * 1.25 - (sol - .75)) * 5) * clamp(fin * 1.7 + .1), q = (y * 2 * 390 + x) * 4; o[q] = 12 + 232 * t; o[q + 1] = 12 + 236 * t; o[q + 2] = 18 + 237 * t; o[q + 3] = 255 * a; }
      o.copyWithin((y * 2 + 1) * 1560, y * 2 * 1560, (y * 2 + 1) * 1560);
    }
    g.putImageData(im, 0, 0); return flocons[id] = c;
  }

  /* ---------- L'écran de la flèche ---------- */
  function make() {
    const box = document.createElement('div'); box.className = 'hi8';
    box.innerHTML = '<canvas class="rue"></canvas><canvas class="rue"></canvas><div class="lignes"></div><canvas class="saut"></canvas><div class="rec"><i></i>REC</div><div class="fl"><canvas class="gros"></canvas><span class="cible"></span></div><div class="zoom"><b>W</b><span><i></i></span><b>T</b></div>';
    box.style.setProperty('--ligne', ligne() + 'px');
    ['rue', 'pres'].forEach(k => load(k).then(() => { if (box.vu && plan(box.vu.n) === k) { box.n = null; image(box, box.vu.n, box.vu.large); } bandes(); }));
    veille(); return box;
  }
  // Le zoom de la caméra : l'image est filmée au cran juste en dessous, la carte graphique l'agrandit en continu,
  // et le cran suivant se fond par-dessus au même cadrage. Aucun à-coup, une seule image filmée de temps en temps.
  const PAS = 1100, FONDU = 380;
  function image(box, n, large = false, d = box.d) {
    if (large) d = dist(n); // pendant le vol, exactement le cadre de la bande touchée
    box.vu = { n, large }; box.d = d;
    const w = innerWidth, h = document.body.clientHeight, k = plan(n), V = PRISE[box.prise || 0], but = zoom(d, k, large), base = Math.min(but, zoom(dist(n - .7), k, large)), key = [n, base.toFixed(3), w, h, box.prise].join();
    if (!pic[k]) return;
    const pose = calme.matches || box.n === undefined || box.n === null || document.body.classList.contains('busy');
    const origine = `${clamp(VISE[k][0] + V.x) * 100}% ${VISE[k][1] * 100}%`, bouge = (v, x) => { const c = v.c; c.style.transition = pose ? 'none' : `transform ${PAS}ms linear`; c.style.transform = `scale(${(x / v.z).toFixed(4)})`; };
    // Un fondu ou un saut de bande va toujours au bout : le cran demandé entre-temps attend son tour, il reste donc toujours une image pleine à l'écran.
    const reste = pose ? 0 : (box.occupe || 0) - performance.now(); clearTimeout(box.apres);
    if (box.key !== key && reste > 0) { box.apres = setTimeout(() => { if (box.isConnected) image(box, box.vu.n, box.vu.large); }, reste + 10); if (box.vue.k === k) bouge(box.vue, Math.max(but, box.vue.z)); return; }
    if (box.key !== key || box.n === null) {
      const avant = box.vue, coupe = !pose && avant && avant.k !== k, c = avant ? box.querySelectorAll('.rue')[avant.c === box.querySelector('.rue') ? 1 : 0] : box.querySelector('.rue');
      // Où en est l'ancienne image à cet instant : la nouvelle reprend exactement au même agrandissement.
      const vu = avant && !coupe ? avant.z * (new DOMMatrixReadOnly(getComputedStyle(avant.c).transform).a || 1) : but, z = Math.min(base, coupe ? base : vu), v = { c, k, z };
      c.getAnimations().forEach(a => a.cancel()); tourne(c, n, z, w, h, V, k);
      c.style.transformOrigin = origine; c.style.transition = 'none'; c.style.transform = `scale(${((pose ? but : vu) / z).toFixed(4)})`; c.style.zIndex = 1; if (avant) avant.c.style.zIndex = 0;
      c.style.visibility = ''; c.offsetWidth;
      if (avant && !pose) { if (coupe) saute(box, c); else c.animate({ opacity: [0, 1] }, { duration: FONDU, easing: 'linear' }); if (!coupe) bouge(avant, but); }
      clearTimeout(box.cache); if (avant) box.cache = setTimeout(() => { if (box.vue !== avant) avant.c.style.visibility = 'hidden'; }, pose ? 0 : 700);
      box.vue = v; box.key = key; box.n = n; box.occupe = pose ? 0 : performance.now() + (coupe ? 430 : FONDU + 10);
    }
    bouge(box.vue, but);
  }
  // La bande saute : une barre de neige traverse l'image et découvre le nouveau plan derrière elle.
  function saute(box, neuf) {
    if (calme.matches) return; const s = box.querySelector('.saut'), src = neige(26, 1); if (s.width < 300) { s.width = src.width; s.height = src.height; s.getContext('2d').drawImage(src, 0, 0); }
    const h = document.body.clientHeight, o = { duration: 420, easing: 'cubic-bezier(.4, .1, .5, 1)' }; s.animate({ transform: [`translateY(${h}px)`, 'translateY(-90px)'], opacity: [1, 1] }, o);
    if (neuf) neuf.animate({ clipPath: [`inset(${h + 45}px 0 -${h}px 0)`, `inset(-45px 0 -${h}px 0)`] }, o);
  }
  const taille = t => { // longueur du nom : 0 tient sur une ligne en grand, 1 sur deux, 2 au-delà
    const l = (s, max) => { let n = 1, x = 0; s.split(' ').forEach(m => { const u = [...m].reduce((a, c) => a + (c > '\u2e7f' ? 2 : 1), 0); if (x && x + 1 + u > max) { n += 1; x = 0; } x += (x ? 1 : 0) + u; if (x > max) { n += Math.floor((x - 1) / max); x = (x - 1) % max + 1; } }); return n; }, w = innerWidth - 48;
    return l(t, Math.floor(w / 16)) < 2 ? 0 : l(t, Math.floor(w / 13.34)) < 3 ? 1 : 2;
  };
  let oeil = null;
  function veille() { // le nom peut changer sans que la distance change
    const q = document.getElementById('qname'); if (oeil || !q) return;
    const voir = () => { const b = q.querySelector('b'); q.dataset.long = b ? taille(b.textContent) : 0; };
    oeil = new MutationObserver(voir); oeil.observe(q, { childList: true, subtree: true, characterData: true }); voir();
  }
  const step = (n, k, v) => { if (n[k] !== v) n[k] = v; };
  function quest(box, { d, e, here, q }) {
    const num = document.getElementById('num'), t = num.textContent, bar = box.querySelector('.zoom i'), x = clamp(Math.log(LOIN / d) / Math.log(LOIN / 20));
    step(q.dataset, 'len', /[.,]/.test(t) ? 'v' : String(t.length));
    step(q.dataset, 'km', String(Geo.loin(d)));
    step(bar.style, 'left', (x * 100).toFixed(1) + '%');
    const em = box.querySelector('.cible'); if (em.dataset.e !== e) { em.dataset.e = e; em.replaceChildren(copie(emoji(e))); }
    const n = cran(d, box.n === null ? undefined : box.n), vol = q.classList.contains('flying');
    if (here && box.here === false && !vol) saute(box); box.here = !!here;
    clearTimeout(box.t);
    if (vol) {
      const b = [...document.querySelectorAll('#bands .band')].findIndex(b => !b.closest('[hidden]') && b.querySelector('.big').textContent === t && b.querySelector('.emo').dataset.px === e); box.prise = b < 0 ? 0 : b % 3;
      image(box, n, true, d); box.t = setTimeout(() => { if (box.isConnected && !q.hidden) image(box, box.n === null || box.n === undefined ? n : box.n); }, 660);
    } else image(box, n, false, d);
  }
  function turn(box, deg) {
    const off = deg === null; if (off !== box.off) { box.off = off; box.classList.toggle('sans', off); } if (off) return;
    const k = ((Math.round(deg / 5) * 5) % 360 + 360) % 360; if (k !== box.k) { box.k = k; fleche(box.querySelector('.gros'), k); }
  }

  /* ---------- Le choix : trois plans de la même bande ---------- */
    function band(b, { d, i }) {
    ['rue', 'pres'].forEach(load); veille();
    const e = b.querySelector('.emo'); if (e && !e.dataset.px) { e.dataset.px = e.textContent; e.replaceChildren(copie(emoji(e.textContent))); }
    let c = b.querySelector('.plan'); if (!c) { c = mk(1, 1); c.className = 'plan'; c.style.objectPosition = `50% ${PRISE[i % 3].y}%`; b.prepend(c); b.style.setProperty('--ligne', ligne() + 'px'); }
    const s = b.querySelector('.cut'); if (i && s && !s.firstChild) { s.append(copie(neige(13, i))); }
    const n = cran(d, c.dataset.n === undefined ? undefined : +c.dataset.n); c.dataset.d = d;
    if (!pic[plan(n)] || c.dataset.n === String(n)) return;
    c.dataset.n = n; tourne(c, n, zoom(dist(n), plan(n), true), innerWidth, document.body.clientHeight, PRISE[i % 3]);
  }
  const bandes = () => document.querySelectorAll('#bands .plan').forEach(c => { const b = c.closest('.band'); band(b, { d: +c.dataset.d, i: [...b.parentNode.children].indexOf(b) }); });

  /* ---------- La fin : trois plans de la bande, choisis d'après le lieu ---------- */
  // Chaque genre donne ses plans, du plus juste au plus général. Un plan : image, cadre (x, y, zoom).
  const LIEUX = {
    vinyles: [['vinyles', .5, .55, 1], ['pres', .1, .74, 1.12], ['vinyles', .1, .8, 1.5]], mall: [['mall', .45, .75, 1], ['mall', .95, 1, 1.5], ['boutique', .5, .6, 1]], boutique: [['boutique', .5, .6, 1], ['boutique', 0, .5, 1.5], ['mall', .5, 1, 1.35]], bar: [['jazz', .5, .5, 1], ['jazz', .95, .3, 1.5], ['resto', .2, .6, 1.25]], resto: [['resto', .4, .5, 1], ['resto', .9, .2, 1.5], ['ruelle', .5, .6, 1.2]],
    temple: [['temple', .5, .3, 1], ['temple', .5, .62, 1.75], ['parc', .3, .5, 1.2]], parc: [['parc', .4, .6, 1], ['parc', .95, .7, 1.45], ['temple', 0, .2, 1.4]], musee: [['musee', .5, .6, 1], ['musee', .9, .45, 1.5], ['mall', .3, .7, 1.2]], vue: [['vue', .5, .5, 1], ['vue', .62, .1, 1.5], ['rue', .5, .5, 1]], rue: [['pres', .3, .66, 1], ['rue', .5, .76, 1], ['rue', .05, .55, 1.3]],
    garage: [['garage', .5, .6, 1], ['garage', .1, .25, 1.55], ['garage', .95, .75, 1.6]], ruelle: [['ruelle', .5, .5, 1], ['ruelle', .85, .55, 1.6], ['ruelle', .15, .75, 1.5]], sucre: [['patisserie', .5, .7, 1], ['patisserie', .1, .45, 1.5], ['patisserie', .85, .75, 1.6]], electro: [['electro', .5, .6, 1], ['electro', .35, .5, 1.6], ['electro', .95, .7, 1.5]], mode: [['mode', .4, .45, 1], ['mode', .25, .95, 1.5], ['mode', 1, .6, 1.5]]
  };
  // Pour chaque genre : ses mots (français et anglais), puis ses emojis. Le premier qui répond l'emporte.
  const GENRE = [
    ['ruelle', /ruelle|izakayas|quartier (ancien|rétro|populaire|historique|des geishas)|vieille ville|old town|\balley/iu, /[🏮]/u],
    ['mall', /centre commercial|galerie marchande|rue (marchande|commerçante)|grands? magasin|department store|shopping|\bmall\b|outlet/iu, /[🏬🏢🏨🏟🏫🏥🏦🏤🏣🚉✈🛫]/u],
    ['bar', /\b(bars?|pubs?|jazz|gin|sake|night ?club|discoth[eè]que|disco|kissa|izakaya|cocktails?|whisky|brewery|taproom|karaoke)\b|discothèque|karaoké|boîte de nuit|cave à |(café|coffee).*(vinyle|vinyl|records)/iu, /[🎷🍸🍹🍺🍻🍷🥃🍶🪩🎤🥂]/u],
    ['vinyles', /vinyl|disquaire|disques|\brecords?\b|librairie|bookshop|book ?store|\bbooks?\b|\blivres?\b|bouquin|papeterie|stationery|\bmanga|biblioth|\blibrary\b/iu, /[🎧💿📀📚📖📕🎵🎶🎸🎹🎺🎻📼🗞✏🖊]/u],
    ['electro', /[ée]lectro|jeux?\b|\bgames?\b|gaming|arcade|maquette|miniature|figurine|jouet|\btoys?\b|pok[eé]mon|console|informatique|computer|cam[eé]ras?\b|\bhobby|modélisme|\brobot/iu, /[🎮🕹👾🤖🔌⚡💻🖥📱📷📸🎥🧸🪀🧩🔧🧍📺🔋]/u],
    ['vue', /cable car|téléphérique|funiculaire|\bvues?\b|\bview|panoram|observato|belvédère|lookout|rooftop|skyline|\btower\b(?! records)|\btour (eiffel|de |du )/iu, /[🌆🌇🌉🗼🗾🌁🚡🚠🗽]/u],
    ['musee', /mus[ée]e|museum|galerie|gallery|\bexpo|théâtre|theat(re|er)|cin[eé]ma|\bop[eé]ra|monument|mémorial|memorial|sculpture|statue|beaux-arts|\bart\b/iu, /[🖼🎨🏛🎭🗿🎬🎞]/u],
    ['garage', /\b(autos?|automobiles?|voitures?|cars?|garage|showroom|motos?|motorcycles?|karting|racing|parking)\b|préparateur|mécani/iu, /[🏎🚗🚘🚙🏍🛞⛽🏁🛻🚕]/u],
    ['sucre', /p[âa]tiss|pastry|boulang|baker|brioche|\bmochi|g[âa]teau|\bcakes?\b|do(ugh)?nut|dessert|confiser|chocolat|candy|glacier|gelato|ice cream|cr[êe]pe|gaufre|waffle|wagashi|taiyaki|dorayaki|cookie|salon de thé|tea ?(room|house)|coffee|\bcaf[ée]|torréfact/iu, /[🍡🍰🎂🧁🍩🍪🍫🍬🍭🍦🍧🍨🍮🥐🍞🥖🥨🧇☕🍵🫖🧋]/u],
    ['resto', /restau|\brestos?\b|ramen|sushi|\budon|\bsoba|curry|pizz|burger|\bgrill|barbecue|\bbbq|steak|noodle|nouilles|\bdiner\b|brasserie|bistro|trattoria|tapas|tacos|kebab|\bfood\b|cantine|buffet|poisson|\bfish|alimentaire|traiteur|cuisine|gyoza|tempura|yaki(tori|niku)|okonomiyaki|takoyaki|tonkatsu/iu, /[🍜🍣🍱🍛🍚🍤🍢🥟🍗🍖🥩🥞🌶🐙🐷🐟🍕🍔🌮🌯🥗🍝🥘🍲🍽🍴🥪🌭🍟🦐🦞🦀🍙🥢🥙🧆🥓]/u],
    ['temple', /temple|sanctuaire|shrine|chapel|château|castle|\bpala(is|ce)\b|cath[ée]dral|basili|église|church|mosqu|synagog|abb(aye|ey)|monast|pagod/iu, /[⛩🛕🪷🏯🏰⛪🕌🕍🎋🎎🙏]/u],
    ['parc', /\bpar(c|k)s?\b|jardin|garden|plage|beach|for[êe]t|\bforest|\blacs?\b|\blake\b|rivi[èe]re|\briver\b|\bîle|\bisland|randonnée|\bhik(e|ing)|\btrail\b|montagne|mountain|\bmont\b|cascade|waterfall|promenade|arbor|botani|nature|\bzoo\b|aquarium|\bonsen|camping|\bgolf\b|piscine|\bpool\b|stade|stadium|terrain|\bcages\b|skate/iu, /[🌳🌲🌴🌸🌷🌺🌻🌿🍁🍂🦌🏖🏝🏞🏔⛰🗻🏕🐒🦁🐼🐠♨🎡🎢⛲🏊⚽⚾🏀🎾⛳🥾🛹⛸🎿🌊🐇]/u],
    ['mode', /frip|thrift|vêtement|fringue|cloth|fashion|\bmode\b|streetwear|baskets\b|sneaker|chaussure|\bshoes?\b|chapeau|\bhats?\b|casquette|kimono|prêt-à-porter|\bjeans?\b|tailleur|tailor|denim|vintage/iu, /[👕👔👟👞👠👢🥾👗👖👘🧥🧢👒🎩🧦🧣🥼]/u],
    ['mall', /h[ôo]tel|hostel|auberge|ryokan|arena|\bschool|école|coll[èe]ge|lycée|universi|campus|h[ôo]pital|\bgare\b|\bstation\b|a[ée]roport|airport|mairie|city hall|immeuble|\bbuilding|banque|\bbank\b/iu, /[🏙🎓]/u],
    ['boutique', /boutique|\bshop|\bstore|magasin|épicerie|grocery|supermar|bazar|occasion|march[ée]|\bmarket|souvenir|bijou|jewel|montres?\b|\bwatch|couteau|knife|knives|épices?\b|spice|ustensile|cadeau|\bgifts?\b|antiqu|brocante|pharmac|coiff|barber|konbini|\bfleuriste|florist/iu, /[🛍🏪🛒💍🕶⌚🔪🎁💄👜👛🎒💈💐🧴💎🕰🪑🍳🧂]/u]
  ];
  // La petite ligne du lieu d'abord, puis son emoji, puis son nom (une liste brute n'a souvent que lui). Sinon, la rue.
  function genre({ desc, emoji = '', name }) {
    const mot = s => s && GENRE.find(([, r]) => r.test(s)), g = mot(desc) || GENRE.find(([, , r]) => r.test(emoji)) || mot(name);
    return g ? g[0] : 'rue';
  }
  const JOUR = [['000000', '5c5c5c', 'b3b3b3', 'ffffff'], ['0a0612', '6a5650', 'cbb09a', 'fff6e6'], ['040a16', '4c5a6c', 'a2b4c6', 'f2faff']].map(l => courbe(l.map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)))));
  const COUPES = [0, [0, 1], [0, .53, 1], [0, .4076, .7014, 1]];
  let scene = null, rideau = 0;
  function libere() { if (!scene) return; scene.plans.forEach(p => [p.net, p.flou, p.txt, p.mort, p.vif].forEach(c => { if (c) c.width = c.height = 0; })); scene = null; }
  function dit(g, t, x, y, px, face = DOT, bord = 4) { g.font = `400 ${px}px ${face}`; g.lineJoin = 'miter'; g.miterLimit = 3; g.lineWidth = bord; g.strokeStyle = ENCRE; g.strokeText(t, x, y); g.fillStyle = ROUGE; g.fillText(t, x + .8, y); g.fillStyle = CYAN; g.fillText(t, x - .8, y); g.fillStyle = BLANC; g.fillText(t, x, y); }
  const PAUSE = Array(8).fill('##..##'), LIRE = ['##......', '####....', '######..', '########', '########', '######..', '####....', '##......'];
  function monte(w, h, o, wrap) {
    const N = o.trio.length, tete = Math.max(300, h * .27) / h, COUPE = COUPES[N] || [0, ...Array.from({ length: N }, (_, i) => tete + (1 - tete) * i / (N - 1))], pris = {}, now = new Date(), deux = x => String(x).padStart(2, '0'), jour = `${now.getDate()}.${deux(now.getMonth() + 1)}.${now.getFullYear()}`, heure = `${deux(now.getHours())}:${deux(now.getMinutes())}`, z = Math.min(3, devicePixelRatio || 1);
    const plans = o.trio.map((p, i) => {
      const k = genre(p), n = pris[k] = (pris[k] || 0) + 1, V = LIEUX[k], v = V[(n - 1) % V.length], y = Math.round(h * COUPE[i]), H = Math.round(h * COUPE[i + 1]) - y; load(v[0]);
      const q = { p, v, y, H, miroir: n === 2 && /temple|parc|vue|musee|jazz|boutique|garage|mode/.test(v[0]), jour: (n - 1) % 3, i, net: mk(1, 1), flou: mk(1, 1), txt: mk(w * z, H * z), pret: false };
      const g = q.txt.getContext('2d'); g.scale(z, z); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      const haut = i ? 38 : (h < 740 ? 122 : 146) + o.plus, max = w - 24 - 84; let s = 24, l; do { g.font = `400 ${s}px ${DOT}`; l = wrap(g, p.name, max); } while ((l.length > 2 || l.some(t => g.measureText(t).width > max)) && --s > 12);
      l.forEach((t, j) => dit(g, t, 24, haut + j * s * 1.1, s)); if (p.desc) { let u = 20; do g.font = `400 ${u}px ${DOT}`; while (g.measureText(p.desc).width > max && --u > 11); dit(g, p.desc, 24, haut + (l.length - 1) * s * 1.1 + u * 1.25, u); }
      g.textAlign = 'right'; q.stamp = mk(170 * z, 64 * z); const d = q.stamp.getContext('2d'); d.scale(z, z); d.textAlign = 'right'; d.textBaseline = 'alphabetic'; dit(d, jour, 164, 24, 24); dit(d, heure, 164, 51, 24);
      return q;
    });
    const t = mk(4, Math.max(2, Math.round(ligne() * z))), g = t.getContext('2d'); g.fillStyle = 'rgba(8,8,16,.13)'; g.fillRect(0, 0, 4, Math.max(1, Math.round(z / 2)));
    return scene = { w, h, o, z, plans, trame: t };
  }
  // Chaque plan est développé une seule fois : en pause (mort) puis au net (vif), incrustation comprise. Une étape par image, pour ne rien figer.
  function developpe(w) {
    const { plans, trame, z } = scene, libre = q => pic[q.v[0]] && !q.vif, q = plans.find(q => libre(q) && !q.mort) || plans.find(libre); if (!q) return;
    const src = pic[q.v[0]], [, fx, fy, f] = q.v, u = Math.min(src.width, src.height * w / q.H) / f, v = u * q.H / w, R = [(src.width - u) * fx, (src.height - v) * fy, u, v], n = Math.ceil(q.H / ligne()), o = { ton: JOUR[q.jour], seed: 21 + q.i, miroir: q.miroir, sat: 1.15, bruit: .7 }, bas = q.H - (q.i === plans.length - 1 ? 34 : 26);
    const c = mk(w * z, q.H * z), g = c.getContext('2d', { alpha: false }), fond = i => { g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); };
    const lignes = () => { g.fillStyle = g.createPattern(trame, 'repeat'); g.fillRect(0, 0, c.width, c.height); g.setTransform(z, 0, 0, z, 0, 0); g.drawImage(q.txt, 0, 0, w, q.H); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; };
    if (!q.mort) { filme(q.flou, src, R, w, n, { ...o, sat: .35, mou: 1, doux: 0 }); fond(q.flou); g.fillStyle = 'rgba(236,240,250,.14)'; g.fillRect(0, 0, c.width, c.height); lignes(); blocs(g, PAUSE, 26, bas - 17, 2.6, 2.1, 2); dit(g, 'PAUSE', 50, bas, 24); q.flou.width = 0; q.mort = c; return; }
    filme(q.net, src, R, w, n, o); fond(q.net); lignes(); g.drawImage(q.stamp, w - 24 - 164, bas - 53, 170, 64); blocs(g, LIRE, 26, bas - 17, 2.2, 2.1, 2);
    g.fillStyle = ENCRE; g.fillRect(48, bas - 24, 96, 32); g.fillStyle = ROUGE; g.fillRect(50, bas - 22, 92, 28); g.font = `400 21.34px ${DOT}`; g.fillStyle = BLANC; g.fillText(`INDEX ${q.i + 1}`, 57, bas - .5); q.vif = c;
  }
  function fin(g, w, h, t, o, { clamp, out, wrap }) {
    if (!scene || scene.w !== w || scene.h !== h || scene.o !== o) { libere(); monte(w, h, o, wrap); }
    const HIT = Fete.coups(o.trio.length);
    clearTimeout(rideau); rideau = setTimeout(libere, 1200); developpe(w);
    const { plans } = scene, im = Math.floor(t * 14) % 3; g.globalAlpha = 1; g.imageSmoothingEnabled = false;
    plans.forEach(q => {
      const s = t - HIT[q.i], on = s >= 0, c = on && q.vif || q.mort, e = on ? 1 - clamp(s / .3) : 0;
      if (!c) { g.fillStyle = '#1420c8'; g.fillRect(0, q.y, w, q.H); g.drawImage(q.txt, 0, q.y, w, q.H); return; }
      g.drawImage(c, 0, q.y, w, q.H);
      if (!on) { g.drawImage(neige(11, (im + q.i) % 3), 0, q.y + q.H * .56 - 18, w, 36); return; }
      if (q.mort && q.vif && !e) { q.mort.width = 0; q.mort = null; }
      if (e > 0) { // la bande reprend sa vitesse : les lignes se redressent, une barre de neige balaie le plan
        g.save(); g.beginPath(); g.rect(0, q.y, w, q.H); g.clip(); const n = q.net, N = 26;
        if (q.vif) for (let k = 0; k < N; k++) { const dx = Math.sin(k * .9 + im * 2 + s * 40) * 46 * e * e + (k % 3 - 1) * 14 * e * e; g.drawImage(n, 0, k * n.height / N, n.width, n.height / N, dx - 30 * e, q.y + k * q.H / N, w + 60 * e, q.H / N + .6); }
        g.drawImage(neige(26, im), 0, q.y + q.H - (q.H + 90) * out(s / .3), w, 90); g.fillStyle = `rgba(255,255,255,${(.5 * e * e).toFixed(3)})`; g.fillRect(0, q.y, w, q.H); g.drawImage(q.txt, 0, q.y, w, q.H); g.restore();
      }
    });
    plans.slice(1).forEach(({ i, y }) => g.drawImage(neige(13, (im + i) % 3), 0, y - 11, w, 22));
    // L'emoji, en petit puis d'un coup en grand quand le lieu est trouvé.
    plans.forEach(q => { const s = t - HIT[q.i], on = s >= 0, E = emoji(q.p.emoji), L = (on ? s < .1 ? 2.6 : 2 : 1.6) * E.width; g.drawImage(E, w - 54 + (on ? 0 : 6) - L / 2, q.y + (q.i ? 48 : (h < 740 ? 134 : 158) + o.plus) - L / 2, L, L); });
    const n = HIT.filter(x => t >= x).length, s = n ? t - HIT[n - 1] : 1, y = (h < 740 ? 82 : 95) + o.plus;
    g.imageSmoothingEnabled = true; g.save(); g.translate(24, y); g.scale(1.22, s < .08 ? 1.14 : 1); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; dit(g, `${o.score - o.trio.length + n}/${o.total}`, -2.5, 0, 44, 'KHi8, sans-serif', 4.6); g.restore();
  }

  /* ---------- La grande fête : le mur d'images de la cassette, un plan par lieu ---------- */
  let mur = null;
  function grande(g, w, h, t, o, { out, semis, tombe, pose, rangs, titre }) {
    const N = o.trio.length, z = Math.min(3, devicePixelRatio || 1), haut = h < 740 ? 156 : 168, bas = h < 740 ? 48 : 62;
    if (!mur || mur.o !== o || mur.w !== w || mur.h !== h) {
      const S = semis(N, 0, 0, w - 24, h - haut - bas, 400), c = S.c, l = Math.ceil(N / c), H = (h - haut - bas) / l, now = new Date(), deux = x => String(x).padStart(2, '0'), pris = {};
      const cases = o.trio.map((p, i) => { const r = i / c | 0, m = Math.min(c, N - r * c), W = (w - 24) / m, k = genre({ desc: p.desc, emoji: p.emoji, name: p.name || '' }), n = pris[k] = (pris[k] || 0) + 1, V = LIEUX[k], v = V[(n - 1) % V.length], G = Math.min(2.5, W * .03); load(v[0]); return { x: 12 + W * (i % c) + G, y: haut + H * r + G, W: W - 2 * G, H: H - 2 * G, v, jour: (n - 1) % 3 }; });
      const trame = mk(4, Math.max(2, Math.round(ligne() * z))), q = trame.getContext('2d'); q.fillStyle = 'rgba(8,8,16,.13)'; q.fillRect(0, 0, 4, Math.max(1, Math.round(z / 2)));
      mur = { o, w, h, S, rang: l => [haut + H * l, H], cases, trame, vus: new Map(), date: `${now.getDate()}.${deux(now.getMonth() + 1)}.${now.getFullYear()}`, heure: `${deux(now.getHours())}:${deux(now.getMinutes())}` };
    }
    const M = mur, hit = tombe(N, M.S.c), end = hit[N - 1], f = t - end - .25; clearTimeout(M.bye); M.bye = setTimeout(() => { if (mur === M) mur = null; }, 1500);
    // Un même plan, à la même taille, n'est développé qu'une fois.
    const plan = q => { const src = pic[q.v[0]]; if (!src) return null; const key = [...q.v, q.jour, Math.round(q.W)].join(); if (!M.vus.has(key)) { const [, fx, fy, F] = q.v, u = Math.min(src.width, src.height * q.W / q.H) / F, v = u * q.H / q.W, c = mk(1, 1); filme(c, src, [(src.width - u) * fx, (src.height - v) * fy, u, v], Math.max(8, Math.round(q.W)), Math.max(6, Math.ceil(q.H / ligne())), { ton: JOUR[q.jour], seed: 21 + M.vus.size, sat: 1.15, bruit: .6 }); M.vus.set(key, c); } return M.vus.get(key); };
    { const q = M.cases.find(q => pic[q.v[0]] && !q.vu); if (q) { q.vu = true; plan(q); } }
    const im = Math.floor(t * 14) % 3; g.globalAlpha = 1; g.fillStyle = '#1420c8'; g.fillRect(0, 0, w, h);
    const montre = (c, i, s) => { const q = M.cases[i], p = plan(q), m = Math.min(q.W, q.H), E = emoji(o.trio[i].emoji); c.save(); c.beginPath(); c.rect(q.x, q.y, q.W, q.H); c.clip(); c.fillStyle = '#0a0f60'; c.fillRect(q.x, q.y, q.W, q.H); c.imageSmoothingEnabled = true; if (p) c.drawImage(p, q.x, q.y, q.W, q.H); c.imageSmoothingEnabled = false;
      if (s < .3) { const e = 1 - s / .3; if (p) for (let k = 0; k < 12; k++) c.drawImage(p, 0, k * p.height / 12, p.width, p.height / 12, q.x + (Math.sin(k * 1.7 + im * 2 + s * 40) * .3 * e * e - .05 * e) * q.W, q.y + k * q.H / 12, q.W * (1 + .1 * e), q.H / 12 + .6); c.drawImage(neige(26, im), q.x, q.y + q.H - (q.H * 1.4) * out(s / .3), q.W, q.H * .4); c.fillStyle = `rgba(255,255,255,${(.7 * e * e).toFixed(3)})`; c.fillRect(q.x, q.y, q.W, q.H); }
      const L = Math.min(m * .62, 60) * (s < .1 ? 1.35 : 1), r = E.height / E.width; c.imageSmoothingEnabled = L < E.width; c.drawImage(E, q.x + q.W / 2 - L / 2, q.y + q.H / 2 - L * r / 2, L, L * r); c.imageSmoothingEnabled = true; c.restore(); };
    // Les plans encore vides : un écran bleu, sans signal.
    { const vide = [new Path2D(), new Path2D()]; for (let i = N; i-- && t < hit[i];) { const q = M.cases[i]; vide[(i + im) % 7 ? 0 : 1].rect(q.x, q.y, q.W, q.H); } vide.forEach((p, j) => { g.fillStyle = j ? '#1018ac' : '#0c14a0'; g.fill(p); }); }
    const attend = !M.cases.every(q => pic[q.v[0]]), place = (c, i) => montre(c, i, 1), B = rangs(g, o, w, h, M.S, hit, t, place, { bord: M.rang, attend }), C = B ? null : pose(o, w, h, hit, t, .34, place, attend && 'attend'); if (C) g.drawImage(C.c, 0, 0, w, h);
    // Une longue liste : une rangée d'écrans s'allume ensemble, décalée puis calée, sous un éclair de neige.
    if (B) B.montre(g, .3, (l, s) => { const [y, H] = M.rang(l), e = 1 - clamp(s / .3); B.rangee(g, l); for (let k = 0; k < 3; k++) { g.save(); g.beginPath(); g.rect(12, y + k * H / 3, w - 24, H / 3); g.clip(); g.translate(Math.sin(k * 2.3 + im * 2 + s * 40) * 26 * e * e, 0); B.rangee(g, l); g.restore(); } g.globalAlpha = .7 * e * e; g.fillStyle = '#fff'; g.fillRect(12, y, w - 24, H); g.globalAlpha = 1; if (s < .3) g.drawImage(neige(26, im), 12, y + H * (1 - 1.3 * out(s / .3)), w - 24, H * .5); });
    for (let i = B ? N : C ? C.n : 0; i < N; i++) { const s = t - hit[i]; if (s < 0) break; montre(g, i, s); }
    g.fillStyle = g.createPattern(M.trame, 'repeat'); g.save(); g.scale(1 / z, 1 / z); g.fillRect(0, 0, w * z, h * z); g.restore();
    // L'avance rapide : deux barres de neige balaient le mur, l'image saute.
    if (f > 0 && f < .75) { const e = 1 - f / .75; g.imageSmoothingEnabled = false; for (let k = 0; k < 30; k++) { const y = haut + k * (h - haut - bas) / 30, H = (h - haut - bas) / 30; if ((k * 7 + im * 5) % 4 === 0) { const c = B || C, x = Math.sin(k * 2.1 + t * 50) * 34 * e; if (c) g.drawImage(c.c, 0, y * c.z, w * c.z, H * c.z, x, y, w, H); } } [0, .3].forEach((d, j) => { const u = clamp((f - d) / .45); if (u > 0 && u < 1) g.drawImage(neige(26, (im + j) % 3), 0, h - bas - u * (h - haut - bas + 90), w, j ? 60 : 96); }); g.imageSmoothingEnabled = true; }
    // L'incrustation : compteur, titre, date.
    const n = hit.filter(x => t >= x).length, s = n ? t - hit[n - 1] : 1; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.save(); g.translate(24, 92); g.scale(1.22, s < .08 ? 1.14 : 1); dit(g, `${o.total - N + n}/${o.total}`, -2.5, 0, 40, 'KHi8, sans-serif', 4.6); g.restore();
    if (f < 0) blocs(g, LIRE, w - 48, 74, 2.8, 2.5, 2); else if (Math.floor(f * 3) % 2 === 0 || f > 2.4) { g.fillStyle = ENCRE; g.fillRect(w - 50, 72, 24, 24); g.fillStyle = BLANC; g.fillRect(w - 48, 74, 20, 20); }
    let k = 27; do g.font = `400 ${k}px ${DOT}`; while (g.measureText(o.titre).width > w - 48 && --k > 11); if (f < 0 || f > .9 || Math.floor(f * 9) % 2) dit(g, o.titre, 24, 126, k); k = 19; do g.font = `400 ${k}px ${DOT}`; while (g.measureText(o.sous).width > w - 48 && --k > 10); dit(g, o.sous, 24, 150, k);
    const y = h - bas + (h < 740 ? 30 : 34); dit(g, M.date, 24, y, 22); g.textAlign = 'right'; dit(g, M.heure, w - 24, y, 22); g.textAlign = 'left'; g.globalAlpha = 1;
  }
  /* ---------- Passages ---------- */
  const VITE = ['##......##......', '####....####....', '######..######..', '################', '################', '######..######..', '####....####....', '##......##......'];
  function barre(P, W, n, i, h) { const c = copie(neige(n, i)); c.style.width = '100%'; c.style.height = '100%'; c.style.display = 'block'; return P.edge(W, h, c); }
  function passage({ to, from, W, H, back, big, change }, P) {
    if (!big) { // petit saut de piste : l'image décroche d'un cran vers le haut
      const d = { duration: 260, easing: 'cubic-bezier(.5, 0, .3, 1)', fill: 'both' }, s = back ? -1 : 1, e = barre(P, W, 12, 1, 44), y = v => `translateY(${v}px)`;
      return { parts: [e], list: [[to, { transform: [y(s * H), y(-s * 14), 'none'], offset: [0, .82, 1] }, d], from && [from, { transform: ['none', y(-s * H)] }, d], [e, { transform: [y((back ? 0 : H) - 22), y((back ? H : 0) - 22)] }, d]] };
    }
    // Avance rapide : l'image se tord, deux barres de neige traversent l'écran, la nouvelle image se redresse derrière elles.
    const ms = 480, d = { duration: ms, easing: 'linear', fill: 'both' }, A = barre(P, W, 26, 0, 104), B = barre(P, W, 26, 2, 76), a = back ? -60 : H + 60, b = back ? H + 60 : -60, y = (v, h) => `translateY(${v - h / 2}px)`, far = back ? -2 * H : 3 * H, poly = v => `polygon(-60px ${v}px, ${W + 60}px ${v}px, ${W + 60}px ${far}px, -60px ${far}px)`, g = mk(130, 60), c = g.getContext('2d'), s = back ? -1 : 1;
    c.scale(2, 2); blocs(c, back ? VITE.map(r => [...r].reverse().join('')) : VITE, 3, 4, 3.4, 2.6, 2, BLANC, 0); const icone = P.edge(65, 30, g); g.style.width = '65px'; icone.style.left = '24px'; icone.style.top = '64px'; g.style.display = 'block';
    return { parts: [A, B, icone], list: [
      [to, { clipPath: [poly(a), poly(b), poly(b)], offset: [0, .7, 1] }, d], !change && [to, { transform: ['scaleX(1.16) skewX(-4deg)', 'scaleX(1.13) skewX(3deg)', 'scaleX(1.1) skewX(-2deg)', 'scaleX(1.05) skewX(1deg)', 'none'] }, { ...d, easing: 'steps(12)' }],
      !change && from && [from, { transform: ['none', 'scaleX(1.13) skewX(3deg)', 'scaleX(1.16) skewX(-4deg)', 'scaleX(1.18) skewX(5deg)'], offset: [0, .2, .5, 1] }, { ...d, easing: 'steps(12)' }],
      [A, { transform: [y(a, 104), y(b, 104), y(b - s * 90, 104)], offset: [0, .7, 1] }, d], [B, { transform: [y(a + s * H * .42, 76), y(b, 76)] }, d], [icone, { opacity: [1, 1, 0], offset: [0, .85, 1] }, { ...d, easing: 'steps(1, end)' }]] };
  }
  // Du choix à la flèche : la mire de mise au point se resserre sur le nombre.
  function flair(back, { svg, edge, W, H }) {
    const w = W * .86, h = H * .3, x = (W - w) / 2, y = H * .27, L = 34, p = `M${x} ${y + L}V${y}H${x + L}M${x + w - L} ${y}H${x + w}V${y + L}M${x + w} ${y + h - L}V${y + h}H${x + w - L}M${x + L} ${y + h}H${x}V${y + h - L}`;
    const e = edge(W, H, svg(W, H, `<path d="${p}" fill="none" stroke="${ENCRE}" stroke-width="8"/><path d="${p}" fill="none" stroke="${BLANC}" stroke-width="4"/>`)); e.style.transformOrigin = `50% ${y + h / 2}px`;
    return [e, { transform: back ? ['scale(1)', 'scale(1.5)'] : ['scale(1.55)', 'scale(.98)', 'scale(1)', 'scale(1)'], opacity: back ? [1, 0] : [0, 1, 1, 0] }];
  }

  /* ---------- Les sons : touches mécaniques, moteur, tête de lecture ---------- */
  function kit({ hz, osc, low, noise, env }) {
    const touche = (c, o, t, p) => { noise(c, o, t, 'bandpass', 2300, 1.4, p, .012); osc(c, o, t, 'triangle', 330, 150, p * .8, .001, .03); noise(c, o, t + .055, 'bandpass', 3400, 1.8, p * .55, .009); };
    const clac = (c, o, t, p) => { osc(c, o, t, 'triangle', 170, 70, p, .001, .07); noise(c, o, t, 'lowpass', 1500, .8, p * .9, .03); noise(c, o, t + .03, 'bandpass', 2800, 2, p * .35, .014); };
    const bip = (c, o, t, p, d = .085) => { osc(c, o, t, 'sine', 1975, 1975, p, .003, d); osc(c, o, t, 'square', 1975, 1975, p * .1, .003, d); };
    const moteur = (c, o, t, f0, f1, p, d) => { const w = low(c, o, t, 1500, 1300, d, 1.2); osc(c, w, t, 'sawtooth', f0, f1, p, .03, d); osc(c, w, t, 'square', f0 * 3.02, f1 * 3.02, p * .4, .03, d); noise(c, o, t, 'bandpass', [f0 * 9, f1 * 9], 5, p * .7, d, .03); };
    const tete = (c, o, t, p, d = .2, monte = true) => { noise(c, o, t, 'bandpass', monte ? [700, 5200] : [4800, 600], 1.1, p, d, .01); osc(c, low(c, o, t, 4200, 3600, d), t, 'sawtooth', monte ? 420 : 1700, monte ? 1900 : 380, p * .22, .01, d); };
    // Une note lue sur une bande fatiguée : elle pleure lentement et tremble un peu.
    const pleure = (c, o, t, n, p, d, type = 'triangle') => { const x = c.createOscillator(), T = d + .05, N = Math.max(4, Math.ceil(T / .02)), f = new Float32Array(N), a = hz(n); for (let i = 0; i < N; i++) { const s = i * T / (N - 1); f[i] = a * (1 + .0075 * Math.sin((t + s) * 5.3) + .0022 * Math.sin((t + s) * 41)); } x.type = type; x.frequency.setValueCurveAtTime(f, t, T); x.connect(env(c, o, t, p, .006, d)); x.start(t); x.stop(t + T); };
    const piano = (c, o, t, n, p, d) => { pleure(c, o, t, n, p, d); pleure(c, o, t, n + 12, p * .32, d * .5, 'sine'); pleure(c, o, t, n + 24, p * .1, d * .22, 'sine'); noise(c, o, t, 'bandpass', 2600, 1.5, p * .12, .012); };
    return {
      tap: (c, o, t) => touche(c, o, t, .3),
      pick: (c, o, t) => { touche(c, o, t, .3); bip(c, o, t + .06, .1); moteur(c, o, t + .16, 104, 168, .06, .4); clac(c, o, t + .56, .12); },
      back: (c, o, t) => { touche(c, o, t, .26); moteur(c, o, t + .05, 168, 100, .05, .26); clac(c, o, t + .31, .2); },
      arrive: (c, o, t) => { bip(c, o, t, .12); bip(c, o, t + .16, .12); clac(c, o, t + .34, .24); [8, 12, 15, 20].forEach((n, i) => piano(c, o, t + .4 + i * .11, n, .12, i === 3 ? 1 : .4)); },
      done: (c, o, t) => { touche(c, o, t, .34); bip(c, o, t + .07, .11, .07); bip(c, o, t + .19, .11, .07); clac(c, o, t + .3, .34); tete(c, o, t + .32, .07, .16, false); },
      stamp: (c, o, t, i) => { tete(c, o, t - .005, .17, .15); clac(c, o, t + .12, .4); piano(c, o, t + .13, [3, 8, 12][i], .16, .45); },
      // Film de famille : une petite valse originale, à trois temps, avec le souffle de la bande.
      // Avance rapide, puis le générique : la valse repart, plus haute, et la bande s'arrête.
      grande: (c, o, t) => {
        tete(c, o, t, .12, .5); moteur(c, o, t, 110, 260, .05, .5); clac(c, o, t + .56, .3); const B = .2, D = t + .62, f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 4600; f.Q.value = .5; f.connect(o); noise(c, o, D, 'bandpass', 5200, .5, .015, 2.8, .15);
        [[0, 1.5, 15], [1.5, .5, 17], [2, 1, 20], [3, 2, 24], [5, 1, 22], [6, 1.5, 20], [7.5, .5, 19], [8, 1, 17], [9, 2, 19], [11, 1, 22], [12, 3.6, 20]].forEach(([a, d, n]) => piano(c, f, D + a * B, n, .16, d * B * 1.25)); [[0, -16], [3, -8], [6, -11], [9, -9], [12, -16]].forEach(([a, n]) => pleure(c, f, D + a * B, n, .2, B * (a === 12 ? 3 : 1.8)));
        [[1, [-1, 3]], [2, [-1, 3]], [4, [0, 3]], [5, [0, 3]], [7, [1, 5]], [8, [1, 5]], [10, [-2, 1]], [11, [-2, 1]], [12, [-4, 3, 8]]].forEach(([a, l]) => l.forEach(n => pleure(c, f, D + a * B, n, .055, a === 12 ? B * 3.4 : B * .8))); bip(c, o, D + 15.4 * B, .06); touche(c, o, D + 16 * B, .2);
      },
      party: (c, o, t) => {
        const B = .232, f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 4300; f.Q.value = .5; f.connect(o);
        noise(c, o, t, 'bandpass', 5200, .5, .016, 2.9, .15); clac(c, o, t, .16);
        [[0, 1, 3], [1, 1, 8], [2, 1, 12], [3, 1.5, 15], [4.5, .5, 13], [5, 1, 12], [6, 1, 10], [7, 1, 13], [8, 1, 7], [9, 3.4, 8]].forEach(([a, d, n]) => piano(c, f, t + a * B, n, .17, d * B * 1.25));
        [[0, -16], [3, -11], [6, -9], [9, -16]].forEach(([a, n]) => { pleure(c, f, t + a * B, n, .2, B * 1.8); });
        [[1, [-4, 0]], [2, [-4, 0]], [4, [-2, 1]], [5, [-2, 1]], [7, [-2, 3]], [8, [-5, 1]], [9, [-4, 0, 3]]].forEach(([a, l]) => l.forEach(n => pleure(c, f, t + a * B, n, .055, a === 9 ? B * 3.2 : B * .8)));
        piano(c, f, t + 10.5 * B, 20, .07, .7);
      }
    };
  }
  return { make, quest, turn, band, fin, grande, passage, flair, kit };
})();
Styles.add('hi8', {
  fonts: ['KHi8', 'KHi8Text'], long: 5.4,
  make: Hi8.make, quest: Hi8.quest, turn: Hi8.turn, band: Hi8.band, fin: Hi8.fin, grande: Hi8.grande, passage: Hi8.passage, flair: Hi8.flair, kit: Hi8.kit,
  fly: [600, 'cubic-bezier(.45, .1, .2, 1)'],
});
