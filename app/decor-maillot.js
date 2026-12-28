/* © 2026 Léo Fournier. All rights reserved. */
/* Maillot : le dos d'un maillot floqué. Coutures et col dessinés, nombre et nom floqués sur un canevas, écussons brodés point par point. Tous les dessins sont originaux. */
const Maillot = (() => {
  const NAVY = '#07263f', GOLD = '#ffd21f', NS = 'http://www.w3.org/2000/svg', TAU = Math.PI * 2;
  const dice = q => () => (q = q * 16807 % 2147483647) / 2147483647;
  const clamp = x => Math.max(0, Math.min(1, x)), soft = x => 1 - (1 - clamp(x)) ** 3;
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const DPR = () => Math.min(2, devicePixelRatio || 1);
  // Points réguliers le long d'un tracé, avec la direction : [x, y, angle].
  const traces = new Map(); // mesurer un tracé est lent : une fois suffit
  function walk(d, step, close) {
    const cle = [d, step, close].join('|'); if (traces.has(cle)) return traces.get(cle);
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d);
    const L = p.getTotalLength(), n = Math.round(L / step), out = [];
    for (let i = 0; i < n + (close ? 0 : 1); i++) { const l = i / n * L, a = p.getPointAtLength(Math.max(0, l - .3)), b = p.getPointAtLength(Math.min(L, l + .3)); out.push([(a.x + b.x) / 2, (a.y + b.y) / 2, Math.atan2(b.y - a.y, b.x - a.x)]); }
    traces.set(cle, out); return out;
  }
  const image = src => { const i = new Image(); i.src = src; return i; }, ready = i => i && i.complete && i.naturalWidth;
  let cloth = null, knit = null;
  const load = () => { if (cloth) return; cloth = image('app/tissu.webp'); knit = image('app/maille.webp'); cloth.addEventListener('load', () => { last = ''; }); };

  /* ---------- Broderie ---------- */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const tint = (c, k) => `rgb(${c.map(v => Math.round(Math.max(0, Math.min(255, k > 0 ? v + (255 - v) * k : v * (1 + k))))).join()})`;
  // Un point de broderie : le fil, son côté à l'ombre, son reflet.
  // Tout petit, les fils d'une même teinte se tracent d'un seul trait : quelques dizaines de traits au lieu de milliers.
  let gerbe = null;
  const lier = (g, z, f) => { if (z >= 1) return f(); gerbe = [new Map(), new Map(), new Map()]; try { f(); } finally { const G = gerbe; gerbe = null; G.forEach(m => m.forEach(([l, p], t) => { g.lineWidth = l; g.strokeStyle = t; g.stroke(p); })); } };
  function thread(g, x1, y1, x2, y2, w, c, k) {
    const nx = y2 - y1, ny = x1 - x2, l = Math.hypot(nx, ny) || 1, ox = nx / l * w * .28 * (ny > 0 ? -1 : 1), oy = ny / l * w * .28 * (ny > 0 ? -1 : 1), mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    if (gerbe) { const q = Math.round(k * 10) / 10; [[0, w, q - .26, x1, y1, x2, y2], [1, w * .62, q, x1 + ox, y1 + oy, x2 + ox, y2 + oy], [2, w * .3, q + .3, x1 + (mx - x1) * .55 + ox, y1 + (my - y1) * .55 + oy, x2 + (mx - x2) * .55 + ox, y2 + (my - y2) * .55 + oy]].forEach(([n, l, q, a, b, d, e]) => { const t = tint(c, q), m = gerbe[n], v = m.get(t) || m.set(t, [l, new Path2D()]).get(t); v[1].moveTo(a, b); v[1].lineTo(d, e); }); return; }
    g.lineWidth = w; g.strokeStyle = tint(c, k - .26); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    g.lineWidth = w * .62; g.strokeStyle = tint(c, k); g.beginPath(); g.moveTo(x1 + ox, y1 + oy); g.lineTo(x2 + ox, y2 + oy); g.stroke();
    g.lineWidth = w * .3; g.strokeStyle = tint(c, k + .3); g.beginPath(); g.moveTo(x1 + (mx - x1) * .55 + ox, y1 + (my - y1) * .55 + oy); g.lineTo(x2 + (mx - x2) * .55 + ox, y2 + (my - y2) * .55 + oy); g.stroke();
  }
  // Remplissage en rangs serrés ; pick(x, y) donne la couleur du fil, ou rien.
  function rows(g, R, a, pitch, len, pick, seed = 7) {
    const r = dice(seed), c = Math.cos(a), s = Math.sin(a), n = Math.ceil(R / pitch), h = len / 2;
    g.lineCap = 'butt';
    for (let j = -n; j <= n; j++) for (let i = -Math.ceil(R / len) - 1, o = (j * .37 % 1) * len; i <= R / len + 1; i++) {
      const u = i * len + o, v = j * pitch, x = u * c - v * s, y = u * s + v * c, t = pick(x, y, c, s);
      if (t) thread(g, x - h * c, y - h * s, x + h * c, y + h * s, pitch * 1.06, t, (r() - .5) * .16);
    }
  }
  // Bourdon : le cordon de fils serrés qui borde un écusson.
  function cord(g, d, half, pitch, c, skew = .35) {
    const r = dice(17); g.lineCap = 'round';
    walk(d, pitch, true).forEach(([x, y, a]) => { const q = a + Math.PI / 2 + skew, X = Math.cos(q) * half, Y = Math.sin(q) * half, up = -Math.sin(a + Math.PI / 2) * .1; thread(g, x - X, y - Y, x + X, y + Y, pitch * 1.1, c, (r() - .5) * .12 + up); });
  }
  // L'emoji du téléphone, rebrodé : chaque fil prend la couleur qu'il recouvre.
  const seen = {};
  function pixels(e) {
    if (seen[e]) return seen[e];
    const n = 120, c = sheet(n, n), g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#000'; Emojis.trace(g, e, n / 2, n / 2, 100);
    return seen[e] = g.getImageData(0, 0, n, n).data;
  }
  function sewEmoji(g, e, size) {
    const d = pixels(e), at = (x, y) => { const i = Math.round((x / size + .5) * 119), j = Math.round((y / size + .5) * 119); return i < 0 || j < 0 || i > 119 || j > 119 ? null : (j * 120 + i) * 4; };
    const look = (x, y) => { const q = at(x, y); return q !== null && d[q + 3] > 110 ? [d[q], d[q + 1], d[q + 2]] : null; };
    g.save(); g.shadowColor = 'rgba(7,38,63,.5)'; g.shadowBlur = 0; g.shadowOffsetX = .5; g.shadowOffsetY = 1; // sous-couche : l'épaisseur de la broderie
    const k = size / 120, sous = new Path2D(); g.fillStyle = '#5b6570';
    for (let j = 0; j < 120; j += 3) for (let i = 0; i < 120; i += 3) if (d[(j * 120 + i) * 4 + 3] > 150) sous.rect((i - 60) * k, (j - 60) * k, 3.4 * k, 3.4 * k);
    g.fill(sous);
    g.restore();
    rows(g, size * .72, -.38, size / 58, size / 13, (x, y, c, s) => { const q = size / 40, a = look(x, y), l = look(x - q * c, y - q * s), r = look(x + q * c, y + q * s); return a && (l || r) ? a.map((v, i) => (v * 2 + (l || a)[i] + (r || a)[i]) / 4) : null; }, 31);
  }
  const FIELD = [ // trois écussons de la même famille : raies, écharpe, cercles
    (x) => Math.abs(((x + 200) % 16) - 8) < 4 ? '#cfe6f2' : '#ffffff',
    (x, y) => Math.abs(x * .72 + y * .62 - 2) < 9 ? '#ffb45a' : '#ffffff',
    (x, y) => ((y + 200) % 18) < 9 ? '#f7c9c2' : '#ffffff'
  ].map(f => { const m = {}; return (x, y) => { const c = f(x, y); return m[c] = m[c] || rgb(c); }; });
  const SEAL = 'M-31 -34Q0 -44 31 -34V6Q31 30 0 44 -31 30 -31 6Z';
  const INSET = 'M-23.500 -28Q0 -35.500 23.500 -28V5.500Q23.500 23.500 0 34.800 -23.500 23.500 -23.500 5.500Z';
  // Le champ brodé, découpé d'un coup à la fin : découper chaque fil figeait la fête plus d'une seconde par écusson.
  // Champ et bourdon ne dépendent pas de l'emoji : les derniers servent aux écussons suivants de la même taille.
  const champs = new Map();
  function champ(z, i, shape) {
    const k = i + '/' + z; let c = champs.get(k); if (c) return c;
    c = sheet(78 * z, 100 * z); const g = c.getContext('2d');
    g.scale(z, z); g.translate(39, 49); if (i < 0) lier(g, z, () => cord(g, SEAL, 3.7, 1.02, rgb('#12395a'))); else { const gros = z < 1 ? 2 : 1; lier(g, z, () => rows(g, 56, -.16, .92 * gros, 7.5 * gros, FIELD[i])); /* tout petit, un fil sur deux ne se voit pas */ g.globalCompositeOperation = 'destination-in'; g.fill(shape); }
    champs.set(k, c); if (champs.size > 4) champs.delete(champs.keys().next().value);
    return c;
  }
  // L'écusson : feutre, champ brodé, bourdon, emoji. z : pixels par unité (74 x 96 unités).
  function patch(e, z, i = 0, hem = true) {
    const c = sheet(78 * z, 100 * z), g = c.getContext('2d'), shape = new Path2D(SEAL);
    g.scale(z, z); g.translate(39, 49);
    g.save(); g.shadowColor = 'rgba(0,12,26,.55)'; g.shadowBlur = 5 * z; g.shadowOffsetY = 2.6 * z; g.shadowOffsetX = 1.4 * z; g.fillStyle = '#041a2d'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#041a2d'; g.stroke(shape); g.restore();
    g.fillStyle = '#93a2ae'; g.fill(shape);
    g.drawImage(champ(z, i % 3, shape), -39, -49, c.width / z, c.height / z);
    if (hem) lier(g, z, () => sewn(g, 1));
    if (e) { g.save(); g.translate(0, -3); sewEmoji(g, e, 41); g.restore(); }
    g.drawImage(champ(z, -1), -39, -49, c.width / z, c.height / z);
    // Le bourdon porte une ombre sur le champ, et l'ensemble prend la lumière en haut à gauche.
    g.globalCompositeOperation = 'source-atop'; const l = g.createLinearGradient(-30, -40, 26, 44); l.addColorStop(0, 'rgba(255,255,255,.2)'); l.addColorStop(.45, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(0,14,34,.26)'); g.fillStyle = l; g.fillRect(-40, -50, 80, 100);
    return c;
  }
  // La piqûre dorée, point après point.
  let track = null;
  function sewn(g, k) {
    track = track || walk(INSET, 2.1, true); const y = rgb('#f2b90c'); g.lineCap = 'round';
    track.slice(0, Math.round(track.length * k)).forEach(([x, Y, a], i) => { if (i % 2) return; const X = Math.cos(a + .12) * 1.45, Z = Math.sin(a + .12) * 1.45; g.lineWidth = 1.5; g.strokeStyle = 'rgba(7,38,63,.28)'; g.beginPath(); g.moveTo(x - X + .3, Y - Z + .7); g.lineTo(x + X + .3, Y + Z + .7); g.stroke(); thread(g, x - X, Y - Z, x + X, Y + Z, 1.15, y, .05); });
  }
  // Une étoile brodée, une pointe après l'autre, une facette claire et une facette sombre.
  const TIP = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 4.4 : 10; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const STARS = 'M' + TIP.map(p => p.map(v => v.toFixed(2)).join(' ')).join('L') + 'Z';
  function star(z, empty) {
    const c = sheet(26 * z, 26 * z), g = c.getContext('2d'), p = new Path2D(STARS); g.scale(z, z); g.translate(13, 13); g.lineJoin = g.lineCap = 'round';
    if (empty) { g.lineWidth = 1.1; g.strokeStyle = 'rgba(0,16,31,.6)'; g.setLineDash([1.5, 1.9]); g.translate(.3, .6); g.stroke(p); g.translate(-.3, -.6); g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(p); return c; }
    g.save(); g.shadowColor = 'rgba(0,12,26,.6)'; g.shadowBlur = 2.4 * z; g.shadowOffsetY = 1.3 * z; g.strokeStyle = '#06203a'; g.lineWidth = 4; g.stroke(p); g.restore();
    cord(g, STARS, 1.7, .8, rgb('#12395a'), .1);
    g.fillStyle = '#a87400'; g.fill(p);
    for (let i = 0; i < 10; i += 2) {
      const [tx, ty] = TIP[i], u = Math.hypot(tx, ty), ax = tx / u, ay = ty / u;
      [[TIP[(i + 9) % 10], 1], [TIP[i + 1], -1]].forEach(([[bx, by], s]) => {
        const lit = -(ay * s * .5) * .0 + (-(bx + tx) * .5 - (by + ty) * .8) * .02;
        g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(tx, ty); g.lineTo(bx, by); g.closePath(); g.clip(); g.lineCap = 'butt';
        for (let t = -2; t < 11; t += .78) thread(g, ax * (t + 1.6), ay * (t + 1.6), ax * t + (bx - ax * 3.6) * 1.35, ay * t + (by - ay * 3.6) * 1.35, .84, rgb('#ffcb1c'), lit + (s > 0 ? .1 : -.14)); g.restore();
      });
    }
    return c;
  }

  /* ---------- Flocage ---------- */
  // Micro-craquelures du vinyle : des fêlures courtes et ramifiées, un même carreau pour tout.
  let crack = null;
  function cracks() {
    if (crack) return crack;
    crack = sheet(420, 420); const g = crack.getContext('2d'), r = dice(71); g.lineCap = 'round';
    const run = (x, y, a, n, w) => { for (; n--;) { const X = x + Math.cos(a) * (3 + r() * 5), Y = y + Math.sin(a) * (3 + r() * 5); g.lineWidth = w * (.5 + r() * .7); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); x = X; y = Y; a += (r() - .5) * 1.1; if (r() < .16 && n > 2) run(x, y, a + (r() < .5 ? 1.1 : -1.1), n >> 1, w * .7); } };
    g.strokeStyle = 'rgba(40,62,84,.34)';
    for (let k = 0; k < 13; k++) { const x = r() * 420, y = r() * 420, a = (r() - .5) * .9; for (let q = 0; q < 5; q++) run(x + (r() - .5) * 70, y + (r() - .5) * 46, a + (r() - .5) * .5, 3 + r() * 6 | 0, .7); }
    return crack;
  }
  const FACE = (g, y1, y2) => { const f = g.createLinearGradient(0, y1, 0, y2); f.addColorStop(0, '#ffffff'); f.addColorStop(.55, '#fbfcfc'); f.addColorStop(1, '#e6ebee'); return f; };
  // Un chiffre floqué, en deux feuilles : dessous le vinyle marine et son épaisseur, dessus le blanc, son filet et ses craquelures.
  let glyphs = {}, cut = 0;
  function glyph(ch, f) {
    if (cut !== f) { cut = f; glyphs = {}; }
    if (glyphs[ch]) return glyphs[ch];
    const m = sheet(8, 8).getContext('2d'); m.font = `${f}px KMaillot`; const w = m.measureText(ch).width, pad = f * .12, W = w + pad * 2, H = f * 1.1, base = f * .92;
    const make = draw => { const c = sheet(W, H), g = c.getContext('2d'); g.font = `${f}px KMaillot`; g.lineJoin = 'round'; draw(g); return c; }, at = (g, x, y, how = 'fillText') => g[how](ch, pad + x * f, base + y * f);
    const under = make(g => {
      g.lineWidth = f * .075;
      g.save(); g.shadowColor = 'rgba(0,10,24,.5)'; g.shadowBlur = f * .035; g.shadowOffsetX = f * .012; g.shadowOffsetY = f * .02; g.strokeStyle = g.fillStyle = '#041b2f'; at(g, .03, .035, 'strokeText'); at(g, .03, .035); g.restore();
      for (let k = 5; k--;) { g.strokeStyle = g.fillStyle = k === 4 ? '#03162a' : '#0a2e4b'; at(g, .006 * k, .007 * k, 'strokeText'); }
      g.strokeStyle = '#4a7593'; at(g, -.0035, -.0045, 'strokeText'); g.strokeStyle = NAVY; at(g, .0015, .002, 'strokeText'); // le bord thermocollé accroche la lumière
    });
    const over = make(g => {
      g.fillStyle = '#aebbc6'; at(g, 0, 0); g.save(); g.fillStyle = FACE(g, base - f * .72, base); at(g, -.004, -.005); g.restore();
      g.globalCompositeOperation = 'source-atop'; g.drawImage(cracks(), -(ch.charCodeAt(0) * 83 % 170), -(ch.charCodeAt(0) * 131 % 60), 620, 620); g.globalCompositeOperation = 'source-over';
      g.font = `${f}px KMaillotTrait`; g.fillStyle = 'rgba(255,255,255,.9)'; at(g, .003, .0045); g.fillStyle = NAVY; at(g, 0, 0);
    });
    return glyphs[ch] = { under, over, w, pad, base };
  }
  // Hauteur des plis derrière le nombre, tous les 10 points : le flocage suit le tissu.
  const FOLD = [5, 7.4, 11.8, 16.7, 19.9, 20.7, 19.5, 16.5, 12.3, 7.5, 3, -.8, -3.7, -5.5, -6.4, -6.2, -5.2, -3.7, -2.1, -1, -.5, -.5, -1, -1.9, -3.1, -4.6, -5.9, -6.8, -7.2, -7.2, -6.7, -5.8, -4.1, -1.5, 2.8, 8.5, 12.1, 12.9, 11.4, 9.1];
  const fold = x => { const i = Math.max(0, Math.min(38, x * 3.9 | 0)), t = clamp(x * 3.9 - i); return FOLD[i] + (FOLD[i + 1] - FOLD[i]) * t; };
  let flat = null, drawn = 0, rough = false, rest = 0;
  function shade(c, y0, vh, W, H) { // le morceau de drapé qui passe sur le flocage, mis à l'échelle une fois
    const key = [y0, vh, W, H].join();
    if (c.ombre !== key) { c.ombre = key; c.pli = sheet(W, H); const g = c.pli.getContext('2d'); g.globalAlpha = .28; g.drawImage(cloth, 0, y0 / vh * 952, 440, H / (vh * W / innerWidth) * 952, 0, 0, W, H); }
    return c.pli;
  }
  function drape(c, y0, vh, amp, paint, count, top = 0, tall = c.height) { // peint à plat, puis reporte par bandes sur les plis
    const g = c.getContext('2d'), W = c.width, H = c.height, n = Math.round(W / 130);
    if (!flat || flat.width !== W || flat.height < H) flat = sheet(W, Math.max(H, flat && flat.width === W ? flat.height : 0));
    const f = flat.getContext('2d'); f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, W, flat.height); paint(f, W, H);
    if (ready(cloth)) { f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-atop'; f.drawImage(shade(c, y0, vh, W, H), 0, top, W, tall, 0, top, W, tall); }
    let fast = false; if (count) { const now = performance.now(); fast = rough = now - drawn < 90; drawn = now; } // pendant un compte rapide, décalages entiers
    const dy = x => fold(x / W * 10) * amp * W / 390; g.clearRect(0, 0, W, H);
    for (let x = 0; x < W; x += n) g.drawImage(flat, x, top, n, tall, x, top + (fast ? Math.round(dy(x)) : dy(x)), n, tall);
  }
  const $ = id => document.getElementById(id);
  let last = '', box = null;
  // Place du nombre, lue sur la page : le canevas prend le relais de #num, au même endroit.
  function measure(deco) {
    const n = $('num'), f = parseFloat(getComputedStyle(n).fontSize), w = innerWidth, h = n.parentNode.clientHeight || innerHeight, mid = n.offsetTop + n.offsetHeight / 2, z = DPR();
    box = { f, w, h, mid, z, y: Math.round(mid - f * .56), key: [w, h, f].join() };
    const c = deco.querySelector('.floque'); c.width = Math.round(w * z); c.height = Math.round(f * 1.12 * z); c.style.top = box.y + 'px'; c.style.height = c.height / z + 'px';
  }
  const size = t => t.length < 3 ? 1 : t.length === 3 ? .676 : .44; // comme width() dans app.js
  function number(deco, t) {
    const { f, z, mid, y, h } = box, F = Math.round(f * size(t) * z), m = sheet(4, 4).getContext('2d'); m.font = `${F}px KMaillot`;
    const b = m.measureText('0'), base = (mid - y) * z + (b.fontBoundingBoxAscent - b.fontBoundingBoxDescent) / 2, L = [...t].map(c => glyph(c, F)), wide = L.reduce((a, l) => a + l.w + F * .005, 0);
    drape(deco.querySelector('.floque'), y, h, .22, (g, W) => { ['under', 'over'].forEach(k => { let x = W / 2 - wide / 2 - F * .0225; L.forEach(l => { g.drawImage(l[k], Math.round(x - l.pad), Math.round(base - l.base)); x += l.w + F * .005; }); }); }, true, Math.max(0, Math.round((mid - y) * z - F * .56)), Math.round(F * 1.12));
    return base / z + y - b.actualBoundingBoxAscent / z - f * size(t) * .045; // le haut du nombre, bord compris
  }
  // Le nom, entre la couture et le nombre : un arc, deux s'il est très long. Les blancs au-dessus et au-dessous sont égaux.
  const YOKE = 212, WIDTH = 284;
  function lettering(deco, t, top) {
    const { w, h, z } = box, c = deco.querySelector('.floc'), u = Math.max(w / 390, h / 844), y0 = Math.round((YOKE - 6) * u), T = t.toUpperCase();
    c.width = Math.round(w * z); c.height = Math.max(1, Math.round((top - y0 + 26) * z)); c.style.top = y0 + 'px'; c.style.height = c.height / z + 'px';
    if (!T) return;
    const m = sheet(4, 4).getContext('2d'); m.font = '100px KMaillotText, sans-serif'; m.textBaseline = 'alphabetic';
    const cap = m.measureText('H').actualBoundingBoxAscent / 100, gap = s => s.length < 9 ? .1 : .05, wide = s => m.measureText(s).width / 100 + gap(s) * Math.max(0, s.length - 1), words = T.split(' ');
    const room = (top / u - YOKE - 7), bend = L => L.length > 1 ? .0008 : .00115;
    const lead = .34, tall = (L, k) => k * cap * (L.length > 1 ? 2 + lead : 1) + bend(L) * Math.min(140, wide(L.at(-1)) * k / 2) ** 2;
    const fits = (L, k) => { const most = room - (L.length > 1 ? 13 : 27); for (let i = 0; i < 8; i++) k *= Math.min(1, (most / tall(L, k)) ** 1.1); return k; };
    let lines = [T], s = fits(lines, Math.min(47, WIDTH / wide(T))), slim = 1;
    let best = s * 1.04;
    if (s * cap < 23) for (let i = 1; i < words.length; i++) { const L = [words.slice(0, i).join(' '), words.slice(i).join(' ')], k = fits(L, Math.min(47, (WIDTH - 34) / wide(L[0]), WIDTH / wide(L[1]))); const v = k * (wide(L[0]) > wide(L[1]) ? .86 : 1); if (v > best) { best = v; s = k; lines = L; } }
    const two = lines.length > 1;
    const wanted = 23 / cap; if (!two && s < wanted) { slim = Math.max(.84, s / wanted); s /= slim; } // un floqueur resserre les lettres avant de les réduire
    const air = (room - tall(lines, s)) * .46;
    drape(c, y0, h, .16, (g, W) => {
      g.setTransform(u * z, 0, 0, u * z, W / 2, -y0 * z); g.textAlign = 'center'; g.lineJoin = 'round'; g.font = `${s}px KMaillotText, sans-serif`;
      const put = [];
      lines.forEach((l, i) => { const y = YOKE + 7 + air + s * cap * (1 + i * (1 + lead)), full = wide(l) * s * slim; let x = -full / 2, a = 0; [...l].forEach((ch, j) => { const to = m.measureText(l.slice(0, j + 1)).width / 100 + gap(l) * j, cx = -full / 2 + (a + to) / 2 * s * slim; a = to + gap(l); if (ch === ' ') return; put.push([ch, cx, y + bend(lines) * cx * cx, Math.atan(2 * bend(lines) * cx)]); }); });
      const all = (dx, dy, how) => put.forEach(([ch, x, y, a]) => { g.save(); g.translate(x + dx, y + dy); g.rotate(a); g.scale(slim, 1); g[how](ch, 0, 0); g.restore(); }), e = s * .15;
      g.lineWidth = e; g.save(); g.shadowColor = 'rgba(0,10,24,.5)'; g.shadowBlur = 3 * z; g.shadowOffsetY = 1.2 * z; g.strokeStyle = '#03162a'; all(e * .28, e * .34, 'strokeText'); g.restore();
      g.strokeStyle = '#4a7593'; all(-.35, -.45, 'strokeText'); g.strokeStyle = NAVY; all(.1, .15, 'strokeText');
      g.fillStyle = '#aebbc6'; all(0, 0, 'fillText'); g.fillStyle = '#fdfefe'; all(-.3, -.4, 'fillText');
      g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .5; g.drawImage(cracks(), -195, YOKE - 10, 260, 260); g.drawImage(cracks(), 65, YOKE - 10, 260, 260); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    });
  }

  /* ---------- Le dos ---------- */
  const dash = (d, w = 1.5, on = 3.4, off = 2.2) => `<path d="${d}" class="ombrefil" stroke-width="${w}" stroke-dasharray="${on} ${off}" transform="translate(.5 1)"/><path d="${d}" class="fil" stroke-width="${w}" stroke-dasharray="${on} ${off}"/>`;
  const arch = dy => { let d = ''; for (let x = -8; x <= 398; x += 7) { const D = x - 195; d += `${d ? 'L' : 'M'}${x} ${(YOKE + dy + .0011 * D * D + 90 * (D / 195) ** 6).toFixed(1)}`; } return d; };
  const weave = () => { // jacquard ton sur ton : des courbes de niveau, de plus en plus larges vers le bas
    const f = (x, k) => 232 + k * 25 + Math.sin(x / 61 + k * .33) * 24 + Math.sin(x / 27 - k * .21) * 7 + (x - 195) * .16; let d = '';
    for (let k = 0; k < 28; k++) { const h = 3 + k * .5; let a = '', b = ''; for (let x = -10; x <= 400; x += 10) { a += `${x + 10 ? 'L' : 'M'}${x} ${f(x, k).toFixed(1)}`; b = `L${x} ${(f(x, k) + h * (1 + .5 * Math.sin(x / 45 + k))).toFixed(1)}` + b; } d += a + b + 'Z'; }
    return d;
  };
  function collar() { // col côtelé : une maille épaisse, côte par côte
    const A = walk('M68 -14C94 57 139 87 195 87S296 57 322 -14', 2.35), n = A.length, B = walk('M88 -14C109 42 147 67 195 67S281 42 302 -14', .5), R = [], r = dice(9); let lo = '', hi = '', w1 = '', w2 = '', g1 = '';
    A.forEach(([x, y], i) => { const [X, Y] = B[Math.round(i / (n - 1) * (B.length - 1))], p = k => `${(X + (x - X) * k).toFixed(1)} ${(Y + (y - Y) * k).toFixed(1)}`; lo += `M${p(0)}L${p(1)}`; hi += `M${p(.1)}L${p(.92)}`; w1 += `M${p(.56)}L${p(.74)}`; g1 += `M${p(.36)}L${p(.46)}`; });
    const out = 'M68 -14C94 57 139 87 195 87S296 57 322 -14', inn = 'M88 -14C109 42 147 67 195 67S281 42 302 -14';
    return `<path d="${inn}Z" class="dedans"/><path d="M88 -14C116 22 150 34 195 34S274 22 302 -14Z" class="devant"/><path d="M96 -14C122 14 152 25 195 25S268 14 294 -14" fill="none" stroke="#041829" stroke-width="9" opacity=".55"/><path d="${inn}" fill="none" stroke="#000a16" stroke-width="7" opacity=".38" transform="translate(0 -4)"/>
      ${[7, 4.5, 2].map(k => `<path d="${out}" fill="none" stroke="#00101f" stroke-width="${k}" opacity=".16" transform="translate(1 ${k * .55})"/>`).join('')}
      <path d="${out}L302 -14C281 42 243 67 195 67S109 42 88 -14Z" fill="#04192b"/><path d="${lo}" stroke="#0b2f4d" stroke-width="1.7"/><path d="${hi}" stroke="#2a5678" stroke-width=".6" transform="translate(-.4 0)"/>
      <path d="${w1}" stroke="#f4f7f8" stroke-width="1.750"/><path d="${g1}" stroke="${GOLD}" stroke-width="1.750"/><path d="${out}" fill="none" stroke="#000c1a" stroke-width="1.400" opacity=".7"/><path d="${inn}" fill="none" stroke="#5d86a3" stroke-width="1" opacity=".8"/>`;
  }
  const svg = (y, inner, c = '') => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 390 844'); s.setAttribute('preserveAspectRatio', `xMidY${y} slice`); s.setAttribute('class', c); s.innerHTML = inner; return s; };
  function deco() {
    load(); last = ''; box = null;
    const d = document.createElement('div'), L = 'M-8 128C50 116 88 60 100 -10', R = 'M398 128C340 116 302 60 290 -10', off = (p, x, y) => `<g transform="translate(${x} ${y})">${dash(p, 1.3)}</g>`;
    const cote = (s, dx = 0) => `M${195 + s * (208 - dx)} 352C${195 + s * (184 - dx)} 402 ${195 + s * (179 - dx)} 520 ${195 + s * (184 - dx)} 860`;
    d.append(svg('Min', `<defs><pattern id="tricot" width="3" height="4" patternUnits="userSpaceOnUse"><path d="M0 .3L1.500 1.700 3 .3M0 2.300L1.500 3.700 3 2.300" fill="none" stroke="#07263f" stroke-width="1.050"/></pattern></defs>
      <g class="motif"><path d="${weave()}" fill="url(#tricot)"/></g>
      <path d="${arch(0)}V-10H-8Z" class="flanc"/>
      <path d="${cote(-1)}H-20V352Z" class="flanc"/><path d="${cote(1)}H410V352Z" class="flanc"/>${[-1, 1].map(s => `<path d="${cote(s)}" class="gorge"/>${dash(cote(s, 5), 1.2, 3, 2)}`).join('')}
      <path d="${L}H-20V128Z" class="manche"/><path d="${R}H410V128Z" class="manche"/>${[L, R].map(p => `<path d="${p}" class="gorge"/>`).join('')}${off(L, 5, 3)}${off(R, -5, 3)}${off(L, -4, -4)}${off(R, 4, -4)}
      <path d="${arch(2.6)}" class="gorge" stroke-width="5"/><path d="${arch(0)}" fill="none" stroke="#a9b8c2" stroke-width="4.200"/><path d="${arch(-.5)}" fill="none" stroke="#fff" stroke-width="2.700"/><path d="${arch(3.1)}" fill="none" stroke="#07263f" stroke-width="1.700"/>${dash(arch(-6), 1.4)}
      ${collar()}
      <g class="griffe" transform="translate(195 101)"><path d="M-16 -5.500H16V6.500H-16Z" fill="#00101f" opacity=".3"/><path d="M-16 -6H-5V5H-16Z" fill="${NAVY}"/><path d="M-5 -6H5.500V5H-5Z" fill="#f4f6f4"/><path d="M5.500 -6H16V5H5.500Z" fill="${GOLD}"/><path d="M-16 -4.500H16M-16 -3H16M-16 -1.500H16M-16 0H16M-16 1.500H16M-16 3H16" stroke="#000" stroke-width=".45" opacity=".22"/><path d="M-13.500 -4.500V3.500M13.500 -4.500V3.500" stroke="#fff" stroke-width="1.100" stroke-dasharray="1.700 1.300"/></g>`),
    svg('Max', `<path d="M-10 803Q195 812 400 803V860H-10Z" class="ourlet"/><path d="M-10 803Q195 812 400 803" class="gorge"/><g transform="translate(0 5)">${dash('M-10 803Q195 812 400 803', 1.3)}</g><g transform="translate(0 9.500)">${dash('M-10 803Q195 812 400 803', 1.3)}</g>`));
    const n = document.createElement('canvas'), t = document.createElement('canvas'), b = document.createElement('div');
    n.className = 'floque'; t.className = 'floc'; b.className = 'blason'; d.append(t, n, b);
    const place = (c, x, y, w) => { c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.width = w + 'px'; return c; }, z = DPR();
    const p = document.createElement('div'); p.className = 'ecu'; b.append(p);
    SPOT.forEach(([at, x, y, q]) => { const on = star(1.08 * z), s = document.createElement('div'); s.className = 'stick'; s.dataset.at = at; s.append(on); on.style.width = '28px'; on.style.rotate = q + 'deg'; b.append(place(s, x, y, 28)); });
    return d;
  }
  // L'écusson et l'emplacement piqué de ses trois étoiles, sur un seul canevas de 100 points.
  const SPOT = [[600, 9, 7, -14], [200, 36, 0, 0], [54, 63, 7, 14]];
  function blason(e) {
    const z = DPR(), c = sheet(100 * z, 126 * z), g = c.getContext('2d'); g.scale(z, z); g.drawImage(patch(e, 1.12 * z), 6, 12, 88, 88 * 100 / 78);
    SPOT.forEach(([, x, y, q]) => { g.save(); g.translate(x + 14, y + 14); g.rotate(q * Math.PI / 180); g.drawImage(star(1.08 * z, true), -14, -14, 28, 28); g.restore(); }); return c;
  }
  let shown = '';
  function quest(deco, d, e, title) {
    if (shown !== e || !deco.querySelector('.ecu canvas')) { shown = e; deco.querySelector('.ecu').replaceChildren(blason(e)); }
    const ok = document.fonts && ['KMaillot', 'KMaillotTrait', 'KMaillotText'].every(f => document.fonts.check(`40px ${f}`)), q = deco.parentNode, t = $('num').textContent;
    q.classList.toggle('peint', !!ok); // sans les polices, le nombre de la page reste visible
    if (!ok) return;
    const size = [innerWidth, innerHeight].join();
    const key = [t, title, size, ready(cloth) ? 1 : 0].join('|'); if (key === last) return;
    const later = () => { clearTimeout(rest); rest = setTimeout(() => { if (!deco.isConnected) return; drawn = 0; last = ''; quest(deco, d, e, title); }, 140); };
    if (t.length === last.indexOf('|') && performance.now() - drawn < 70) return later(); // un compte rapide n'est pas repeint à chaque image
    if (!box || box.size !== size) { measure(deco); box.size = size; }
    const top = number(deco, t), wide = [title, size, Math.min(3, t.length), ready(cloth) ? 1 : 0].join('|');
    if (deco.nom !== wide) { deco.nom = wide; lettering(deco, title, top); }
    last = key; clearTimeout(rest); if (rough) later(); // le compte s'est calmé : une passe fine
    const o = String(Math.round((.10 + .16 * clamp(1 - Math.log2(Math.max(d, 30) / 30) / 6)) * 50) / 50), m = deco.querySelector('.motif'); if (m.style.opacity !== o) m.style.opacity = o;
  }
  // Un écusson déjà brodé est recopié, pas rebrodé.
  const done = {};
  const copy = (e, z) => { const k = e + z, s = done[k] = done[k] || patch(e, z), c = sheet(s.width, s.height); c.getContext('2d').drawImage(s, 0, 0); return c; };
  const mini = e => { const c = copy(e, .78 * DPR()); c.className = 'mini'; return c; };

  /* ---------- La page de fin : trois écussons cousus sur le tissu, une étoile de plus à chaque lieu ---------- */
  let kept = null;
  function backdrop(w, h, o, ice, T) {
    const z = Math.min(2.5, devicePixelRatio || 1), c = sheet(w * z, h * z), g = c.getContext('2d'); g.scale(z, z); g.fillStyle = ice; g.fillRect(0, 0, w, h);
    if (ready(knit)) { const p = g.createPattern(knit, 'repeat'); p.setTransform(new DOMMatrix().scale(1 / 3)); g.fillStyle = p; g.fillRect(0, 0, w, h); }
    return [c, g, z];
  }
  const seamLine = (g, w, y, bow) => { // une couture légèrement tombante, piquée des deux côtés
    const line = dy => { g.beginPath(); g.moveTo(-6, y + dy); g.quadraticCurveTo(w / 2, y + dy + bow, w + 6, y + dy); g.stroke(); };
    g.setLineDash([]); g.strokeStyle = 'rgba(0,16,31,.20)'; g.lineWidth = 5; line(2.4); g.strokeStyle = '#a9b8c2'; g.lineWidth = 4; line(0); g.strokeStyle = '#fff'; g.lineWidth = 2.5; line(-.5); g.strokeStyle = NAVY; g.lineWidth = 1.6; line(3);
    g.lineCap = 'round'; g.setLineDash([3.4, 2.4]); g.lineWidth = 1.4; [-6, 9].forEach(k => { g.strokeStyle = 'rgba(0,16,31,.4)'; line(k + .9); g.strokeStyle = '#fbfaf4'; line(k); }); g.setLineDash([]); g.lineCap = 'butt';
  };
  function floc(g, t, x, y, s, z) { // un mot floqué, posé à plat
    g.font = `${s}px KMaillotText, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const e = s * .16; g.lineWidth = e;
    g.save(); g.shadowColor = 'rgba(0,10,24,.42)'; g.shadowBlur = 3 * z; g.shadowOffsetY = 1.3 * z; g.strokeStyle = '#03162a'; g.strokeText(t, x + e * .3, y + e * .36); g.restore();
    g.strokeStyle = '#4a7593'; g.strokeText(t, x - .35, y - .45); g.strokeStyle = NAVY; g.strokeText(t, x + .1, y + .1); g.fillStyle = '#aebbc6'; g.fillText(t, x, y); g.fillStyle = '#fdfefe'; g.fillText(t, x - .3, y - .4);
  }
  function woven(g, t, x, y) { // l'étiquette tissée du type de lieu
    g.font = '18px KMaillotText, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; const w = g.measureText(t).width + 26, h = 27;
    g.save(); g.shadowColor = 'rgba(0,10,24,.4)'; g.shadowBlur = 5; g.shadowOffsetY = 2; g.fillStyle = '#f7f3e6'; g.fillRect(x, y, w, h); g.restore();
    g.fillStyle = 'rgba(90,70,30,.10)'; for (let k = 1; k < h; k += 2) g.fillRect(x, y + k, w, .8); g.fillStyle = NAVY; g.fillRect(x, y, w, 1.6); g.fillRect(x, y + h - 1.6, w, 1.6);
    g.strokeStyle = GOLD; g.lineWidth = 1.5; g.setLineDash([3, 2]); [x + 5, x + w - 5].forEach(X => { g.beginPath(); g.moveTo(X, y + 3.5); g.lineTo(X, y + h - 3); g.stroke(); }); g.setLineDash([]); g.fillStyle = NAVY; g.fillText(t, x + 13, y + h / 2 + 1);
  }
  const TEMPS = [.75, 1.45, 2.15];
  function fin(g, w, h, t, o, T) {
    const N = o.trio.length, HIT = N > 3 ? Fete.coups(N) : TEMPS.slice(0, N), top = 100 + o.plus, H = (h - top - 34) / N, P = Math.min(1.62, H / 142), key = [w, h, o.trio.map(p => p.name).join(), ready(knit), ready(cloth), document.fonts.check('40px KMaillotText')].join();
    if (!kept || kept.key !== key) {
      load(); const ice = getComputedStyle(document.body).getPropertyValue('--menu').trim(), [c, b, z] = backdrop(w, h, o, ice, T);
      o.trio.forEach((p, i) => {
        const y = top + H * i; seamLine(b, w, y, 9);
        let s = 34, L; do { b.font = `${s}px KMaillotText, sans-serif`; L = T.wrap(b, p.name.toUpperCase(), w - 200); } while ((L.length > (s > 24 ? 2 : 3) || L.some(l => b.measureText(l).width > w - 200)) && --s > 15);
        const all = L.length * s * 1.12 + (p.desc ? 40 : 0); let Y = y + H / 2 - all / 2 + 6; L.forEach((l, j) => floc(b, l, 28, Y + s * .84 + j * s * 1.12, s, z)); if (p.desc) woven(b, p.desc, 26, Y + L.length * s * 1.12 + 11);
      });
      seamLine(b, w, h - 34, 9);
      const over = sheet(c.width, c.height), v = over.getContext('2d'); if (ready(cloth)) { v.drawImage(cloth, 0, 392, 440, 560, 0, 0, over.width, over.height); b.setTransform(1, 0, 0, 1, 0, 0); b.drawImage(over, 0, 0); }
      kept = { key, c, patches: [], z, star: star(1.45 * z) };
    }
    g.globalAlpha = 1; g.drawImage(kept.c, 0, 0, w, h);
    const n = HIT.filter(x => t >= x).length; floc(g, `${o.score - o.trio.length + n} / ${o.total}`, 28, 84 + o.plus, 26 * o.ech, 1);
    o.trio.forEach((p, i) => {
      const s = t - HIT[i]; if (!kept.patches[i] && t >= (i ? HIT[i - 1] + (N > 3 ? .16 : .25) : 0)) kept.patches[i] = patch(p.emoji, P * kept.z, i, false); // brodés un par un, dans les temps calmes
      if (s < -.16) return;
      const k = clamp((s + .16) / .16) ** 3, z = (2.4 - 1.4 * k) * (s > 0 ? 1 - .05 * Math.sin(clamp(s / .18) * Math.PI) : 1), W = 78 * P, B = 100 * P;
      g.save(); g.globalAlpha = k; g.translate(w - 88, top + H * i + H / 2 + 17); g.rotate([-.07, .05, -.04][i % 3]); g.scale(z, z);
      if (s > 0 && s < .5) fluff(g, i, s);
      g.globalAlpha = k; g.drawImage(kept.patches[i], -W / 2, -B / 2 + 1, W, B);
      if (s > .06) { g.save(); g.scale(P, P); g.translate(0, 0); sewn(g, clamp((s - .06) / .55)); g.restore(); } // la piqûre fait le tour
      for (let j = 0; j <= i; j++) { const q = clamp((s - .28 - j * .13) / .2); if (q <= 0) continue; const m = (j - i / 2) * (i > 2 ? .74 : 1), S = (i > 2 ? 30 : 38) * (1 + .7 * (1 - soft(q))) ; g.save(); g.globalAlpha = q; g.translate(m * 31, -46 * P - 11 + Math.abs(m) * 6); g.rotate(m * .2); g.drawImage(kept.star, -S / 2, -S / 2, S, S); g.restore(); }
      g.restore();
    });
    g.globalAlpha = 1;
  }
  // Au choc, des bouts de fil s'échappent.
  const bits = [3, 8, 12].map(q => { const r = dice(q); return Array.from({ length: 20 }, (_, i) => [i / 20 * TAU + r() * .3, 60 + r() * 34, 4 + r() * 7, r() * 3]); });
  function fluff(g, i, s) {
    const f = 1 - clamp((s - .1) / .4), brins = [new Path2D(), new Path2D(), new Path2D()]; g.lineCap = 'round'; g.lineWidth = 1.5; // un seul trait par couleur : des centaines de petits traits étouffent un téléphone
    bits[i % 3].forEach(([a, r, l, b], j) => { const R = 40 + r * soft(s / .36), x = Math.cos(a) * R, y = Math.sin(a) * R * 1.05 + s * s * 80, q = a + b + s * 4, c = Math.cos(q), d = Math.sin(q), at = (u, v) => [x + u * c - v * d, y + u * d + v * c], p = brins[j % 3]; p.moveTo(...at(-l, 0)); p.quadraticCurveTo(...at(0, b * 3 - 4), ...at(l, 0)); });
    g.globalAlpha = f; brins.forEach((p, j) => { g.strokeStyle = [GOLD, NAVY, '#fff'][j]; g.stroke(p); });
  }
  /* ---------- La grande fête : un écusson cousu par lieu, puis les étoiles et les papelitos ---------- */
  let gala = null;
  function grande(g, w, h, t, o, T) {
    const N = o.trio.length, key = [w, h, ready(knit), ready(cloth), document.fonts.check('40px KMaillotText')].join(), court = h < 740, y0 = court ? 118 : 132;
    if (!gala || gala.o !== o || gala.key !== key) {
      load(); const ice = getComputedStyle(document.body).getPropertyValue('--menu').trim(), [c, b, z] = backdrop(w, h, o, ice, T), haut = y0 + 58, S = T.semis(N, 12, haut + 14, w - 24, h - haut - 14 - 30, 124), p = Math.min(1.24, S.s / 100 * 1.02);
      seamLine(b, w, haut - 2, 7); seamLine(b, w, h - 22, 7);
      let s = court ? 40 : 44; const m = o.titre.toUpperCase(); do b.font = `${s}px KMaillotText, sans-serif`; while (b.measureText(m).width > w - 54 && --s > 16); floc(b, m, (w - b.measureText(m).width) / 2, y0, s, z);
      b.font = '18px KMaillotText, sans-serif'; const l = b.measureText(o.sous).width + 26; { const q = Math.min(1, (w - 28) / l); b.save(); b.translate((w - l * q) / 2, y0 + 12 + 13 * (1 - q)); b.scale(q, q); woven(b, o.sous, 0, 0); b.restore(); }
      if (ready(cloth)) { b.setTransform(1, 0, 0, 1, 0, 0); b.drawImage(cloth, 0, 392, 440, 560, 0, 0, c.width, c.height); }
      const r = dice(31), sorte = e => [...e].reduce((a, x) => a + x.codePointAt(0), 0) % 3;
      gala = { o, key, c, z, S, p, sorte, ecu: new Map(), fonds: [], liste: [...new Set(o.trio.map(q => q.emoji))], star: star(1.5 * z), bouts: Array.from({ length: 90 }, () => [r(), r(), 90 + r() * 120, r() * 6, 3 + r() * 4, 7 + r() * 9, r() * 3 | 0]) };
    }
    const G = gala, { S, p } = G, hit = T.tombe(N, S.c), end = hit[N - 1], f = t - end - .2, Z = p * Math.min(2, G.z);
    // Petits écussons (beaucoup de lieux) : le fond est brodé une fois par couleur, l'emoji est posé dessus sans broderie, invisible à cette taille.
    const petit = e => { const i = G.sorte(e), fond = G.fonds[i] = G.fonds[i] || patch('', Z, i, true), c = sheet(fond.width, fond.height), q = c.getContext('2d'); q.drawImage(fond, 0, 0); q.scale(Z, Z); T.emoji(q, e, 39, 46, 41); return c; };
    const faire = e => { if (!G.ecu.has(e)) G.ecu.set(e, p < .55 ? petit(e) : patch(e, Z, G.sorte(e), true)); return G.ecu.get(e); };
    { const e = G.liste.find(x => !G.ecu.has(x)); if (e && t > .02 && N <= 40) faire(e); } // brodés d'avance, un par image
    clearTimeout(G.bye); G.bye = setTimeout(() => { if (gala === G) gala = null; }, 1500);
    g.globalAlpha = 1; g.drawImage(G.c, 0, 0, w, h);
    const W = 78 * p, B = 100 * p, coud = (c, i) => { const [x, y] = S.at(i); c.save(); c.translate(x, y); c.rotate([-.05, .04, -.02][i % 3]); c.drawImage(faire(o.trio[i].emoji), -W / 2, -B / 2, W, B); c.restore(); }, R = T.rangs(g, o, w, h, S, hit, t, coud), C = R || T.pose(o, w, h, hit, t, .5, coud);
    // Une longue liste : une rangée d'écussons cousue d'un coup, avec quelques fils qui volent.
    if (R) { R.montre(g, .5, (l, s, y) => { const k = clamp((s + .14) / .14) ** 3, z = (1.5 - .5 * k) * (s > 0 ? 1 - .04 * Math.sin(clamp(s / .18) * Math.PI) : 1); g.save(); g.globalAlpha = k; g.translate(w / 2, y); g.scale(z, z); g.translate(-w / 2, -y); R.rangee(g, l); g.restore(); if (s > 0) [.2, .5, .8].forEach((x, j) => { g.save(); g.translate(w * x, y); g.scale(p, p); fluff(g, l * 3 + j, s); g.restore(); }); }, .14); }
    else {
    if (C) g.drawImage(C.c, 0, 0, w, h);
    for (let i = C ? C.n : 0; i < N; i++) {
      const s = t - hit[i]; if (s < -.14) break; const [x, y] = S.at(i), k = clamp((s + .14) / .14) ** 3, z = (2.1 - 1.1 * k) * (s > 0 ? 1 - .06 * Math.sin(clamp(s / .18) * Math.PI) : 1);
      g.save(); g.translate(x, y); g.save(); g.scale(p * .8, p * .8); if (s > 0 && s < .5) fluff(g, i, s); g.restore(); g.rotate([-.05, .04, -.02][i % 3]); g.scale(z, z); g.globalAlpha = k; g.drawImage(faire(o.trio[i].emoji), -W / 2, -B / 2, W, B); g.restore();
    }
    }
    // Un reflet court sur les écussons, puis cinq étoiles de champion au-dessus du titre.
    if (f > .2 && f < 1.3 && C) { const x = -140 + (f - .2) / 1.1 * (w + 280), l = g.createLinearGradient(x - 70, 0, x + 70, 40); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.5, 'rgba(255,255,255,.42)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.globalCompositeOperation = 'overlay'; g.fillStyle = l; g.fillRect(x - 90, y0 + 66, 180, h - y0 - 100); g.restore(); }
    for (let j = 0; j < 5; j++) { const q = clamp((f - [.24, .12, 0, .12, .24][j]) / .24); if (!q) continue; const e = soft(q), a = (j - 2), D = (j === 2 ? 40 : 32) * (1 + 1.3 * (1 - e)); g.save(); g.globalAlpha = q; g.translate(w / 2 + a * 37, y0 - (court ? 50 : 56) + a * a * 2.2); g.rotate(a * .1 + (1 - e) * .9); g.drawImage(G.star, -D / 2, -D / 2, D, D); g.restore(); }
    // Les papelitos tombent des tribunes.
    if (f > 0) G.bouts.forEach(([x, y, v, a, l, L, c]) => { const Y = -20 - y * 260 + f * v * 1.7; if (Y < -20 || Y > h + 20) return; const X = x * w + Math.sin(f * 2.2 + a) * 16, k = Math.cos(f * 5 + a * 2); g.save(); g.translate(X, Y); g.rotate(a + f * 1.2); g.scale(1, k || .01); g.fillStyle = [['#fdfefe', '#c9d4dc'], [NAVY, '#24527a'], [GOLD, '#b98a0c']][c][k > 0 ? 0 : 1]; g.fillRect(-l / 2, -L / 2, l, L); g.restore(); });
    g.globalAlpha = 1;
  }
  // L'écusson qui voyage avec le volet.
  const badge = () => { const z = DPR(), p = copy('⭐', 1.4 * z); p.style.width = '109px'; p.style.display = 'block'; return p; };
  return { deco, quest, mini, fin, grande, badge, load, FIN: 5.6 };
})();
