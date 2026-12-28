/* © 2026 Léo Fournier. All rights reserved. */
/* Style Pixel : la rue du voyageur, peinte carreau par carreau puis gardée en mémoire.
   Quatre plans (ciel, lointain, toits, rue), une seule taille de carreau, 293 par largeur d'écran. */
const DecorPixel = (() => {
  const GW = 293, UP = 134, DOWN = 150, END = 718, WS = END + GW + 1, WM = END / 2 + GW + 1 | 0, WF = Math.ceil(END * .2) + GW + 1;
  const K = 0x21121e, NAVY = [7, 38, 63];
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const mix = (a, b, x) => a.map((v, i) => v + (b[i] - v) * x), css = (c, a = 1) => `rgba(${c.map(Math.round).join(',')},${a})`;
  const rgb = c => [c >> 16, c >> 8 & 255, c & 255], pack = c => (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0;
  const blend = (a, b, x) => { const [p, q, r] = mix(rgb(a), rgb(b), x); return Math.round(p) << 16 | Math.round(q) << 8 | Math.round(r); };
  const tone = (c, v) => v < 0 ? blend(c, 0x1c1440, -v) : blend(c, 0xfff0c0, v); // ombre froide, lumière chaude
  const rnd = (x, y = 0) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16), bayer = (x, y) => B4[(y & 3) * 4 + (x & 3)];
  const board = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* ---------- Le pinceau : tout est posé en hauteur au-dessus du sol (h), le sol est à 0 ---------- */
  let W, H, G, col, on, lit, lamps, night = false;
  function open(w, up, down = 0) { W = w; G = up; H = up + down; col = new Uint32Array(w * H); on = new Uint8Array(w * H); lit = new Uint8Array(w * H); lamps = []; }
  function P(x, h, c, e = 0) { x |= 0; const y = G - h | 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const q = y * W + x; col[q] = c; on[q] = 1; lit[q] = e; }
  const has = (x, h) => { const y = G - h; return x >= 0 && y >= 0 && x < W && y < H && on[y * W + x]; };
  const R = (c, x, h, w, k, e) => { for (let j = 0; j < k; j++) for (let i = 0; i < w; i++) P(x + i, h - j, c, e); };
  const box = (c, x, h, w, k, e) => { R(K, x, h, w, k); R(c, x + 1, h - 1, w - 2, k - 2, e); };
  const glow = (c, n, x, h, w, k) => R(night ? n : c, x, h, w, k, night ? 1 : 0); // de jour une couleur, la nuit une lampe
  const veil = (x, h, w, k, v, dith) => { for (let j = 0; j < k; j++) for (let i = 0; i < w; i++) { const y = G - h + j, q = y * W + x + i; if (x + i < 0 || x + i >= W || y < 0 || y >= H || !on[q] || lit[q]) continue; if (!dith || (x + i + j) % 2) col[q] = tone(col[q], v); } };
  const lamp = (x, h, r, c = [255, 176, 84], f = 1) => { if (night) lamps.push([x, G - h, r, c, f]); };
  const art = (rows, x, h, c, e) => rows.forEach((l, j) => [...l].forEach((v, i) => { if (v === '1') P(x + i, h - j, c, e); }));
  const GLYPH = {
    ra: ['.11111.', '.......', '1111111', '......1', '.....1.', '....1..', '..11...'], me: ['.....1.', '.....1.', '.1..1..', '..11...', '..11...', '.1..1..', '1....1.'], n: ['1......', '.1....1', '......1', '.....1.', '....1..', '..11...', '11.....'],
    bar: ['...1...', '...1...', '...1...', '...1...', '...1...', '...1...'], re: ['1......', '1......', '1......', '1.....1', '1....1.', '1..11..', '111....'], ko: ['111111.', '.....1.', '.....1.', '.....1.', '.....1.', '.....1.', '111111.'], do: ['.1..1.1', '.1.....', '.111...', '.1..11.', '.1.....', '.1.....', '.1.....'],
    yu: ['.....1...', '.1.11111.', '.11..1..1', '.1...1..1', '.1...1..1', '.1...1.1.', '.1.1.11..', '....1....', '...1.....'], cha: ['...1.1...', '111111111', '...1.1...', '....1....', '..11.11..', '11..1..11', '..11111..', '..1.1.1..', '.1..1..1.']
  };

  /* ---------- Matières ---------- */
  function wood(x, h, w, k, c, flat, z = 5) { // planches debout, ou couchées
    for (let j = 0; j < k; j++) for (let i = 0; i < w; i++) {
      const a = flat ? j : i, b = flat ? i : j, p = a / z | 0, q = a % z, g = rnd(p * 7 + x, 3);
      let v = (g - .5) * .3; if (q === 0) v = -.5; else if (q === 1) v += .1;
      if (q > 1 && rnd(p * 31 + q + x, (b + g * 40) / 6 | 0) > .72) v -= .16;
      P(x + i, h - j, tone(c, v));
    }
  }
  function plaster(x, h, w, k, c) { for (let j = 0; j < k; j++) for (let i = 0; i < w; i++) { const n = rnd(x + i, h - j); P(x + i, h - j, tone(c, j > k - 5 && n > .45 ? -.22 : n > .95 ? -.13 : n < .04 ? .3 : 0)); } }
  function brick(x, h, w, k, c) { for (let j = 0; j < k; j++) for (let i = 0; i < w; i++) { const r = j / 4 | 0, u = i + (r & 1) * 4, b = u / 8 | 0; P(x + i, h - j, j % 4 === 3 || u % 8 === 7 ? tone(c, -.42) : tone(c, (rnd(b + x, r) - .5) * .4 + (j % 4 === 0 ? .1 : 0))); } }
  // Toit de tuiles : rangs, reflets sur chaque tuile, faîtage, bouts ronds au bord.
  function roof(x, h, w, k, c, slope = 1.2) {
    for (let j = 0; j < k; j++) {
      const s = Math.round((k - 1 - j) * slope), a = x + s, n = w - 2 * s;
      for (let i = 0; i < n; i++) { const u = (a + i) % 5, r = j % 4; P(a + i, h - j, tone(c, (u === 0 ? -.4 : u === 2 ? .2 : 0) + (r === 3 ? -.34 : r === 0 ? .12 : 0) - j / k * .12 + (rnd((a + i) / 5 | 0, j / 4 | 0) > .86 ? -.16 : 0))); }
      P(a - 1, h - j, K); P(a + n, h - j, K); if (slope > 1) { P(a - 2, h - j, K); P(a + n + 1, h - j, K); }
    }
    const s = Math.round((k - 1) * slope), n = w - 2 * s;
    box(tone(c, -.1), x + s - 3, h + 4, n + 6, 5); R(tone(c, .4), x + s - 2, h + 3, n + 4, 1); [x + s - 4, x + s + n + 1].forEach(q => box(tone(c, .1), q, h + 6, 4, 6));
    R(K, x - 2, h - k, w + 4, 4); for (let i = 0; i < w + 2; i++) if ((i + x) % 5 !== 4) { P(x - 1 + i, h - k - 1, tone(c, (i + x) % 5 === 1 ? .5 : .12)); P(x - 1 + i, h - k - 2, tone(c, -.25)); }
    veil(x + 2, h - k - 4, w - 4, 3, -.5); veil(x + 2, h - k - 7, w - 4, 2, -.3, 1);
  }
  // Feuillages et nuages : des boules éclairées d'en haut à gauche, avec des touffes de feuilles.
  function puff(list, ramp, o = {}) {
    const { seed = 1, edge = K, leaf = .34, e = 0 } = o, x0 = Math.min(...list.map(b => b[0] - b[2])) - 1 | 0, x1 = Math.max(...list.map(b => b[0] + b[2])) + 1, h0 = Math.min(...list.map(b => b[1] - b[3])) - 1 | 0, h1 = Math.max(...list.map(b => b[1] + b[3])) + 1, w = Math.ceil(x1 - x0) + 2, k = Math.ceil(h1 - h0) + 2, T = new Int8Array(w * k).fill(-1);
    for (let j = 0; j < k; j++) for (let i = 0; i < w; i++) list.forEach(([cx, ch, rx, ry]) => {
      const X = x0 + i, Y = h0 + j, u = (X - cx) / rx, v = (Y - ch) / ry, d = u * u + v * v + (rnd(X >> 1, Y + seed * 9) - .5) * leaf * .8;
      if (d > 1) return; const n = (rnd((X + (Y >> 1) % 2) / 3 | 0, (Y >> 1) + seed * 77) - .5) * leaf * 2.2;
      T[j * w + i] = clamp(Math.round((v * .75 - u * .5 + n + .9) / 1.9 * (ramp.length - 1)), 0, ramp.length - 1);
    });
    if (edge !== null) for (let j = 0; j < k; j++) for (let i = 0; i < w; i++) if (T[j * w + i] < 0 && (T[j * w + i + 1] >= 0 && i < w - 1 || i && T[j * w + i - 1] >= 0 || j && T[(j - 1) * w + i] >= 0 || j < k - 1 && T[(j + 1) * w + i] >= 0)) P(x0 + i, h0 + j, edge);
    T.forEach((t, q) => { if (t >= 0) P(x0 + q % w, h0 + (q / w | 0), ramp[t], e); });
  }
  const GREEN = [0x123b3c, 0x1c5a4e, 0x2a8d75, 0x4bb77a, 0x9fdc86], PINE = [0x0f2f38, 0x17494a, 0x226b5c, 0x3a9471, 0x7cc48a], PINK = [0x8f3a68, 0xc85788, 0xf087ab, 0xffb3cb, 0xffe3ec], AUTUMN = [0x6b2320, 0xa83c20, 0xdb6a25, 0xf59a35, 0xffd276];
  const trunk = (x, h, w, c = 0x6d3d28) => { for (let j = 0; j < h; j++) { const s = j > h - 4 ? j - h + 4 : 0; P(x - s - 1, h - j, K); P(x + w + s, h - j, K); for (let i = -s; i < w + s; i++) P(x + i, h - j, tone(c, i < 1 ? .16 : i > w - 3 ? -.42 : rnd(x + i, j >> 1) > .68 ? -.26 : 0)); } };

  /* ---------- Les choses de la rue ---------- */
  function cedar(x, t, w = 30, c = PINE) { trunk(x - 2, 12, 5); const n = Math.round(t / 14); for (let i = 0; i < n; i++) { const r = 5 + (w / 2 - 5) * (i + 1) / n, y = t - 8 - i * (t - 18) / n; puff([[x - r * .5, y - 5, r * .62, 5], [x + r * .5, y - 5, r * .62, 5], [x, y, r * .7, 9]], c, { seed: x + i, leaf: .5 }); } }
  function pine(x) { // pin penché, plateaux de verdure
    for (let j = 0; j < 58; j++) { const a = x + Math.round(Math.sin(j / 15) * 7 + j * .1); P(a - 1, j + 1, K); R(0x6d3d28, a, j + 1, 5, 1); P(a, j + 1, 0xa8663e); P(a + 4, j + 1, 0x43231f); P(a + 5, j + 1, K); if (rnd(j, x) > .6) P(a + 2, j + 1, 0x43231f); }
    [[-14, 38, 16, 7], [19, 47, 16, 7], [-4, 60, 21, 8], [9, 72, 14, 7]].forEach(([a, h, r, q], i) => puff([[x + a - r * .5, h, r * .6, q * .8], [x + a + r * .5, h, r * .6, q * .8], [x + a, h + 3, r * .7, q]], PINE, { seed: x + i, leaf: .5 }));
  }
  function sakura(x, z = 1, c = PINK) {
    trunk(x - 3, 38, 7, 0x573036); for (let j = 0; j < 22; j++) { R(K, x - 5 - j, 30 + j, 5, 2); R(0x6b3d40, x - 4 - j, 30 + j, 3, 1); R(K, x + 3 + j, 34 + j, 5, 2); R(0x57303a, x + 4 + j, 34 + j, 3, 1); }
    puff([[x - 25, 50, 17, 13], [x + 26, 54, 18, 14], [x + 3, 48, 17, 11], [x - 14, 66, 19, 14], [x + 16, 71, 19, 14], [x, 80, 15, 11]].map(b => [x + (b[0] - x) * z, b[1], b[2] * z, b[3]]), c, { seed: x, leaf: .46 });
    for (let i = 0; i < 26; i++) P(x - 34 + rnd(i, x) * 74, rnd(i, x + 1) * 38, c[2 + i % 3]);
  }
  function lantern(x, h, w, k, c = 0xe8391c, mark) { // papier plissé, monture noire
    R(K, x + 2, h, w - 4, k); R(K, x, h - 2, w, k - 4); R(K, x + 1, h - 1, w - 2, k - 2);
    for (let j = 2; j < k - 2; j++) for (let i = 1; i < w - 1; i++) { const u = (i - (w - 1) * .42) / (w / 2), v = (j - k / 2) / (k / 2), s = 1 - (u * u + v * v * .5), rib = j % 3 === 1; P(x + i, h - j, night ? blend(blend(c, 0x7a0f1c, clamp(.5 - s)), 0xffe07a, clamp(s * 1.05 - .3) * (rib ? .5 : .86)) : tone(c, s > .82 ? .38 : s < .3 ? -.34 : rib ? -.16 : 0), night ? 1 : 0); }
    if (mark) R(night ? 0x7a0f1c : K, x + (w >> 1) - 1, h - (k >> 1) + 2, 2, 5, night ? 1 : 0);
    R(0xb98a3a, x + 2, h - 1, w - 4, 1); R(0xb98a3a, x + 2, h - k + 2, w - 4, 1); R(K, x + (w >> 1), h + 2, 1, 2); lamp(x + w / 2, h - k / 2, 34, c === 0xe8391c ? [255, 128, 52] : [255, 190, 100], .85);
  }
  function shoji(x, h, w, k, n = 6) { box(0x5a3022, x, h, w, k); for (let j = 1; j < k - 1; j++) for (let i = 1; i < w - 1; i++) if (i % n && (j - 1) % 7) { const g = clamp(1 - Math.abs(i - w * .5) / w - j / k * .3); P(x + i, h - j, night ? blend(0xf08a38, 0xffecae, clamp(g * 1.2 - .1 + (bayer(i, j) - .5) * .25)) : j < 5 ? 0xd9c9ae : 0xfff5e2, night ? 1 : 0); } lamp(x + w / 2, h - k / 2, 38, [255, 176, 92], .8); }
  function pane(x, h, w, k, warm = 1, bars = 0) { // fenêtre vitrée
    box(0xd8c7a4, x, h, w, k); R(K, x + 2, h - 2, w - 4, k - 4);
    for (let j = 2; j < k - 2; j++) for (let i = 2; i < w - 2; i++) { const s = (i + j) % 13; P(x + i, h - j, night ? blend(warm ? 0xffb454 : 0x86d8e8, warm ? 0xffe9a0 : 0xe8fbff, clamp(1.1 - j / k + (bayer(i, j) - .5) * .4)) : s < 3 ? 0xdff3f2 : j < 5 ? 0x5a9bb8 : 0x8fc7d6, night ? 1 : 0); }
    R(K, x + (w >> 1), h - 2, 1, k - 4); if (bars) R(K, x + 2, h - (k >> 1), w - 4, 1); R(0xf7ead0, x + 1, h - k + 1, w - 2, 1); lamp(x + w / 2, h - k / 2, 26, warm ? [255, 180, 92] : [150, 220, 235], .6);
  }
  function noren(x, h, w, k, c, g, ink = 0xfff5eb) { R(0x8c5a34, x - 2, h + 1, w + 4, 1); R(K, x - 2, h, w + 4, 1); const n = Math.round(w / 9), z = w / n; for (let j = 0; j < k; j++) for (let i = 0; i < w; i++) { const u = i % z; if (j > 3 && u < 1) { P(x + i, h - 1 - j, K); continue; } P(x + i, h - 1 - j, tone(c, (u > z - 3 ? -.28 : u < 3 ? .14 : 0) + (j > k - 2 ? -.3 : 0) + (night && j > 1 ? .08 : 0))); } if (g) art(GLYPH[g], x + (w - GLYPH[g][0].length >> 1), h - (k - GLYPH[g].length >> 1) - 1, ink); }
  function flag(x, h, c, ink, list, lite) { const k = list.length * 9 + 5; box(c, x, h, 13, k, lite && night ? 1 : 0); if (!lite) veil(x + 10, h - 1, 2, k - 2, -.22); R(tone(c, .4), x + 1, h - 1, 11, 1, lite && night ? 1 : 0); list.forEach((g, i) => art(GLYPH[g], x + 3, h - 4 - i * 9, ink, lite && night ? 1 : 0)); if (lite) lamp(x + 6, h - k / 2, 32, rgb(c), .8); }
  function auto(x, c) { // distributeur
    box(c, x, 51, 27, 51); R(tone(c, .45), x + 1, 50, 1, 47); R(tone(c, .3), x + 1, 50, 25, 1); R(tone(c, -.35), x + 23, 49, 3, 46); R(K, x + 2, 3, 23, 3);
    box(0xe8f4f2, x + 2, 47, 20, 28, night ? 1 : 0); glow(0xd4e8ea, 0xf4ffff, x + 3, 46, 18, 26);
    for (let q = 0; q < 3; q++) { for (let i = 0; i < 5; i++) { const b = [0xe8391c, 0x1f8a5a, 0xf2a01c, 0x2f6fd6, 0x7a4a2a, 0xf2efe2, 0xd84f8a][(q * 5 + i * 3) % 7], e = night ? 1 : 0, a = x + 4 + i * 3 + (i > 2 ? 1 : 0), t = 45 - q * 9; P(a, t, 0xffffff, e); P(a + 1, t, 0xb8c4c8, e); R(b, a, t - 1, 2, 5, e); P(a, t - 2, tone(b, .5), e); } R(0x7d95a0, x + 3, 39 - q * 9, 18, 1, night ? 1 : 0); R(night ? 0x35e08a : 0x2a8d75, x + 4, 38 - q * 9, 2, 1, night ? 1 : 0); R(night ? 0xff5a3c : 0xb3300a, x + 10, 38 - q * 9, 2, 1, night ? 1 : 0); }
    R(K, x + 23, 40, 2, 7); P(x + 23, 38, night ? 0x35e08a : 0x2a8d75, 1); box(0x2a2436, x + 4, 14, 16, 8); R(0x6a6478, x + 5, 13, 14, 1); lamp(x + 12, 30, 46, [190, 236, 240], .95);
  }
  function bike(x, c) {
    const wheel = (cx, r) => { for (let a = 0; a < 48; a++) { const t = a / 48 * Math.PI * 2; P(Math.round(cx + Math.cos(t) * r), Math.round(9 + Math.sin(t) * r), K); if (a % 6 === 0) for (let i = 1; i < r; i += 2) P(Math.round(cx + Math.cos(t) * i), Math.round(9 + Math.sin(t) * i), 0xa9a9bd); } P(cx, 9, 0xd9dbe8); };
    const line = (a, b, d, e, q) => { const n = Math.max(Math.abs(d - a), Math.abs(e - b)); for (let i = 0; i <= n; i++) { const X = Math.round(a + (d - a) * i / n), Y = Math.round(b + (e - b) * i / n); P(X, Y - 1, K); P(X, Y, q); } };
    wheel(x + 8, 8); wheel(x + 31, 8); line(x + 8, 9, x + 18, 9, c); line(x + 18, 9, x + 14, 21, c); line(x + 8, 9, x + 15, 19, c); line(x + 18, 9, x + 28, 20, c); line(x + 15, 18, x + 28, 21, c); line(x + 31, 9, x + 27, 25, 0xd9dbe8); line(x + 24, 26, x + 28, 26, K); R(K, x + 10, 23, 8, 2); R(0x8c4523, x + 11, 23, 6, 1);
    box(0xdb9a5a, x + 29, 24, 10, 8); for (let i = 0; i < 8; i += 2) R(0x9a5a2c, x + 30 + i, 23, 1, 6); R(0xd8c7a4, x + 2, 19, 11, 1); R(K, x + 2, 18, 11, 1);
  }
  function pot(x, w, k, plant, c = 0xb5583a, up = 0) { const G0 = G; G -= up; puff(plant === 'fleur' ? [[x + w * .5, k + 5, w * .62, 5]] : [[x + w * .25, k + 5, w * .4, 5], [x + w * .75, k + 6, w * .42, 6], [x + w * .5, k + 10, w * .4, 5]], GREEN, { seed: x, leaf: .7 }); if (plant === 'fleur') for (let i = 0; i < w - 1; i++) if (rnd(i, x) > .3) { const h = k + 4 + rnd(i, x + 2) * 5; P(x + i, h, [0xff6f91, 0xffd23f, 0xfff5eb][i % 3]); } box(c, x, k, w, k); R(tone(c, .3), x + 1, k - 1, w - 2, 1); R(tone(c, -.35), x + w - 3, k - 2, 2, k - 3); G = G0; }
  function pole(x) { R(K, x, 126, 6, 126); for (let j = 0; j < 125; j++) { P(x + 1, 125 - j, 0xc4c0c8); P(x + 2, 125 - j, 0x9a98a8); P(x + 3, 125 - j, rnd(j, x) > .8 ? 0x6a687c : 0x84829a); P(x + 4, 125 - j, 0x5a5870); } for (let j = 0; j < 12; j++) R((j >> 1) % 2 ? 0xffc113 : K, x + 1, 26 - j, 4, 1); [[122, 34], [112, 28]].forEach(([h, w]) => { box(0x7a6a72, x + 3 - w / 2, h, w, 4); for (let i = 2; i < w; i += 8) { P(x + 3 - w / 2 + i, h + 1, 0xf2efe2); P(x + 3 - w / 2 + i, h + 2, 0xf2efe2); } }); box(0x9aa2ae, x + 6, 106, 11, 17); R(0xd4dae0, x + 7, 105, 2, 15); R(0x6a7280, x + 13, 105, 3, 15); for (let i = 90; i < 105; i += 4) R(0x7a8290, x + 7, i, 9, 1);
    box(0x6a6478, x - 13, 84, 14, 3); R(night ? 0xfff0b8 : 0xe8e4d8, x - 12, 81, 8, 2, night ? 1 : 0); R(K, x - 12, 79, 8, 1); lamp(x - 8, 78, 62, [255, 214, 140], .9); }
  const wires = (a, b, fall = 0) => [[-11, 124, 13], [2, 124, 11], [13, 124, 14], [-6, 114, 9]].forEach(([o, h, s]) => { for (let i = 0; i <= b - a; i++) { const t = i / (b - a); P(a + 3 + o + i, Math.round(h - fall * t - 4 * s * t * (1 - t)), K); } });
  function toro(x, z = 0) { const c = 0xa2a0b4, s = (a, h, w, k, v = 0) => { box(tone(c, v), x + a, h, w, k); R(tone(c, v + .32), x + a + 1, h - 1, w - 2, 1); R(tone(c, v - .32), x + a + w - 3, h - 2, 2, k - 3); for (let i = 0; i < w * k / 14; i++) P(x + a + 1 + rnd(i, x) * (w - 3), h - 2 - rnd(i, x + 1) * (k - 3), tone(c, v - .22)); }; s(2, 6, 20, 6, -.1); s(6, 26 + z, 12, 20 + z); s(2, 31 + z, 20, 6); s(4, 44 + z, 16, 14, .06); box(night ? 0xffc85a : 0x5a3a30, x + 8, 42 + z, 8, 10, night ? 1 : 0); R(night ? 0xfff0b0 : 0x8a5a3c, x + 10, 40 + z, 4, 6, night ? 1 : 0); s(-1, 49 + z, 26, 6, -.06); s(3, 53 + z, 18, 5); s(8, 58 + z, 8, 6, .1); R(0x4f8a5a, x, 48 + z, 5, 1); P(x + 6, 52 + z, 0x4f8a5a); lamp(x + 12, 37 + z, 44, [255, 170, 80], 1); }
  function chat(x, c = 0xf2a03f) { const d = tone(c, -.3), l = tone(c, .45); R(K, x + 1, 12, 13, 12); R(K, x + 3, 21, 11, 10); [[3, 23], [11, 23]].forEach(([a, h]) => { R(K, x + a, h, 3, 3); P(x + a + 1, h - 1, l); }); R(c, x + 4, 20, 9, 7); R(c, x + 2, 11, 11, 10); R(0xfff5eb, x + 6, 12, 5, 7); R(0xfff5eb, x + 6, 16, 5, 2); P(x + 5, 18, K); P(x + 11, 18, K); P(x + 5, 17, K); P(x + 11, 17, K); P(x + 8, 16, 0xe0688f); [5, 8, 11].forEach(a => P(x + a, 20, d)); R(d, x + 11, 9, 2, 1); R(d, x + 11, 6, 2, 1); R(K, x + 14, 5, 5, 4); R(c, x + 14, 4, 4, 2); R(l, x + 3, 11, 2, 1); }
  function crate(x, c, fruit) { fruit.forEach((f, i) => { for (let a = 0; a < 4; a++) { const X = x + 2 + a * 4 + (i ? 2 : 0), h = 13 + i * 3; if (i && a > 2) return; R(K, X, h + 1, 4, 4); R(f, X, h, 3, 3); P(X, h, tone(f, .55)); } }); box(c, x, 11, 19, 11); R(tone(c, .25), x + 1, 10, 17, 1); R(tone(c, -.4), x + 1, 6, 17, 1); R(tone(c, -.2), x + 1, 3, 17, 2); }
  function clim(x, h) { box(0xd6d2cc, x, h, 19, 13); R(0xfffaf0, x + 1, h - 1, 17, 1); R(0x9a96a0, x + 13, h - 2, 5, 10); for (let i = 0; i < 4; i++) R(0x6a6678, x + 14, h - 3 - i * 2, 3, 1); for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const d = i * i + j * j; if (d < 21) P(x + 7 + i, h - 6 + j, d > 13 ? 0x4a465a : (i * j + 9) % 3 ? 0x77738a : 0xa5a2b4); } R(K, x + 1, h - 13, 3, 3); R(K, x + 15, h - 13, 3, 3); }
  function rail(x, w, h = 16) { for (let i = 0; i < w; i += 9) { R(K, x + i, h + 2, 4, h + 2); R(0x9a6238, x + i + 1, h + 1, 2, h + 1); } [h - 2, h - 9].forEach(y => { R(K, x - 1, y + 1, w + 2, 4); R(0xb87a46, x, y, w, 1); R(0x7a4828, x, y - 1, w, 1); }); }
  const grass = (x, w, t = 5) => { for (let i = 0; i < w; i++) { const n = 1 + rnd(x + i, 5) * t | 0; for (let j = 0; j < n; j++) P(x + i, j + 1, GREEN[j === n - 1 ? 3 + (i & 1) : 1 + (i + j) % 2]); } };

  /* ---------- Les maisons ---------- */
  function ferme(x) { // chaume épais, galerie de bois, papier éclairé
    const w = 112; plaster(x + 10, 42, w - 20, 38, 0xf2e4c6); R(K, x + 9, 42, 1, 42); R(K, x + w - 10, 42, 1, 42); wood(x + 10, 13, w - 20, 13, 0x8a5232); [12, 44, 72, 97].forEach(a => { R(K, x + a - 1, 42, 5, 40); R(0x7a4630, x + a, 42, 3, 40); R(0xa8663e, x + a, 42, 1, 40); });
    shoji(x + 17, 36, 26, 28); shoji(x + 48, 36, 23, 28); box(0x5a3022, x + 77, 38, 19, 32); wood(x + 78, 37, 17, 30, 0x8c5434, 0, 4); noren(x + 78, 38, 17, 12, 0x2b4a86);
    R(K, x + 6, 9, w - 12, 4); R(0xc78a52, x + 7, 8, w - 14, 1); R(0x935c38, x + 7, 7, w - 14, 1); for (let i = 12; i < w - 10; i += 16) R(K, x + i, 5, 3, 5);
    for (let j = 0; j < 46; j++) { const s = Math.round(4 + (45 - j) * .62 + (j < 6 ? (6 - j) * 1.2 : 0)), a = x + s - 4, n = w - 2 * s + 8; P(a - 1, 84 - j, K); P(a + n, 84 - j, K); for (let i = 0; i < n; i++) { const g = rnd(a + i >> 0, (j + rnd(a + i, 9) * 9) / 7 | 0), v = (j % 11 === 10 ? -.34 : 0) + (g > .72 ? .2 : g < .24 ? -.24 : 0) - i / n * .22 + .1 - j / 46 * .12; P(a + i, 84 - j, tone(j > 41 ? 0x8a6238 : 0xc39a5c, v)); } }
    R(K, x, 38, w + 1, 1); veil(x + 10, 37, w - 20, 5, -.42); veil(x + 10, 32, w - 20, 2, -.25, 1); box(0x6d4a34, x + 32, 89, 48, 7); R(0xb98a5a, x + 33, 88, 46, 1); for (let i = 0; i < 5; i++) { R(K, x + 34 + i * 10, 91, 5, 10); R(0x8c5e3c, x + 35 + i * 10, 90, 3, 8); } puff([[x + 26, 63, 9, 3], [x + 90, 54, 8, 3]], GREEN, { edge: null, leaf: .8 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { R(0xe8711c, x + 46 + i * 7 | 0, 35 - j * 4, 3, 3); P(x + 46 + i * 7, 35 - j * 4, 0xffb45a); }
    lantern(x + 97, 34, 11, 15, 0xf0b04a);
  }
  function bain(x) { // les bains : deux étages de bois et de tuiles
    const w = 104; wood(x + 8, 46, w - 16, 46, 0x7a4a36, 0, 6); R(K, x + 7, 46, 1, 46); R(K, x + w - 8, 46, 1, 46); for (let j = 0; j < 12; j++) for (let i = 0; i < w - 16; i++) P(x + 8 + i, 12 - j, tone(0x8a8aa2, (j % 6 === 5 || (i + (j / 6 | 0) * 6) % 13 === 0 ? -.45 : (rnd((i + (j / 6 | 0) * 6) / 13 | 0, j / 6 | 0) - .5) * .3)));
    plaster(x + 24, 78, w - 48, 22, 0xf2e2c8); R(K, x + 23, 78, 1, 22); R(K, x + w - 24, 78, 1, 22); shoji(x + 29, 74, 21, 16); shoji(x + 54, 74, 21, 16); roof(x + 14, 92, w - 28, 14, 0x3f5f78, 1.1); R(K, x + 22, 59, w - 44, 1); roof(x, 57, w, 12, 0x3f5f78, 1.3);
    shoji(x + 12, 36, 20, 21, 5); shoji(x + w - 32, 36, 20, 21, 5); box(0x2c1a28, x + 37, 40, 30, 40); glow(0x5a3a3a, 0xffc468, x + 39, 38, 26, 36); wood(x + 39, 12, 26, 11, 0x9a6238, 1, 4); noren(x + 37, 41, 30, 19, 0x24508e, 'yu'); lamp(x + 52, 18, 40, [255, 178, 92], 1);
    lantern(x + 33, 32, 9, 13, 0xe8391c); lantern(x + 62, 32, 9, 13, 0xe8391c); R(K, x + 88, 118, 11, 60); brick(x + 89, 117, 9, 58, 0xb0604a); box(0x6a6478, x + 86, 120, 15, 5); roof(x, 57, w, 12, 0x3f5f78, 1.3);
    if (!night) puff([[x + 98, 128, 6, 4]], [0xd8e4ea, 0xffffff], { edge: null });
  }
  function ramen(x) {
    const w = 82; wood(x, 48, w, 48, 0x8a4a30); wood(x + 4, 88, w - 8, 34, 0x74463a, 1, 4); R(K, x - 1, 48, 1, 48); R(K, x + w, 48, 1, 48); R(K, x + 3, 88, 1, 34); R(K, x + w - 4, 88, 1, 34); R(K, x + 3, 89, w - 6, 1);
    [12, 44].forEach(a => { pane(x + a, 81, 24, 18, 1, 1); R(K, x + a - 2, 64, 28, 2); for (let i = 0; i < 28; i += 4) R(K, x + a - 2 + i, 69, 1, 5); R(0x9a6238, x + a - 2, 69, 28, 1); }); box(0x5a4a5c, x + 1, 95, w - 2, 7); R(0x8f7c92, x + 2, 94, w - 4, 1);
    roof(x - 3, 61, w + 6, 8, 0x4a4a6e, .6); R(K, x + 5, 47, w - 10, 47);
    glow(0xcfa06a, 0xffc764, x + 6, 46, 40, 34); for (let i = 0; i < 40; i++) for (let j = 0; j < 34; j++) if (night && bayer(i, j) > .35 + (1 - j / 34)) P(x + 6 + i, 46 - j, 0xf0983f, 1); // la salle
    R(night ? 0xa8521f : 0x8a5232, x + 6, 33, 40, 2, night ? 1 : 0); [0, 1, 2, 3, 4].forEach(i => { R([0xe8391c, 0xfff5eb, 0x2a8d75, 0xf2efe2, 0x2f4f8a][i], x + 9 + i * 7, 38, 4, 5, night ? 1 : 0); }); R(K, x + 13, 28, 9, 8); R(K, x + 15, 32, 5, 5); R(0xf2b88a, x + 16, 31, 3, 3); R(0xfff5eb, x + 15, 34, 5, 2); R(0xfff5eb, x + 14, 27, 7, 7); // le cuisinier
    wood(x + 6, 19, 40, 19, 0x9a5a34, 1, 5); R(0xe2a964, x + 5, 21, 42, 2); R(K, x + 5, 19, 42, 1); [10, 23, 36].forEach(a => { box(0xb8342a, x + a, 12, 9, 4); R(K, x + a + 3, 8, 3, 8); });
    box(0x5a3022, x + 50, 46, 27, 46); glow(0xe8cfa0, 0xffdf94, x + 52, 44, 23, 42); for (let i = 1; i < 4; i++) R(0x7a4630, x + 51 + i * 6, 45, 1, 43); [36, 26, 16].forEach(h => R(0x7a4630, x + 51, h, 25, 1)); wood(x + 52, 13, 23, 11, 0x8c5434);
    noren(x + 6, 47, 41, 12, 0xc8321c); noren(x + 51, 47, 25, 14, 0x2b4a86); lamp(x + 26, 26, 52, [255, 170, 78], 1.1); lamp(x + 63, 20, 40, [255, 190, 104], .9);
    flag(x + w - 11, 97, 0xf6e6c4, 0xb3281a, ['ra', 'bar', 'me', 'n'], 1); lantern(x - 5, 46, 13, 19, 0xe8391c, 1); lantern(x + 41, 38, 11, 16, 0xe8391c, 1); lantern(x + w - 6, 46, 13, 19, 0xe8391c, 1);
  }
  function konbini(x) {
    const w = 90; plaster(x, 62, w, 62, 0xe6e2ea); R(K, x - 1, 62, 1, 62); R(K, x + w, 62, 1, 62); box(0xf6f2ee, x - 2, 64, w + 4, 17, night ? 1 : 0); const e = night ? 1 : 0; R(0x7a3bd6, x - 1, 62, w + 2, 4, e); R(0xff8fb1, x - 1, 56, w + 2, 2, e); R(0x7a3bd6, x - 1, 53, w + 2, 3, e); R(0xb48cf2, x - 1, 62, w + 2, 1, e); // enseigne inventée : une tasse
    R(0xfff5eb, x + 38, 63, 15, 14, e); R(K, x + 41, 59, 8, 6); R(0xff4c02, x + 42, 58, 6, 4, e); R(K, x + 49, 58, 2, 1); R(K, x + 50, 57, 1, 3); R(K, x + 49, 55, 2, 1); P(x + 43, 61, K); P(x + 46, 61, K); lamp(x + 45, 56, 40, [220, 190, 255], .6);
    R(K, x + 3, 45, 56, 41); glow(0xbcdbe0, 0xf4fbea, x + 4, 44, 54, 39);
    for (let q = 0; q < 3; q++) for (let i = 0; i < 13; i++) { const c = [0xe8391c, 0x2f6fd6, 0x38b07c, 0xffc113, 0xff8fb1, 0xfff5eb, 0x8a4fd0, 0xf27a1c][rnd(i, q + 40) * 8 | 0], k = 4 + rnd(i, q) * 4 | 0; R(c, x + 6 + i * 4, 25 - q * 9 + 8, 3, k > 6 ? 6 : k, e); R(night ? tone(c, .45) : tone(c, .25), x + 6 + i * 4, 33 - q * 9, 1, 3, e); } [27, 18, 9].forEach(h => R(night ? 0x93a4ae : 0x6a7a88, x + 4, h, 54, 1, e)); [15, 32, 49].forEach(a => R(0xffffff, x + a - 4, 43, 9, 2, e)); [21, 40].forEach(a => R(K, x + a, 45, 1, 41)); // rayons
    if (!night) for (let i = 0; i < 26; i++) { P(x + 10 + i / 2, 42 - i, 0xe9f7f5); P(x + 12 + i / 2, 42 - i, 0xe9f7f5); P(x + 45 + i / 3, 42 - i, 0xe9f7f5); }
    R(K, x + 62, 45, 25, 45); glow(0xa9d3da, 0xe6f7ee, x + 63, 44, 11, 43); glow(0xa9d3da, 0xe6f7ee, x + 75, 44, 11, 43); R(night ? 0xb8d8d8 : 0x8fbfc9, x + 63, 22, 23, 1, e); box(0xe8391c, x + 65, 32, 7, 7); R(0xfff5eb, x + 67, 30, 3, 3); R(0x9aa2ae, x + 73, 26, 1, 9); R(0x9aa2ae, x + 76, 26, 1, 9);
    lamp(x + 31, 24, 58, [214, 240, 226], 1.1); lamp(x + 74, 20, 44, [214, 240, 226], 1); box(0x8a8aa2, x + 8, 72, 24, 8); R(0xb8b8cc, x + 9, 71, 22, 1); clim(x + 56, 78); R(K, x + 80, 84, 1, 20); R(K, x + 76, 82, 9, 1); R(K, x + 77, 78, 7, 1);
    box(0x4f8f6a, x + 50, 17, 10, 17); R(0x8fd0a0, x + 51, 16, 8, 1); R(K, x + 52, 12, 6, 2); box(0x4a78b8, x + 40, 17, 10, 17); R(0x90b8e8, x + 41, 16, 8, 1); R(K, x + 42, 12, 6, 2);
  }
  function disques(x) { // disquaire de brique, vinyles en vitrine
    const w = 82, e = night ? 1 : 0; brick(x, 96, w, 96, 0xa5524a); R(K, x - 1, 97, 1, 97); R(K, x + w, 97, 1, 97); box(0xd8c7a4, x - 2, 100, w + 4, 6); R(0xfff5eb, x - 1, 99, w + 2, 1); [9, 48].forEach(a => pane(x + a, 88, 25, 24, 1, 1)); [[12, 69], [51, 69]].forEach(([a, h]) => { for (let i = 0; i < 18; i++) { const n = rnd(i, a) * 5 | 0; for (let j = 0; j < n; j++) P(x + a + i, h - 5 + j, [0x2a8d75, 0x4bb77a, 0xff6f91][(i + j) % 3]); } box(0x8a5232, x + a - 1, h - 4, 20, 5); });
    R(K, x + 3, 50, w - 6, 50); wood(x + 4, 49, w - 8, 49, 0x24505c); R(K, x + 6, 40, 45, 32); glow(0x7aa3ab, 0xffd488, x + 7, 39, 43, 30);
    [[18, 27, 9], [38, 27, 9]].forEach(([a, h, r], k) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.sqrt(i * i + j * j); if (d <= r + .3) P(x + a + i, h + j, d < 1 ? 0xfff5eb : d < 3.6 ? [0xe8391c, 0x19a8d8][k] : (Math.abs(i - j) < 2 || Math.abs(i - j) > 40) ? 0x8a86a0 : (d | 0) % 2 ? 0x3a3048 : 0x1c1428, e); } });
    [8, 15, 22, 29, 36, 43].forEach((a, i) => { box([0xffc113, 0x38b07c, 0xff8fb1, 0x2f6fd6, 0xf27a1c, 0xfff5eb][i], x + a, 17, 7, 8, e); }); R(0x9a6238, x + 5, 8, 47, 2); R(K, x + 5, 6, 47, 1);
    box(0x18363e, x + 54, 42, 22, 42); glow(0x86b4ba, 0xffdc98, x + 57, 39, 16, 22); R(K, x + 57, 28, 16, 1); wood(x + 57, 15, 16, 12, 0x2f6a74); R(0xffc113, x + 71, 22, 1, 5); box(0xfff5eb, x + 60, 36, 10, 6, e); R(0xb3281a, x + 62, 34, 6, 2, e);
    for (let j = 0; j < 11; j++) for (let i = -3; i < w + 3; i++) { const s = (i + 90) / 7 | 0, v = j > 8 && ((i + 90) % 7 === 0 || (i + 90) % 7 === 6); if (!v) P(x + i, 55 - j, j === 0 || j === 10 ? K : tone(s % 2 ? 0xf7ead0 : 0x1f8a8a, .16 - j * .05)); } veil(x + 4, 44, w - 8, 3, -.45); lamp(x + 28, 24, 54, [255, 186, 96], 1.1); lamp(x + 64, 24, 36, [255, 190, 104], .8);
    flag(x + 35, 103, 0x19a8c8, 0xf4ffff, ['re', 'ko', 'bar', 'do'], 1);
  }
  function torii(x) {
    const c = 0xe2441c, pil = (a, h, w) => { R(K, x + a - 1, h, w + 2, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P(x + a + i, h - j, tone(c, i < 1 ? .1 : i < 3 ? .34 : i > w - 3 ? -.5 : i > w - 5 ? -.26 : rnd(i, j / 9 | 0) > .8 ? -.12 : 0)); box(0x2b2436, x + a - 2, 10, w + 4, 10); R(0x5a5068, x + a, 9, 3, 7); };
    pil(12, 78, 10); pil(70, 78, 10); const bar = (a, h, w, k, d) => { box(d, x + a, h, w, k); R(tone(d, .36), x + a + 1, h - 1, w - 2, 1); R(tone(d, -.35), x + a + 1, h - k + 3, w - 2, 2); };
    bar(4, 66, 84, 9, c); [8, 25, 65, 82].forEach(a => { R(K, x + a, 65, 1, 8); }); box(c, x + 40, 78, 12, 13); box(0x24202e, x + 37, 80, 18, 18); box(0xffd06a, x + 38, 79, 16, 16); R(0x24508e, x + 40, 77, 12, 12); [[0, 8], [4, 8], [2, 5], [2, 2]].forEach(([a, h], i) => R(0xffe9a8, x + 42 + a, 66 + h, i > 1 ? 5 : 3, 1));
    for (let i = -6; i < 98; i++) { const u = Math.abs(i - 46) / 52, y = Math.round(84 + u * u * u * 7); for (let j = 0; j < 8; j++) P(x + i, y - j, j === 7 ? K : tone(c, j < 2 ? -.4 : j === 2 ? .3 : 0)); for (let j = 0; j < 6; j++) P(x + i, y + 6 - j, j === 0 ? K : tone(0x3a3450, j === 1 ? .4 : j > 4 ? -.4 : 0)); } [-7, 98].forEach(a => R(K, x + a, 97, 1, 13));
    for (let i = 0; i < 48; i++) { const y = Math.round(56 - 4 * 6 * (i / 47) * (1 - i / 47)); P(x + 22 + i, y + 1, K); P(x + 22 + i, y, i % 4 < 2 ? 0xf2d79a : 0xb58a4a); P(x + 22 + i, y - 1, i % 4 < 2 ? 0xb58a4a : 0xd8b468); P(x + 22 + i, y - 2, K); } [8, 19, 28, 39].forEach(i => { const y = Math.round(53 - 4 * 6 * (i / 47) * (1 - i / 47)); [[0, 3], [2, 3], [0, 3]].forEach(([d], j) => { R(0xfffaf0, x + 21 + i + (j % 2 ? 2 : 0), y - j * 3, 4, 3); R(0xcfc6d6, x + 24 + i + (j % 2 ? 2 : 0), y - j * 3, 1, 3); }); });
  }
  function temple(x) {
    const w = 104; for (let j = 0; j < 3; j++) { box(0x9a98ae, x + j * 4, 5 + j * 5, w - j * 8, 6); R(0xd0cede, x + 1 + j * 4, 4 + j * 5, w - 2 - j * 8, 1); for (let i = 9; i < w - j * 8; i += 17) R(0x6a687e, x + i + j * 7, 3 + j * 5, 1, 3); }
    wood(x + 14, 55, w - 28, 40, 0x7a3428, 0, 6); shoji(x + 34, 48, 36, 33, 7); [14, 30, 70, 86].forEach(a => { R(K, x + a - 1, 56, 6, 41); R(0xd8431f, x + a, 56, 4, 41); R(0xff8a4a, x + a, 56, 1, 41); R(0x8f2418, x + a + 3, 56, 1, 41); }); R(K, x + 12, 57, w - 24, 6); R(0xd8431f, x + 13, 56, w - 26, 3); for (let i = 0; i < 9; i++) R(0xffc113, x + 17 + i * 9, 55, 3, 1);
    R(K, x + 10, 24, w - 20, 1); R(0xd8431f, x + 10, 23, w - 20, 2); for (let i = 12; i < w - 12; i += 6) if (i < 32 || i > 70) R(0xd8431f, x + i, 23, 2, 8); box(0x6a3a28, x + 41, 25, 22, 10); for (let i = 0; i < 9; i++) R(0xb87a46, x + 43 + i * 2, 24, 1, 5);
    roof(x - 6, 78, w + 12, 18, 0x3c5a5e, 1.5); [-9, w + 5].forEach((a, i) => { R(K, x + a, 66, 5, 5); R(0x587e80, x + a + 1, 65, 3, 3); }); lantern(x + 20, 50, 13, 18, 0xf6e2b4, 1); lantern(x + 71, 50, 13, 18, 0xf6e2b4, 1); R(0xd8b468, x + 51, 56, 3, 26); R(0x9a6a34, x + 53, 56, 1, 26); box(0xffc113, x + 48, 58, 9, 8); lamp(x + 52, 30, 60, [255, 180, 92], 1);
  }
  function chochin(x, w) { // rang de lanternes de fête sur son cadre
    [0, w - 4].forEach(a => { R(K, x + a, 70, 5, 70); R(0x9a5a34, x + a + 1, 69, 3, 69); R(0xd08a50, x + a + 1, 69, 1, 69); }); [68, 48].forEach(h => { box(0x9a5a34, x - 3, h + 3, w + 7, 4); }); for (let q = 0; q < 2; q++) for (let i = 0; i < (w - 6) / 13 | 0; i++) lantern(x + 5 + i * 13, 64 - q * 20, 11, 15, (i + q) % 2 ? 0xe8391c : 0xf6e2b4, 1);
  }

  /* ---------- Les trois quartiers, l'un après l'autre ---------- */
  const TOWN = 402, SHRINE = 733;
  function ground() {
    for (let x = 0; x < W; x++) for (let y = 0; y < DOWN; y++) {
      const zone = x < TOWN ? 0 : x < SHRINE ? 1 : 2, n = rnd(x, y + 300), h = -y; let c;
      if (zone === 0) { // chemin de terre, talus, rizière
        if (y < 11) c = tone(0xb8905e, y === 0 ? -.5 : (n > .9 ? -.22 : n < .07 ? .22 : 0) + (rnd(x / 7 | 0, y >> 1) - .5) * .2);
        else if (y < 16) c = GREEN[y === 11 ? 4 : y === 15 ? 0 : 1 + (rnd(x, y) * 3 | 0)];
        else { const row = (y - 16) % 12, stalk = (x + (y / 12 | 0) * 5) % 11; c = tone(0x3f7f92, (rnd(x / 9 | 0, y) > .7 ? .16 : 0) - (y - 16) / 240); if (row > 3 && row < 10 && (stalk === 5 || stalk === 4 && row < 7 || stalk === 6 && row < 6)) c = GREEN[row < 6 ? 4 : 2]; }
      } else {
        const st = zone === 2, z = st ? 17 : 12, r = y / (st ? 6 : 5) | 0, u = x + (r & 1) * (z >> 1);
        if (y < 11) c = tone(st ? 0xa49cb0 : 0xb0a6a8, y === 0 ? -.55 : u % z === 0 || y % (st ? 6 : 5) === 0 ? -.36 : (rnd(u / z | 0, r) - .5) * .3 + (n > .95 ? -.15 : 0));
        else if (y < 15) c = tone(0xc6bfc4, y === 11 ? .4 : y === 14 ? -.7 : x % 26 === 0 ? -.5 : -.12);
        else if (st) { const R2 = (y - 15) / 9 | 0, U = x + R2 * 11; c = tone(0x77708c, U % 23 === 0 || (y - 15) % 9 === 0 ? -.45 : (y - 15) % 9 === 1 ? .16 : (rnd(U / 23 | 0, R2) - .5) * .26 + (n > .93 ? .1 : 0)); }
        else { c = tone(0x5a5672, (n > .88 ? .13 : n < .13 ? -.16 : 0) - (y - 15) / 420); if (y > 104 && y < 110 && x % 46 < 27) c = tone(0xe8e2d4, n > .8 ? -.3 : 0); }
      }
      if (y > 10 && (x > TOWN - 5 && x < TOWN + 1 || x > SHRINE - 4 && x < SHRINE + 2)) { const a = x - (x < SHRINE - 9 ? TOWN - 4 : SHRINE - 3); c = tone(0x9c98ac, a === 0 || a === 4 ? -.75 : a === 1 ? .3 : (y - 11) % 13 === 0 ? -.5 : -.1); }
      P(x, h, c);
    }
    for (let i = 0; i < 150; i++) P(SHRINE + 6 + rnd(i, 61) * 270, -1 - rnd(i, 62) * 24, PINK[2 + i % 3]); // pétales
    for (let i = 0; i < 90; i++) { const x = rnd(i, 71) * TOWN; R(GREEN[2 + i % 3], x, 0, 1, 1); }
  }
  // Lumière : ambiance froide la nuit, lampes chaudes par paliers tramés ; puis le reflet sur le sol mouillé.
  function bake(wet, soft) {
    const c = board(W, H), im = new ImageData(W, H), d = new Uint32Array(im.data.buffer), F = new Float32Array(W * H * 3), L = new Float32Array(W * H * 3);
    lamps.forEach(([lx, ly, r, k, f]) => { for (let y = Math.max(0, ly - r | 0); y < Math.min(H, ly + r); y++) for (let x = Math.max(0, lx - r | 0); x < Math.min(W, lx + r); x++) { const g = Math.hypot(x - lx, (y - ly) * (y > G ? 1.5 : 1)) / r; if (g >= 1) continue; const v = (1 - g) ** 1.5 * f, q = (y * W + x) * 3; L[q] += v * k[0] / 255; L[q + 1] += v * k[1] / 255; L[q + 2] += v * k[2] / 255; } });
    for (let q = 0; q < W * H; q++) {
      if (!on[q]) continue; const x = q % W, y = q / W | 0, a = rgb(col[q]);
      if (night && !lit[q]) { const t = clamp((x - TOWN + 30) / 60), u = clamp((x - SHRINE + 30) / 60), am = soft || mix(mix([.30, .46, .56], [.36, .36, .62], t), [.46, .32, .54], u); for (let i = 0; i < 3; i++) { const l = Math.floor(L[q * 3 + i] * 5 + bayer(x, y) * .9) / 5; a[i] = a[i] * (am[i] + Math.min(1.15, l * .95)); } }
      for (let i = 0; i < 3; i++) F[q * 3 + i] = a[i];
    }
    if (wet) for (let y = G + 1; y < Math.min(H, G + 72); y++) for (let x = 0; x < W; x++) {
      const g = y - G, water = x < TOWN && g > 15, road = g > 14; let k = (night ? (road ? .55 : .34) : water ? .5 : road ? .1 : 0) * clamp(1.15 - g / 72); if (!k) continue;
      if (rnd(x / 5 | 0, y >> (water ? 0 : 1)) > .74) k *= .35;
      const sx = clamp(x + (rnd(3, y) * 3 | 0) - 1, 0, W - 1), sy = G - Math.round((g - (road ? 13 : 0)) * (night ? 2.1 : 1.5)) - 1; if (sy < 0) continue;
      const s = sy * W + sx, q = y * W + x; for (let i = 0; i < 3; i++) { const v = on[s] ? F[s * 3 + i] : night ? [60, 78, 120][i] : [210, 228, 232][i]; F[q * 3 + i] = night ? F[q * 3 + i] * (1 - k * .4) + v * k * (lit[s] ? 1.15 : .7) : F[q * 3 + i] * (1 - k) + v * k; }
    }
    for (let q = 0; q < W * H; q++) if (on[q]) d[q] = pack([0, 1, 2].map(i => Math.min(255, F[q * 3 + i]) | 0));
    c.getContext('2d').putImageData(im, 0, 0); return c;
  }
  function glows() { const c = board(W, H), im = new ImageData(W, H), d = new Uint32Array(im.data.buffer); for (let q = 0; q < W * H; q++) if (lit[q]) d[q] = pack(rgb(col[q])); c.getContext('2d').putImageData(im, 0, 0); return c; }

  function street() {
    open(WS, UP, DOWN); ground();
    // La campagne
    cedar(14, 86, 34); cedar(36, 66, 28); ferme(44); grass(0, 50); lantern(158, 30, 11, 15, 0xf0b04a); R(K, 163, 36, 1, 6); pole(186); cedar(180, 92, 36); cedar(200, 70, 30); toro(208, -6); grass(166, 40);
    rail(234, 40, 14); puff([[240, 6, 9, 7], [256, 5, 10, 6], [268, 7, 8, 8]], GREEN, { seed: 5, leaf: .6 }); for (let i = 0; i < 16; i++) P(234 + rnd(i, 8) * 40, 4 + rnd(i, 9) * 10, [0xff6f91, 0xffd23f, 0xfff5eb][i % 3]);
    bain(280); pot(276, 12, 9, 'fleur', 0x3f6f9a); chat(260); grass(226, 48, 4); pot(383, 11, 9);
    // La ville
    ramen(412); wires(395, 655); wires(655, 742, 20); wires(186, 395); wires(-20, 186); pole(395); auto(502, 0xd8341f); auto(530, 0x2766c8); pot(495, 9, 7); konbini(562); bike(618, 0x19a8b8); pole(655); disques(664); crate(668, 0xb87a46, [0xf27a1c, 0xe8391c]); pot(738, 12, 9, 'fleur', 0x3f6f9a); chat(716, 0x8f8aa6);
    // Le sanctuaire
    sakura(768, 1); temple(894); sakura(1004, 1, PINK); torii(785); lamp(831, 14, 70, [255, 150, 84], .75); chochin(741, 0 + 18); lantern(747, 62, 9, 13, 0xf6e2b4); lantern(747, 43, 9, 13, 0xe8391c); toro(884, 4); grass(765, 16, 3);
    return bake(true);
  }

  /* ---------- Les plans plus lointains, sans contour noir ---------- */
  function roofs() {
    open(WM, 128); const e = night ? 1 : 0, hill = (cx, r, t, ramp, s) => puff(Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return [cx + u * r, t * (1 - u * u) * .8, r * .3, t * .36]; }), ramp, { edge: null, seed: s, leaf: .55 });
    const house = (x, b, w, k, c, rc) => { R(c, x, b + k, w, k + b); R(tone(c, -.25), x + w - 4, b + k, 4, k + b); for (let j = 0; j < 9; j++) { const s = Math.round((8 - j) * 1.1); for (let i = -3 + s; i < w + 3 - s; i++) P(x + i, b + k + 9 - j, tone(rc, (j % 3 === 2 ? -.25 : 0) + ((x + i) % 4 === 0 ? -.18 : .06))); } for (let i = 4; i < w - 5; i += 9) { R(night ? 0xffce7a : 0xdfeef0, x + i, b + k - 4, 5, 5, e); R(tone(c, -.4), x + i + 2, b + k - 4, 1, 5); } };
    const block = (x, w, k, c, s) => { R(c, x, k, w, k); R(tone(c, .22), x, k, 2, k); R(tone(c, -.24), x + w - 5, k, 5, k); R(tone(c, .3), x - 1, k + 1, w + 2, 2); for (let h = k - 6, q = 0; h > 5; h -= 9, q++) for (let i = 4; i < w - 7; i += 8) { const v = rnd(i + s, q); R(night ? (v > .42 ? (v > .85 ? 0xbfeaf0 : 0xffce7a) : tone(c, -.35)) : v > .8 ? 0xfaf4e2 : tone(c, -.3), x + i, h, 5, 5, night && v > .42 ? 1 : 0); if (v > .7) R(tone(c, .2), x + i - 1, h - 5, 7, 2); } if (s % 2) { R(tone(c, -.35), x + 5, k + 14, 12, 9); R(tone(c, .1), x + 5, k + 14, 3, 9); R(tone(c, -.5), x + 6, k + 5, 1, 4); R(tone(c, -.5), x + 15, k + 5, 1, 4); } else { R(tone(c, -.5), x + w - 9, k + 18, 1, 17); R(tone(c, -.5), x + w - 13, k + 15, 9, 1); R(tone(c, -.5), x + w - 12, k + 11, 7, 1); } };
    const FAR = [0x2f6a70, 0x3f8580, 0x55a08c, 0x76b99a, 0xa6d4ab];
    hill(30, 70, 62, FAR, 3); hill(130, 80, 48, FAR, 4); house(60, 14, 34, 15, 0xe8d8b8, 0x57708a); house(112, 6, 30, 14, 0xe0ceb0, 0x8a7050); [24, 36, 100, 152, 164].forEach((x, i) => puff([[x, 26, 9, 15], [x, 40, 6, 12]], FAR, { edge: null, seed: i, leaf: .5 })); house(172, 8, 32, 18, 0xe8d8b8, 0x57708a);
    [[208, 38, 58, 0x8f86b8], [240, 30, 84, 0x7a7ab4], [268, 42, 52, 0xb08ab0], [306, 32, 94, 0x8488c0], [334, 38, 64, 0xa88cba], [368, 30, 82, 0x7a7ab4], [396, 40, 56, 0xb890b0]].forEach(([x, w, k, c], i) => block(x, w, k, c, i));
    [[250, 50, 0xe05a6a], [345, 40, 0x35a8b8], [402, 36, 0xf0a040]].forEach(([x, h, c]) => { R(c, x, h, 9, 26, e); for (let i = 0; i < 3; i++) { R(0xfff5eb, x + 2, h - 3 - i * 8, 5, 1, e); R(0xfff5eb, x + 4, h - 3 - i * 8, 1, 5, e); } });
    const RED = [0x6a2a58, 0x94406a, 0xb85c80, 0xd88aa0, 0xf2b8bc], DK = [0x3a3a68, 0x4c4c7c, 0x646492, 0x8484aa, 0xa8a8c2]; [446, 478, 512, 600, 634, 660].forEach((x, i) => puff([[x - 13, 26, 17, 18], [x + 12, 30, 17, 18], [x, 46 + i % 3 * 6, 17, 16]], i % 2 ? DK : RED, { edge: null, seed: i + 20, leaf: .5 }));
    for (let i = 0; i < 5; i++) { const w = 54 - i * 7, y = 14 + i * 17, x = 560 - w / 2; R(0xc05a50, x + 8, y + 9, w - 16, 11); R(0x8a3a48, x + w - 13, y + 9, 5, 11); for (let j = 12; j < w - 14; j += 7) R(night ? 0xffd27a : 0xf6e2c4, x + j, y + 6, 4, 6, e); for (let j = 0; j < 7; j++) { const s = Math.round((6 - j) * 1.7); for (let q = s; q < w - s; q++) P(x + q, y + 16 - j, tone(0x4c5a80, (j % 3 === 2 ? -.25 : 0) + (q % 4 ? .08 : -.15))); } P(x - 1, y + 11, 0x4c5a80); P(x + w, y + 11, 0x4c5a80); } R(0xd8b060, 559, 121, 2, 20); [113, 117].forEach(h => R(0xd8b060, 557, h, 6, 1));
    return [bake(false), glows()];
  }
  function horizon() {
    open(WF, 128); const e = night ? 1 : 0, fx = 112, S = [0x4f6f9a, 0x6484ac, 0x7f9cbe, 0x9db6cf];
    for (let y = 0; y < 100; y++) { const w = 10 + y * 1.05 + (y > 38 ? (y - 38) ** 1.35 * .5 : 0); for (let x = -w | 0; x <= w; x++) { const u = x / w, r = rnd((x + y * u * .3) / 5 | 0, 7), snow = y < 26 + Math.abs((x + 240) % 34 - 17) * .8 + Math.abs((x * 1.3 + 207) % 19 - 9.5) * .9 - 6 + r * 5, k = clamp(Math.round(2.4 - u * 1.5 + (r - .5) * 1.6 + (bayer(x + 200, y) - .5) * .5), 0, 3); P(fx + x, 104 - y, snow ? [0xa9bdd8, 0xcfdcea, 0xf4f8fa, 0xffffff][k] : S[k]); } }
    for (let i = 0; i < 26; i++) { const x = i * 17 + 3, w = 12 + rnd(i, 2) * 9 | 0, k = 14 + rnd(i, 3) * 26 | 0; R(0x7d8cb4, x, k, w, k); R(0xa0acca, x, k, 2, k); for (let h = k - 3; h > 3; h -= 5) for (let j = 3; j < w - 2; j += 4) if (rnd(i * 9 + j, h) > .45) R(night ? 0xffdc94 : 0xc6d2e2, x + j, h, 2, 2, e); }
    const tx = 338, c = 0xd8563c, l = 0xf2e8dc; for (let y = 0; y < 96; y++) { const w = y < 26 ? 1 : Math.round(2 + (y - 26) * .1 + Math.max(0, y - 54) ** 1.5 * .055), k = (y / 13 | 0) % 2 ? l : c; for (let x = -w; x <= w; x++) if (Math.abs(x) > w - 2 || w < 3 || (x + y) % 6 === 0 || (y - x + 60) % 6 === 0) P(tx + x, 120 - y, tone(k, x > 0 ? -.25 : 0)); } [[72, 9, 6], [92, 5, 4]].forEach(([h, w, k]) => { R(l, tx - w, h, 2 * w + 1, k); R(night ? 0xffdc94 : 0x7d8cb4, tx - w + 1, h - 2, 2 * w - 1, 2, e); }); if (night) for (let h = 28; h < 116; h += 9) P(tx, h, 0xffb04a, 1);
    return [bake(false, [.86, .92, 1.08]), glows()];
  }

  /* ---------- Le ciel : des bandes franches, tramées seulement là où elles se touchent ---------- */
  let GH = 0, FLOOR = 0, LOW = 0, skyIx, skyIm, skyPx, puffIx, puffAt, puffIm, puffPx, skyC, puffC, skyKey = '';
  const CW = GW + 90;
  function plan(gh, floor) { // numéros de teinte, calculés une fois par taille d'écran
    skyIx = new Uint8Array(GW * gh); for (let y = 0; y < gh; y++) for (let x = 0; x < GW; x++) { const v = clamp((y + Math.sin(x / 37) * 5) / floor, 0, 1) * 7, k = Math.min(6, v | 0), f = clamp((v - k - .5) * 1.7 + .5); skyIx[y * GW + x] = f > bayer(x, y) ? k + 1 : k; }
    open(CW, gh); const T = [1, 2, 3, 4, 5], h = f => gh - floor * f;
    const bank = (cx, base, w, t, s) => { const L = []; for (let i = 0; i < 9; i++) { const u = i / 4 - 1, r = t * (.34 + rnd(i, s) * .2) * (1.15 - Math.abs(u) * .55); L.push([cx + u * w * .8, base + r * .5, r * 1.25, r]); if (Math.abs(u) < .7) L.push([cx + u * w * .62 + rnd(i, s + 1) * 6, base + t * (.75 - Math.abs(u) * .45), r * 1.15, r]); } L.sort((a, b) => b[1] - a[1]); puff(L, T, { edge: null, seed: s, leaf: .11 }); for (let x = 0; x < CW; x++) for (let j = 0; j < t; j++) { const y = base - j; if (has(x, y) && Math.abs(x - cx) < w * 1.6) { const q = (G - y) * W + x; if (j > 2 + rnd(x / 9 | 0, s) * 3) on[q] = 0; else col[q] = 1; } } };
    if (night) { [[70, .13, 60], [250, .22, 74], [20, .4, 60], [330, .5, 70], [150, .69, 110], [300, .8, 90], [40, .83, 80]].forEach(([x, f, w], i) => { for (let j = 0; j < 7; j++) { const a = w * (1 - Math.abs(j - 3) / 4.4) * (.7 + rnd(j, i) * .5), o = (rnd(i, j + 9) - .5) * 30; for (let q = -a | 0; q < a; q++) if (Math.abs(q) < a - 9 || (q + j) % 3) P(x + o + q, h(f) - j, j < 2 ? 3 : j < 5 ? 2 : 1); } }); }
    else { bank(62, h(.88), 92, 74, 5); bank(316, h(.9), 90, 96, 9); bank(200, h(.92), 60, 40, 21); bank(320, h(.24), 34, 30, 12); bank(26, h(.36), 34, 24, 15); bank(210, h(.13), 26, 15, 18); }
    puffAt = Uint32Array.from({ length: on.reduce((a, v) => a + v, 0) }); let j = 0; on.forEach((v, q) => { if (v) puffAt[j++] = q; }); puffIx = Uint8Array.from(puffAt, q => col[q] - 1);
    skyIm = new ImageData(GW, gh); skyPx = new Uint32Array(skyIm.data.buffer); puffIm = new ImageData(CW, gh); puffPx = new Uint32Array(puffIm.data.buffer);
  }
  function sky(b) {
    const base = b.map(v => Math.round(v / 5) * 5), key = base.join(); if (key === skyKey) return; skyKey = key;
    const warm = clamp((base[0] - base[2] + 20) / 200), hot = clamp((112 - base[1]) / 80), cream = [255, 244, 214], milk = mix([255, 255, 255], [255, 246, 218], warm);
    const deep = night ? mix(mix([34, 62, 128], [160, 44, 74], warm), [70, 4, 46], hot) : mix(mix([70, 150, 214], [236, 96, 40], warm), [120, 4, 30], hot), up = 1 - hot * .78;
    const ramp = (night ? [.5, .38, .25, .12, 0] : [.42, .3, .18, .07, 0]).map(v => mix(base, deep, v)).concat([mix(base, cream, .2 * up), mix(base, cream, .42 * up), mix(base, cream, .62 * up)]).map(c => pack(c.map(Math.round)));
    const cl = (night ? [mix(base, deep, .34), mix(base, deep, .2), mix(base, cream, .3 * up), base, base] : [mix(base, deep, .26), mix(base, deep, .1), mix(base, milk, .34 * up), mix(base, milk, .64 * up), mix(base, milk, .92 * up)]).map(c => pack(c.map(Math.round)));
    const g = skyC.getContext('2d'); for (let q = 0; q < skyIx.length; q++) skyPx[q] = ramp[skyIx[q]]; g.putImageData(skyIm, 0, 0);
    for (let j = 0; j < puffAt.length; j++) puffPx[puffAt[j]] = cl[puffIx[j]]; puffC.getContext('2d').putImageData(puffIm, 0, 0);
    if (night) {
      const dot = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, s1 = css(mix(base, [255, 255, 255], .6)), Y = Math.round(FLOOR * .2), X = 46;
      for (let i = 0; i < 64; i++) { const x = i * 83 % GW, y = 6 + i * 137 % 100 / 100 * FLOOR * .72 | 0; dot(s1, x, y); if (i % 6 === 0) { dot(s1, x - 1, y, 3); dot(s1, x, y - 1, 1, 3); dot('#fff', x, y); } }
      for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) if (x * x + y * y < 172 && (x - 6) ** 2 + (y + 3) ** 2 > 122) { const e = x * .5 - y * .3; dot(e < -6 ? '#fffbe2' : e < -2 ? '#fff0b8' : bayer(x + 16, y + 16) > .5 ? '#f2cf86' : '#fff0b8', X + x, Y + y); } [[-9, 3], [-7, 7], [-10, -2]].forEach(([x, y]) => dot('#e6bd74', X + x, Y + y, 2, 1));
    }
  }

  let ready = '', far, mid, near, tmp, nuit = false;
  function size(gh, floor, low) { GH = gh; FLOOR = floor; LOW = low; ready = ''; }
  function paint() { const n = nuit || (h => h >= 17 || h < 6)(new Date().getHours()), key = n + ' ' + GH + ' ' + FLOOR; if (key === ready) return; if (n !== night || !near) { night = n; far = horizon(); mid = roofs(); near = street(); } ready = key; plan(GH, FLOOR); skyC = board(GW, GH); puffC = board(CW, GH); tmp = tmp || board(GW, UP); skyKey = ''; }
  function layer(g, [c, l], x, tint, a) { const t = tmp.getContext('2d'), y = UP - c.height; t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, GW, UP); t.drawImage(c, -x, y); t.globalCompositeOperation = 'source-atop'; t.fillStyle = css(tint, a); t.fillRect(0, 0, GW, UP); if (night) { t.globalAlpha = .8; t.drawImage(l, -x, y); t.globalAlpha = 1; } g.drawImage(tmp, 0, FLOOR - UP + 1); }
  function back(g, s, base) {
    paint(); sky(base); g.drawImage(skyC, 0, 0); g.drawImage(puffC, -Math.round(s * .12), 0);
    const haze = night ? mix(base, NAVY, .34) : mix(base, [255, 244, 224], .1);
    layer(g, far, Math.round(s * .2), haze, night ? .62 : .5); layer(g, mid, Math.round(s * .5), night ? mix(base, NAVY, .5) : haze, night ? .46 : .36);
    g.drawImage(near, -s, FLOOR - UP);
  }
  // La fenêtre de dialogue : bois sombre, filet doré, papier.
  function panel(g, x, y, w, h) {
    const r = (c, a, b, i, j) => { g.fillStyle = c; g.fillRect(x + a, y + b, i, j); };
    r('rgba(20,10,34,.45)', 3, 3, w - 2, h); r('#21121e', 2, 0, w - 4, h); r('#21121e', 0, 2, w, h - 4); r('#21121e', 1, 1, w - 2, h - 2);
    r('#123f68', 2, 1, w - 4, h - 2); r('#123f68', 1, 2, w - 2, h - 4); r('#3f7fae', 3, 1, w - 6, 1); r('#07263f', 2, h - 3, w - 4, 2); r('#e0a83c', 4, 4, w - 8, h - 8); r('#ffdf8a', 4, 4, w - 8, 1); r('#21121e', 5, 5, w - 10, h - 10); r('#fff5eb', 6, 6, w - 12, h - 12); r('#dfccb4', 6, 6, w - 12, 1); r('#ffffff', 6, h - 7, w - 12, 1);
    [[2, 2], [w - 8, 2], [2, h - 8], [w - 8, h - 8]].forEach(([a, b]) => { r('#21121e', a, b, 6, 6); r('#e0a83c', a + 1, b + 1, 4, 4); r('#ffdf8a', a + 1, b + 1, 3, 1); r('#ffdf8a', a + 1, b + 1, 1, 3); r('#9a6420', a + 2, b + 4, 3, 1); });
  }

  /* ---------- Page de fin : trois trésors sur leur étagère ---------- */
  // Un objet en relief : la forme, sa distance au bord, puis la lumière sur la pente.
  function relief(n, inside, ramp, round, o = {}) {
    open(n, n); const D = new Float32Array(n * n), c = (n - 1) / 2, B = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!inside(x - c, y - c)) B.push([x, y]);
    const edge = B.filter(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inside(x + a - c, y + b - c)));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (inside(x - c, y - c)) D[y * n + x] = Math.min(round, Math.min(...edge.map(([a, b]) => Math.hypot(a - x, b - y))));
    const soft = (x, y) => { let v = 0, m = 0; const q = o.soft || 0; for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { v += D[clamp(y + j, 0, n - 1) * n + clamp(x + i, 0, n - 1)]; m++; } v /= m; return q ? Math.sqrt(Math.max(0, v / round * (2 - v / round))) * round : v; };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (!inside(x - c, y - c)) continue; const [gx, gy] = o.slope ? o.slope(x - c, y - c) : [soft(x + 1, y) - soft(x - 1, y), soft(x, y + 1) - soft(x, y - 1)], v = .5 + (gx * .42 + gy * .6) * .42 - (y - c) / n * .25, k = clamp(v) * (ramp.length - 1), f = k % 1; P(x, n - y, ramp[Math.min(ramp.length - 1, (k | 0) + (f > .35 + bayer(x, y) * .4 ? 1 : 0))]); }
    edge.forEach(([x, y]) => P(x, n - y, K));
  }
  const cutout = () => { const c = board(W, H), im = new ImageData(W, H), d = new Uint32Array(im.data.buffer); for (let q = 0; q < W * H; q++) if (on[q]) d[q] = pack(rgb(col[q])); c.getContext('2d').putImageData(im, 0, 0); return c; };
  const spark = (x, h, r) => { for (let i = -r; i <= r; i++) { P(x + i, h, 0xffffff); P(x, h + i, 0xffffff); } if (r > 2) [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => P(x + a, h + b, 0xffffff)); };
  function treasure(i) {
    const n = 73;
    if (i > 2) { const [f, tons, bord] = GEMMES[i - 3]; relief(n, f, tons, bord, { soft: i === 3 ? 0 : 1 }); if (i === 4) { R(0xf6e8ff, 24, 52, 7, 3); R(0xf6e8ff, 22, 50, 3, 4); } }
    if (i === 0) { const V = Array.from({ length: 10 }, (_, k) => { const a = k * Math.PI / 5, r = k % 2 ? 16.5 : 35; return [Math.sin(a) * r, 2 - Math.cos(a) * r]; }); relief(n, (x, y) => { let q = false; for (let a = 0, b = 9; a < 10; b = a++) { const [p, m] = V[a], [u, v] = V[b]; if (m > y !== v > y && x < (u - p) * (y - m) / (v - m) + p) q = !q; } return q; }, [0x084a86, 0x0a6fb4, 0x139bdc, 0x3cc6f4, 0x93e8ff, 0xe2fbff], 40, { slope: (x, y) => { const k = Math.floor(((Math.atan2(x, 2 - y) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 5)) % 10, [a, b] = V[k], [d, e] = V[(k + 1) % 10], l = Math.hypot(d - a, e - b); return [-(e - b) / l * 1.9, (d - a) / l * 1.9]; } }); spark(27, 48, 3); spark(49, 40, 1); }
    if (i === 1) { relief(n, (x, y) => { const u = x / 27.5, v = -(y - 3) / 27; return (u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0; }, [0x780f34, 0xa81238, 0xd81f45, 0xff3b5c, 0xff7a8c, 0xffc0c8], 15, { soft: 2 }); R(0xfff5f2, 18, 55, 7, 3); R(0xfff5f2, 16, 53, 4, 5); R(0xfff5f2, 16, 46, 2, 3); R(0xffc0c8, 25, 55, 3, 2); }
    if (i === 2) {
      open(n, n); const c = 36, GOLD = [0x7a3a10, 0xa85a12, 0xd8860c, 0xffb41c, 0xffd850, 0xfff3a8, 0xffffff], shine = [1, 2, 3, 5, 6, 5, 4, 3, 3, 2, 2, 3, 4, 3, 2, 1, 1, 0, 1, 2];
      // deux anses fermées, l'une le miroir de l'autre
      [-1, 1].forEach(m => { for (let y = -13; y <= 13; y++) for (let x = -11; x <= 11; x++) { const a = Math.hypot(x / 11, y / 13), b = Math.hypot(x / 5, y / 7); if (a <= 1 && b >= 1) { const rim = Math.hypot(x / 10, y / 12) > 1 || Math.hypot(x / 6, y / 8) < 1; P(c + m * (24 + x), 49 + y, rim ? K : GOLD[clamp(Math.round(3 + y / 5 - x * m / 7 + (bayer(x + 20, y + 20) - .5)), 1, 5)]); } } });
      const w = h => h > 66 ? 23 : h > 62 ? 22 : h > 34 ? 20 * Math.sqrt(clamp((h - 32) / 31)) + 1 | 0 : h > 31 ? 6 : h > 27 ? 4 : h > 25 ? 7 : h > 19 ? 4 : h > 15 ? 5 + (19 - h) * 2 : 14;
      for (let h = 69; h > 13; h--) { const r = Math.round(w(h)); for (let x = -r; x <= r; x++) { const u = (x + r) / (2 * r + 1) * shine.length, k = shine[Math.min(shine.length - 1, u + bayer(x + 60, h) - .5 | 0)] - (h < 44 && h > 34 ? 1 : 0) + (h > 66 ? 1 : 0) - (h === 63 || h === 64 ? 2 : 0); P(c + x, h, x === -r || x === r || h === 69 || h === 14 ? K : GOLD[clamp(k, 0, 6)]); } }
      R(K, c - 5, 57, 11, 12); [[5, 56, 1], [4, 55, 3], [4, 54, 3], [0, 53, 11], [1, 52, 9], [2, 51, 7], [2, 50, 7], [2, 49, 7], [1, 48, 4], [6, 48, 4]].forEach(([a, h, k]) => R(h > 52 ? 0xfff3a8 : 0xffd850, c - 5 + a, h + 0, k, 1)); // étoile gravée
      box(0x5a2f22, c - 17, 14, 35, 13); R(0x8f5434, c - 16, 13, 33, 1); R(0x3a1c1c, c - 16, 4, 33, 2); box(0xffc93c, c - 9, 11, 19, 7); R(0xfff3a8, c - 8, 10, 17, 1); R(0x9a5a12, c - 6, 7, 13, 1); spark(24, 61, 2);
    }
    return cutout();
  }
  // Le quatrième trésor est une émeraude, le cinquième un médaillon.
  const GEMMES = [[(x, y) => Math.abs(x) / 31 + Math.max(0, Math.abs(y) - 12) / 24 < 1, [0x07503c, 0x0b7a58, 0x16a878, 0x3fd6a0, 0x9af5cf, 0xe6fff4], 12], [(x, y) => x * x + y * y < 33 * 33, [0x46127a, 0x6a1fb0, 0x9036dc, 0xb868f4, 0xdcaaff, 0xf6e8ff], 11]];
  // Un rayon sans trésor, quand il y a moins de trois lieux : des plantes, des livres et une lanterne.
  function garni(i, q) {
    pot(28, 18, 14, 'fleur', 0x3f6f9a, q); pot(214, 16, 12, 'fleur', 0xb3264a, q);
    [[0x2a8d75, 34], [0xd8a03c, 30], [0xb3264a, 36], [0x2a4fa0, 32]].forEach(([c, h], k) => { const x = 74 + k * 11; box(c, x, q + h, 9, h); R(0xfff0d0, x + 2, q + h - 5, 5, 3); R(tone(c, .4), x + 1, q + h - 1, 1, h - 3); });
    lantern(150, q + 52, 21, 32, 0xf0a03c, 1); if (night) lamp(150, q + 40, 90, [255, 176, 88], 1);
  }
  // L'étagère, éteinte puis éclairée : chaque lanterne s'allume quand son trésor se pose.
  function cabinet(gh, top, z, full, pris, L = GW) {
    const keep = night, dx = L - GW; night = full; open(L, gh); const lv = i => gh - top - z * (i + 1), warm = [255, 176, 88];
    for (let y = 0; y < gh; y++) for (let x = 0; x < L; x++) { const u = x % 24, v = y % 24, d = Math.abs(u - 12) + Math.abs(v - 12); P(x, gh - y, tone(0x3c4a86, d === 12 ? .16 : d < 3 ? .26 : d === 3 ? -.3 : (rnd(x, y) - .5) * .06)); } // papier peint
    wood(0, gh - top + 20, L, 12, 0x9a5a38, 1, 6); R(K, 0, gh - top + 21, L, 1); R(0xd8945c, 0, gh - top + 19, L, 1); R(K, 0, gh - top + 8, L, 1); for (let x = 5; x < L; x += 12) { box(0x7a4630, x, gh - top + 8, 6, 6); }
    R(0x2a1a34, 0, gh - top + 7, L, 12);
    for (let i = 0; i < Math.max(3, pris.length); i++) {
      const b = lv(i); wood(8, b + z - 2, L - 16, z - 12, 0x7a4636, 0, 13); veil(8, b + z - 2, L - 16, 6, -.5); veil(8, b + z - 8, L - 16, 3, -.3, 1);
      wood(0, b + 10, L, 10, 0xb06c40, 1, 5); R(0xe6a868, 0, b + 9, L, 1); R(K, 0, b + 10, L, 1); R(K, 0, b, L, 2);
      [0, L - 9].forEach(x => { wood(x, b + z - 2, 9, z - 12, 0x9a5a38, 0, 9); R(K, x ? x - 1 : 9, b + z - 2, 1, z - 12); R(0xd8945c, x ? x : 7, b + z - 2, 1, z - 12); });
      const q = b + 10, C = [0xb3264a, 0x2a4fa0, 0x1f7a5c][i % 3]; // coussin à galon doré
      if (!pris.includes(i)) garni(i, q); else {
      for (let j = 0; j < 14; j++) { const r = Math.round(33 - ((j - 7) / 7) ** 4 * 5); for (let x = -r; x <= r; x++) { const D = (x + j * 2 + 200) % 14 === 0 || (x - j * 2 + 200) % 14 === 0; P(dx + 226 + x, q + 14 - j, Math.abs(x) === r || j === 0 || j === 13 ? K : j === 7 ? ((x + 90) % 4 < 2 ? 0xffd060 : 0xb87a20) : tone(C, (D ? -.3 : 0) + (j < 5 ? .2 : j > 9 ? -.35 : 0))); } } [-36, 33].forEach(a => { R(K, dx + 226 + a - 1, q + 9, 6, 9); R(0xffd060, dx + 226 + a, q + 8, 4, 3); R(0xb87a20, dx + 226 + a, q + 5, 4, 4); }); }
      R(K, dx + 270, b + z - 2, 1, 14); lantern(dx + 263, b + z - 16, 15, 21, 0xf0a03c, 1); if (night) { lamp(dx + 262, b + z - 34, 110, warm, 1.25); lamp(dx + 226, b + 40, 90, warm, .8); lamp(90, b + z * .5, 120, warm, .55); }
      if (i % 3 === 0) pot(dx + 268, 14, 10, 'fleur', 0x3f6f9a, q);
      if (i % 3 === 1) [[0x2a8d75, 17], [0xd8a03c, 15], [0xb3264a, 18]].forEach(([c, w], k) => { box(c, dx + 283 - w, q + 6 + k * 6, w, 7); R(0xfff0d0, dx + 284 - w, q + 3 + k * 6, 3, 2); R(tone(c, .4), dx + 285 - w, q + 5 + k * 6, w - 4, 1); });
      if (i % 3 === 2) for (let k = 0; k < 7; k++) { const x = dx + [262, 270, 277, 266, 274, 183, 187][k], h = q + [4, 4, 4, 7, 7, 4, 7][k]; box(0xffc93c, x, h, 9, 4); R(0xfff3a8, x + 1, h - 1, 5, 1); R(0xb87a20, x + 1, h - 2, 7, 1); }
    }
    const c = bake(false, night ? [.42, .40, .56] : [1, 1, 1]); night = keep; return c;
  }
  let fin = null;
  function end(g, w, h, t, o, U) {
    const N = o.trio.length, L = N > 4 ? 424 : N > 3 ? 356 : GW, dx = L - GW, z = w / L, gh = Math.ceil(h / z), top = Math.round(80 * L / GW), row = Math.floor((gh - top - 12) / Math.max(3, N)), rang = N === 1 ? [1] : o.trio.map((_, i) => i), hit = Fete.coups(N), n = hit.filter(x => t >= x).length;
    if (!fin || fin.gh !== gh || fin.L !== L || fin.N !== N) { const dark = cabinet(gh, top, row, false, rang, L), t2 = dark.getContext('2d'); t2.globalCompositeOperation = 'source-atop'; t2.fillStyle = 'rgba(24,16,58,.66)'; t2.fillRect(0, 0, L, gh); fin = { gh, L, N, dark, full: cabinet(gh, top, row, true, rang, L), obj: o.trio.map((_, i) => treasure(rang[i])), view: board(L, gh) }; }
    const e = L / GW, cy = Math.round(43 * e), v = fin.view, p = v.getContext('2d'); p.globalAlpha = 1; p.drawImage(fin.dark, 0, 0); if (t > .22) panel(p, 12, cy, Math.round(92 * e), Math.round(26 * e));
    const clair = i => { const y = i ? top + row * i : 0, H = row + (i ? 0 : top); p.drawImage(fin.full, 0, y, L, H, 0, y, L, H); }; // un rayon s'éclaire
    if (N < 3 && t > hit[N - 1] + .3) [0, 1, 2].forEach(i => { if (!rang.includes(i)) clair(i); });
    const rows = o.trio.map((_, k) => {
      const i = rang[k], y = top + row * i, s = t - hit[k], foot = y + row - 10; if (s > 0) clair(i); if (k === 0 && t > .22) panel(p, 12, cy, Math.round(92 * e), Math.round(26 * e));
      if (t > .28 + k * .06) { const e = Skin.item(o.trio[k].emoji); p.fillStyle = 'rgba(16,8,30,.5)'; p.fillRect(17, foot - 2, 164 + dx, 3); panel(p, 13, foot - 112, 164 + dx, 108); p.fillStyle = '#21121e'; p.fillRect(26, foot - 4, 8, 4); p.fillRect(156 + dx, foot - 4, 8, 4); p.drawImage(e, 22, foot - 104); }
      if (s > -.16) {
        const u = U.clamp((s + .16) / .16), q = s > 0 ? Math.round(Math.abs(Math.sin(U.clamp(s / .26) * Math.PI)) * 7 * (1 - U.clamp(s / .26))) : 0, Y = foot - 13 - 71 - q - Math.round((1 - u * u) * 90);
        p.drawImage(fin.obj[k], dx + 226 - 36, Y + (i === 2 ? 0 : 6));
        if (s > 0 && s < .7) for (let j = 0; j < 20; j++) { const a = j / 20 * Math.PI * 2 + rnd(j, i) * .3, r = 34 + (18 + rnd(j, i + 5) * 30) * U.out(s / .34), X = Math.round(dx + 226 + Math.cos(a) * r), Q = Math.round(foot - 50 + Math.sin(a) * r * .9 + s * s * 50), b = s > .5 ? 1 : j % 3 ? 2 : 3; p.fillStyle = ['#fff3a8', '#ffc93c', ['#93e8ff', '#ff7a8c', '#ffffff'][i % 3]][j % 3]; p.fillRect(X, Q, b, b); if (j % 5 === 0 && s < .5) { p.fillRect(X - 2, Q, 5, 1); p.fillRect(X, Q - 2, 1, 5); } }
      }
      return foot;
    });
    g.imageSmoothingEnabled = false; g.drawImage(v, 0, 0, w, gh * z); g.textBaseline = 'middle'; g.fillStyle = '#07263f'; const F = `KPixelText, ${U.SYS}`;
    if (t > .22) { g.textAlign = 'center'; g.font = `400 ${18 * z / w * GW}px ${F}`; U.milieu(g, `${o.score - o.trio.length + n} / ${o.total}`, (12 + 46 * e) * z, (cy + 13.6 * e) * z); }
    o.trio.forEach((q, i) => { if (t <= .28 + i * .06) return; g.textAlign = 'left'; const f = N > 3 ? .84 : 1; let size = 23 * f, d = 17 * f, L; const m = (142 + dx) * z, base = rows[i] - (q.desc ? (N > 3 ? 20 + 20 / z : 37) : 26); do { g.font = `400 ${size * 1.12}px ${F}`; L = U.wrap(g, q.name, m); } while ((L.length > 2 || L.some(l => g.measureText(l).width > m)) && --size > 13); L.forEach((l, j) => g.fillText(l, 24 * z, base * z - (L.length - 1 - j) * size * 1.12)); if (!q.desc) return; do g.font = `400 ${d * 1.12}px ${F}`; while (g.measureText(q.desc).width > m && --d > 11); g.fillStyle = '#5a4a58'; g.fillText(q.desc, 24 * z, (rows[i] - 20) * z); g.fillStyle = '#07263f'; });
  }

  // Accueil : la silhouette d'un quartier au bas de chaque bande, dans la couleur de la bande.
  /* ---------- La grande fête : la coupe au milieu de la rue, un feu d'artifice par lieu ---------- */
  let gala = null;
  function place(gh) { // la rue de nuit, l'estrade et la coupe : peintes une fois
    const garde = [GH, FLOOR, LOW, night], c = board(GW, gh), g = c.getContext('2d'); GH = gh; FLOOR = gh - 92; LOW = 36; ready = ''; nuit = true; back(g, 205, [44, 34, 104]); nuit = false; g.drawImage(c, 110, FLOOR * .2 - 16 | 0, 34, 32, 29, FLOOR * .2 - 16 | 0, 34, 32); // la lune, à moitié cachée par le titre, s'efface
    [GH, FLOOR, LOW] = garde; ready = ''; if (night !== garde[3]) { night = garde[3]; near = null; } // l'écran de la flèche se repeint à son heure
    const w = 150, k = 62; open(w, k); const pierre = (x, h, l, e, v) => { box(tone(0x9a98b4, v), x, h, l, e); for (let j = 1; j < e - 1; j++) for (let i = 1; i < l - 1; i++) if (rnd(x + i, h - j) > .82) P(x + i, h - j, tone(0x9a98b4, v - .16)); R(tone(0x9a98b4, v + .45), x + 1, h - 1, l - 2, 2); R(tone(0x9a98b4, v - .4), x + 1, h - e + 2, l - 2, 1); };
    pierre(0, 14, 150, 14, -.2); pierre(16, 27, 118, 14, -.08); pierre(32, 40, 86, 14, .04); R(0xb3264a, 57, 41, 36, 41); for (let j = 0; j < 41; j++) { P(57, 41 - j, K); P(92, 41 - j, K); P(59, 41 - j, 0xffd060); P(90, 41 - j, 0xffd060); } [27, 14].forEach(h => R(0x7a1838, 58, h, 34, 2));
    [[6, 14], [128, 14]].forEach(([x, h]) => lantern(x, h + 24, 16, 24, 0xf0a03c, 1)); const est = cutout();
    return { gh, c, est, coupe: treasure(2) };
  }
  const FEU = [['#fff3a8', '#ffc93c', '#ff8a3c'], ['#e2fbff', '#6fd8ff', '#3c8cf4'], ['#ffd8e6', '#ff7a9c', '#e8336a'], ['#e6fff4', '#6fe8b4', '#22b47c'], ['#f6e8ff', '#cf8cff', '#8a4cf0']];
  function grande(g, w, h, t, o, U) {
    const N = o.trio.length, z = w / GW, gh = Math.ceil(h / z), S = U.semis(N, 8, 122, GW - 16, gh - 276, 62), hit = U.tombe(N, S.c), T = hit[N - 1]; if (!gala || gala.gh !== gh) gala = { ...place(gh), v: board(GW, gh) };
    clearTimeout(gala.fin); const moi = gala; moi.fin = setTimeout(() => { if (gala === moi) gala = null; }, 1500);
    const p = gala.v.getContext('2d'), sol = gh - 34, cx = GW / 2 | 0, but = sol - 40 - 66; p.globalAlpha = 1; p.drawImage(gala.c, 0, 0);
    // Deux projecteurs derrière la coupe.
    const jour = U.out((t - T) / .5); if (jour > 0) { p.save(); p.beginPath(); p.rect(0, 0, GW, sol - 40); p.clip(); p.fillStyle = '#ffe9a0'; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.floor(t * 10) / 10 * .35; p.globalAlpha = .13 * jour; p.beginPath(); p.moveTo(cx, but + 34); p.lineTo(cx + Math.cos(a - .13) * 190, but + 34 + Math.sin(a - .13) * 190); p.lineTo(cx + Math.cos(a + .13) * 190, but + 34 + Math.sin(a + .13) * 190); p.fill(); } p.restore(); }
    p.drawImage(gala.est, cx - 75, sol - 62);
    // Les lieux : une fusée monte, éclate, l'objet reste dans le ciel.
    const q = Math.max(1, Math.round(S.s / 34)), e = Math.min(40, Math.round(S.s * .82));
    const B = U.rangs(p, o, GW, gh, S, hit, t, (c, i) => { const [X, Y] = S.at(i).map(Math.round); c.imageSmoothingEnabled = e !== 40; c.drawImage(Skin.item(o.trio[i].emoji), X - (e >> 1), Y - (e >> 1), e, e); }, { z: 1 });
    // Une longue liste : trois fusées par rangée, et toute la rangée reste dans le ciel.
    if (B) { p.imageSmoothingEnabled = false; if (t > T + .4) B.chacune(p, l => B.rangee(p, l, (t * 3 + l * .7) % 3 < .3 ? -2 : 0)); else B.montre(p, .3, (l, s) => { if (s >= 0) B.rangee(p, l, -Math.round(Math.sin(U.clamp(s / .3) * Math.PI) * e * .3)); }, .42); }
    const tirs = B ? Array.from({ length: S.l * 3 }, (_, j) => Math.min(N - 1, (j / 3 | 0) * S.c + Math.round((j % 3 + .5) / 3 * S.c - .5 + (j / 3 | 0) % 2))) : o.trio.map((_, i) => i);
    tirs.forEach(i => {
      const l = o.trio[i], [X, Y] = S.at(i).map(Math.round), s = t - hit[i], F = FEU[i % 5];
      if (s > -.42 && s < 0) { const u = U.out(1 + s / .42), y = Math.round(sol - 30 + (Y - sol + 30) * u); for (let j = 0; j < 9; j++) { p.fillStyle = F[Math.min(2, j / 3 | 0)]; p.fillRect(X + (j % 3 ? 0 : (j & 1) * 2 - 1), y + j * 4, j < 2 ? 3 : 2, 3); } }
      if (s < 0) return;
      if (s < .95) for (let c = 0; c < 2; c++) for (let j = 0; j < 14 + c * 6; j++) { const a = j / (14 + c * 6) * Math.PI * 2 + c * .2, d = S.s * (c ? .92 : .56) * U.out(s / .5) * (1 + rnd(j, i) * .16), x = Math.round(X + Math.cos(a) * d), y = Math.round(Y + Math.sin(a) * d + s * s * 16); if (s > .6 && (j + (s * 20 | 0)) % 2) continue; p.fillStyle = F[s < .2 ? 0 : s < .5 ? 1 : 2]; p.fillRect(x, y, q, q); if (s < .5) { p.fillStyle = F[2]; p.fillRect(Math.round(X + Math.cos(a) * d * .8), Math.round(Y + Math.sin(a) * d * .8), q, q); } }
      if (B) return;
      const saut = Math.round(Math.sin(U.clamp(s / .3) * Math.PI) * e * .16) + (t > T + .4 && (t * 3 + i * .7) % 3 < .3 ? 2 : 0), k = s < .07 ? .6 : 1, E = Math.round(e * k); p.imageSmoothingEnabled = E !== 40; p.drawImage(Skin.item(l.emoji), X - (E >> 1), Y - (E >> 1) - saut, E, E);
    });
    // Le bouquet final, de chaque côté de la coupe.
    const eclat = (X, Y, s, F, n, D) => { for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, d = D * U.out(s / .55) * (j % 2 ? 1 : .62); if (s > .7 && (j + (s * 20 | 0)) % 2) continue; p.fillStyle = F[s < .2 ? 0 : s < .55 ? 1 : 2]; p.fillRect(Math.round(X + Math.cos(a) * d), Math.round(Y + Math.sin(a) * d + s * s * 14), 2, 2); } };
    for (let j = 0; j < 9; j++) { const s = t - T - .5 - j * .32; if (s > 0 && s < 1) eclat(cx + (j % 2 ? 1 : -1) * (58 + rnd(j, 8) * 66), but - 26 + rnd(j, 9) * 58, s, FEU[j % 5], 26, 30); }
    // La coupe tombe quand la liste est au complet.
    const s = t - T - .15; if (s > -.2) { const u = U.clamp((s + .2) / .2), reb = s > 0 ? Math.round(Math.abs(Math.sin(U.clamp(s / .4) * Math.PI * 2)) * 9 * (1 - U.clamp(s / .4))) : 0; p.drawImage(gala.coupe, cx - 36, but - reb - Math.round((1 - u * u) * 150)); }
    if (s > 0) for (let j = 0; j < 70; j++) { const v = 34 + rnd(j, 3) * 46, y = (rnd(j, 1) * gh + (s * v)) % gh, a = s * 1.2 - rnd(j, 1) * .4; if (y > s * 220 || a < 0) continue; const x = Math.round(rnd(j, 2) * GW + Math.sin(s * 3 + j) * 7); p.fillStyle = FEU[j % 5][1]; p.fillRect(x, Math.round(y), (s * 6 + j | 0) % 2 ? 3 : 1, 3); }
    const cadre = t > .3; if (cadre) panel(p, 14, 48, GW - 28, 62);
    g.imageSmoothingEnabled = false; g.drawImage(gala.v, 0, 0, w, gh * z); g.imageSmoothingEnabled = true;
    if (cadre) { g.fillStyle = '#07263f'; g.textAlign = 'center'; g.textBaseline = 'middle'; const F = `KPixelText, ${U.SYS}`; let a = 29; do g.font = `400 ${a}px ${F}`; while (g.measureText(o.titre).width > w - 76 && --a > 13); U.milieu(g, o.titre, w / 2, 69.500 * z); a = 17; do g.font = `400 ${a}px ${F}`; while (g.measureText(o.sous).width > w - 76 && --a > 10); U.milieu(g, o.sous, w / 2, 93 * z); }
  }
  function frieze(i) { paint(); const c = board(GW, 128), g = c.getContext('2d'), x = [-10, -205, -360][i % 3]; g.drawImage(mid[0], x, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#07263f'; g.fillRect(0, 0, GW, 128); g.globalCompositeOperation = 'source-over'; return c; }

  return { frieze, end, grande, GW, END, size, back, panel, isNight: () => night, _: { get near() { return near; }, get mid() { return mid; }, get far() { return far; }, paint } };
})();
