/* © 2026 Léo Fournier. All rights reserved. */
/* Là-haut : des tours au-dessus d'une mer de nuages, calculées par notre propre moteur (volumes, nuages, relief lunaire).
   Les images ne contiennent pas de couleurs mais trois lumières : rouge = soleil, vert = ambiance, bleu = brume.
   Chaque humeur (froid, tiède, chaud) leur donne ses teintes, une seule fois, au chargement. */
const Lahaut = (() => {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const clamp = x => Math.max(0, Math.min(1, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const dice = q => () => (q = q * 16807 % 2147483647) / 2147483647;
  const hex = s => [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16));
  // Teintes : soleil, ambiance, brume.
  const TON = {
    ville: { froid: ['f2e3e2', '5f7cc8', 'c6dcef'], tiede: ['ffc58c', '8f4596', 'ffb27a'], chaud: ['ff9468', '6b1c80', 'f2503c'], fin: ['ffc09a', '7a3da0', 'e8669a'] },
    lune: { froid: ['ffffff', '86a6dc', 'd6eaf6'], tiede: ['ffeabc', 'f5985a', 'ffb765'], chaud: ['f0683a', '8e1238', 'ff6a3c'], fin: ['fff0c8', '9a4bb0', 'ff9a9a'] },
    voile: { froid: ['ffffff', '8fb4e6', 'dcebf5'], tiede: ['ffe2b4', 'd8508c', 'ffb27a'], chaud: ['ff8a4a', '8a1470', 'f2503c'], fin: ['ffb0a0', '7a3fc0', 'e8669a'] }
  };
  const FILE = { fond: 'app/haut-fond.webp', devant: 'app/haut-devant.webp', fen: 'app/haut-fenetres.webp', lune: 'app/haut-lune.webp', objets: 'app/haut-objets.webp', lum: 'app/haut-objets-lum.webp' };
  const pic = {}, wait = {}, done = {};
  const load = k => wait[k] = wait[k] || new Promise(r => { const i = new Image(); i.onload = () => { pic[k] = i; r(i); }; i.onerror = () => { delete wait[k]; r(null); }; i.src = FILE[k]; });
  // Colorie une image de lumières dans une humeur ; le résultat est gardé.
  function tint(k, mood) {
    const id = k + mood; if (done[id]) return done[id];
    const src = k === 'voile' ? cirrus() : pic[k]; if (!src) return null;
    const c = mk(src.width, src.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0);
    const im = g.getImageData(0, 0, c.width, c.height), d = im.data, [S, A, F] = (TON[k] || TON.ville)[mood].map(hex), z = k === 'voile' ? 1 : 1 / .72;
    const s = S.map(v => v * z / 255), a = A.map(v => v / 255), f = F.map(v => v / 255);
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const r = d[i], v = d[i + 1], b = d[i + 2]; d[i] = r * s[0] + v * a[0] + b * f[0]; d[i + 1] = r * s[1] + v * a[1] + b * f[1]; d[i + 2] = r * s[2] + v * a[2] + b * f[2]; }
    g.putImageData(im, 0, 0);
    return done[id] = c;
  }
  // Voiles d'altitude : de longues mèches fines, sans image à charger.
  let thin = null;
  function cirrus() {
    if (thin) return thin;
    const w = 260, h = 380, r = dice(31), T = Float32Array.from({ length: 4096 }, r), at = (x, y) => T[(y & 63) * 64 + (x & 63)];
    const n = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); let a = x - X, b = y - Y; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (at(X, Y) * (1 - a) + at(X + 1, Y) * a) * (1 - b) + (at(X, Y + 1) * (1 - a) + at(X + 1, Y + 1) * a) * b; };
    const f = (x, y) => n(x, y) * .5 + n(x * 2.1 + 7, y * 2.1) * .26 + n(x * 4.3, y * 4.3 + 3) * .15 + n(x * 8.7, y * 8.7) * .09;
    const q = (x, y) => { const p = y - x * .16 + f(x * .012, y * .02 + 5) * 60; return clamp((f(x * .013 + 2, p * .075) - .47 + .1 * Math.sin(p * .035 + 1)) * 3.4); };
    thin = mk(w, h); const g = thin.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) { const fade = smooth(0, 70, y) * smooth(h, h - 90, y); for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, k = q(x, y), up = q(x - 2, y - 5), l = clamp(.62 + (k - up) * 1.5); d[i] = 255 * l; d[i + 1] = 255 * (1 - l); d[i + 3] = 255 * k * fade * .62; } }
    g.putImageData(im, 0, 0); return thin;
  }
  // Part de tiède et de chaud selon la distance, par petits crans pour ne redessiner que rarement.
  const mood = d => [Math.round(smooth(560, 250, d) * 16) / 16, Math.round(smooth(64, 51, d) * 8) / 8];
  function blend(g, k, [t, c], x, y, w, h) {
    const put = (m, a) => { const i = a > 0 && tint(k, m); if (i) { g.globalAlpha = a; g.drawImage(i, x, y, w, h); } };
    if (c < 1) { if (t < 1) put('froid', 1); put('tiede', t); }
    put('chaud', c); g.globalAlpha = 1;
  }

  /* ---------- L'écran de la flèche ---------- */
  // Les fenêtres visibles, rangées en 12 groupes : chacun s'allume à sa distance. Quatre fois deux chiffres en base 36 : x, y, largeur, hauteur.
  const AT = [5000, 1500, 800, 500, 330, 220, 150, 100, 70, 45, 28, 14], Y0 = 66;
  const FEN = ['0i1k0y0o2j6x0x0q2k4n0w0o2j290x0q3q6a030c4p6w050b87820c09875p0c0ah44a0s0nik5p0w0ljj6b0t0njj5n0t0mgm2e040bke9r0t0zkf8z0s0s','00ao0d0p00950d0p007m0d0p004l0d0p003t0d0p0i5c0y0q0i2b0y0p1i980z0p1i7o0z0q1i640z0q1i1i0z0p2j8g0x0r2j3t0x0q4592060q458b060q455c060o452c060p4g8f01074g4s01074g1v01075119040c9g7x0f0k9g7c0f0j7j820c0a7j5p0c0aba7g0c09ba6a0c09dnac0h0ndl9l0j0ndl840j0odl7d0j0pflac130di1930f0di17p0f0oi1710f0ni1490f0ni13k0f0ni12v0f0ni1260f0ni11i0f0nhy040i0jh43l0s0njj700t0ng21p050mja0g0b08k86g040ake3t0t0ql9860f0w','00320d0p0iaq0y0o0i7n0y0q1j6y0x0f1i5d0z0p456t060q3q1o030c4p4r050b4p41050b519304069g6r0f0j9g5n0f0h657h0d0a6x6x06067j7h0c098z6b0506a56b0506fk7e140nh47q0s0oh41i0s0ng215050jfx1x020akf790s0r','0j6y0x0e0i640y0p450x060m4g6801086x8o06066x8306068z7h0506ch7e110och6n110ofj8w150mij1k0y0mjj510t0kg35l0402kkbl0n0okf5k0s0qkf4p0s0ql99y0f0yl96e0f0vl94m0f0t','00bf0c0b0i4l0y0p0i0u0y0n2j0r0x0o451l060p4g6z01074p960506517j040b9g650f0kao7g0c09ba6v0c09dl8u0j0oi16c0f0ni10w0f0khb950k0eh4510r0kh4270s0nh40v0s0lij920y0gij6c0y0nij2x0y0mg20d0b0kgm53040bke6c0t0vl93s0f0r','009w0d0q00000h0l1i2a0z0p454l060o4533060p3q71030d9f4z0g0g7j8n0c098z8r0502a57h0506a55q0506ao6a0c09dl6n0j0oea6n160pgmaf010aij8e0y0nij280y0njj0x0v0lkb2e0209k8110509','008d0d0q006v0d0p00630d0q005c0d0p2j980x0r2j650x0q2j5d0x0q2j310x0q459u050k3q7t030c4g4101084g1601064p7l050c4p2s05055188040c515i0409512t0406511y040c65830d09dl600j0li15n0f0njj1k0v0mk85r040bl9br0f0cl9au0f0y','001j0d0p4562060q3q3z030c3q2g030c4p8b050c4p66050c51440409ea84160ofi6o160ogm7i010bh45n0s0nij510x0kjj8d0t0njj4c0t0ljj3m0t0mgm3r040b','002a0d0q0ia30y0l453u060p3q5i030c3q37030d4g3b0107514r040b513d040b7j6a0c0a8z5q0506e860180li14y0f0nh42w0s0nfx1c0208keam0t10l97a0f0vl95i0f0u','000v0d0m0j3w0x0n1ia00z0q1i320z0p457k060q3y020d0n3q9c030c4g7p01064p3b050c9g8i0f0j7j710c04ao6v0c09ch8u110och84110oe88v180ofj86150mi18e0f0oh4710s0oh46c0s0nij7p0y0nij700y0njj7o0t0nk895040bk81p050a','0i8e0y0p0i320y0p1i8f0z0r2ja10x0p4p5g050c656w0d09878n0c098z850503ao5p0c09d39m0906ea7e160ofl9m130ofk60140lgm6s010bh48g0r0fij3n0x0lgm4l0404gm170406k88g040ck83r0409','1i4l0z0p1j3v0y0o1i0s0z0o876v0c0ach60110ljj910t0fjj2z0v0ll9920f0x'].map(t => t.match(/.{8}/g).map(q => [0, 2, 4, 6].map(i => parseInt(q.slice(i, i + 2), 36))));
  const STAR = 'M0 -9C.3 -1.3 1.3 -.3 9 0 1.3 .3 .3 1.3 0 9 -.3 1.3 -1.3 .3 -9 0 -1.3 -.3 -.3 -1.3 0 -9Z';
  function decor() {
    const r = dice(41); let sky = '';
    for (let i = 0; i < 74; i++) { const y = r() * r() * 520; sky += `<circle cx="${(r() * 390).toFixed(1)}" cy="${y.toFixed(1)}" r="${(.35 + r() * r() * .85).toFixed(2)}" opacity="${((.3 + r() * .65) * (1 - y / 620)).toFixed(2)}"/>`; }
    [[46, 122, .8, 900], [334, 168, .7, 500], [92, 176, .5, 250], [366, 232, .5, 100], [22, 226, .55, 50]].forEach(([x, y, z, at]) => { sky += `<g transform="translate(${x} ${y}) scale(${z})"><g class="stick" data-at="${at}"><path d="${STAR}"/></g></g>`; });
    const box = document.createElement('div'), add = (c, n, inner) => { n.className = c; if (inner) n.append(inner); box.append(n); };
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 390 844'); svg.setAttribute('preserveAspectRatio', 'xMidYMax slice'); svg.setAttribute('class', 'ciel'); svg.innerHTML = sky;
    box.append(svg);
    add('voile', mk(260, 380)); add('astre', document.createElement('div'), mk(500, 500)); add('fond', mk(780, 680)); add('devant', mk(494, 117)); add('brume', document.createElement('div'));
    // Les images, puis chaque teinte l'une après l'autre, pour ne jamais figer l'écran.
    let k = 0; const steps = [() => Promise.all(['fond', 'lune', 'devant', 'fen'].map(load)), () => tint('devant', 'fin'), ...['froid', 'tiede', 'chaud'].flatMap(m => ['lune', 'voile', 'devant', 'fond'].map(n => () => tint(n, m))), () => Promise.all(['objets', 'lum'].map(load)), () => tint('lune', 'fin')];
    const next = () => { if (k === 1) { box.ready = true; if (box.last) paint(...box.last); bandes(); } const s = steps[k++]; if (s) Promise.resolve(s()).then(() => setTimeout(next, 16)); };
    next(); return box;
  }
  const set = (n, p, v) => { if (n.style[p] !== v) n.style[p] = v; };
  function paint(box, d, e) {
    box.last = [box, d, e];
    const near = clamp(1 - Math.log2(Math.max(d, 10) / 10) / Math.log2(1200 / 10)), $1 = c => box.querySelector(c);
    set($1('.astre'), 'transform', `scale(${(.8 + near ** 1.4 * .3).toFixed(3)}) rotate(${(-6 + near * 10).toFixed(1)}deg)`);
    set($1('.voile'), 'transform', `translateX(${(Math.sin(d * .009) * 14).toFixed(1)}px)`);
    set($1('.devant'), 'transform', `translateX(${(Math.sin(d * .021) * 13).toFixed(1)}px)`);
    if (!box.ready) return;
    const m = mood(d); let on = box.on || 0; while (on < 12 && d <= AT[on]) on++; while (on > 0 && d > AT[on - 1] * 1.12) on--; box.on = on;
    const key = m.join() + '/' + on + e; if (key === box.key) return;
    const air = m.join() !== box.air; box.key = key; box.air = m.join();
    if (air) [['.astre canvas', 'lune'], ['.voile', 'voile'], ['.devant', 'devant']].forEach(([c, k]) => { const n = $1(c), g = n.getContext('2d'); g.clearRect(0, 0, n.width, n.height); blend(g, k, m, 0, 0, n.width, n.height); });
    const g = $1('.fond').getContext('2d'); g.clearRect(0, 0, 780, 680); blend(g, 'fond', m, 0, 0, 780, 680);
    if (pic.fen) {
      g.globalAlpha = .72 + .28 * m[0];
      for (let i = 0; i < on; i++) FEN[i].forEach(([x, y, w, h]) => g.drawImage(pic.fen, x, y, w, h, x, y + Y0, w, h));
      g.globalAlpha = 1; g.drawImage(pic.fen, 452, 150 - Y0, 136, 114, 452, 150, 136, 114); // le panneau
    }
    g.fillStyle = '#000'; Emojis.trace(g, e, 520.5, 207, 82);
    if (d < 230) { const q = g.createRadialGradient(665, 35, 0, 665, 35, 24); q.addColorStop(0, '#fff0e8'); q.addColorStop(.12, '#ff4a4a'); q.addColorStop(.3, 'rgba(255,40,60,.42)'); q.addColorStop(1, 'rgba(255,40,60,0)'); g.fillStyle = q; g.fillRect(640, 10, 50, 50); } // la balise
  }

  /* ---------- Le choix : chaque bande commence sur un banc de nuages, une lune derrière l'emoji ---------- */
  const cut = i => { const c = document.createElement('span'); c.className = 'cut'; c.dataset.for = 'lahaut'; if (i) { const n = mk(494, 118); n.dataset.x = i; c.append(n); } return c; };
  const seen = new Map();
  function band(b, d) {
    const side = b.querySelector('.side'), strip = b.querySelector('.cut canvas'); seen.set(b, d); if (!side) return;
    if (seen.size > 9) seen.forEach((_, old) => { if (old !== b && !old.isConnected) seen.delete(old); }); // les bandes jetées ne restent pas en mémoire
    let moon = side.querySelector('canvas'); if (!moon) { moon = mk(330, 330); moon.dataset.key = ''; side.prepend(moon); }
    const m = mood(d), key = m.join(); if (!pic.lune || !pic.devant || moon.dataset.key === key) return; moon.dataset.key = key;
    let g = moon.getContext('2d'); g.clearRect(0, 0, 330, 330); blend(g, 'lune', m, 0, 0, 330, 330);
    if (!strip) return;
    g = strip.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 494, 118); g.save(); if (strip.dataset.x % 2 === 0) { g.translate(494, 0); g.scale(-1, 1); } blend(g, 'devant', m, 0, 0, 494, 117); g.restore();
    g.globalCompositeOperation = 'destination-in'; const q = g.createLinearGradient(0, 34, 0, 116); q.addColorStop(0, '#000'); q.addColorStop(.45, 'rgba(0,0,0,.72)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 494, 118); g.globalCompositeOperation = 'source-over';
  }
  const bandes = () => seen.forEach((d, b) => { if (b.isConnected) band(b, d); else seen.delete(b); });

  // Le banc qui traverse l'écran pendant les passages : trois rangs de nuages, fondus vers le bas.
  function bank(W) {
    const src = done.devantfin; if (!src) return null;
    const c = mk(494, 380), g = c.getContext('2d'), w = 620, h = w * 117 / 494;
    [[-20, 0], [-110, 44], [-60, 96], [-30, 150]].forEach(([x, y], i) => { g.save(); if (i % 2) { g.translate(494, 0); g.scale(-1, 1); } g.drawImage(src, x, y, w, h); g.restore(); });
    g.globalCompositeOperation = 'destination-over'; const f = g.createLinearGradient(0, 84, 0, 292); [[0, 'rgba(226,140,210,0)'], [.3, '#e08fd0'], [1, '#b468c8']].forEach(([a, c]) => f.addColorStop(a, c)); g.fillStyle = f; g.fillRect(0, 84, 494, 208); // rien ne transparaît sur la couture
    g.globalCompositeOperation = 'destination-in'; const q = g.createLinearGradient(0, 205, 0, 288); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 494, 380);
    c.style.width = W + 'px'; c.style.height = '340px'; c.style.display = 'block'; return c;
  }

  /* ---------- La fin : la lune, la tour, le quartier, posés sur leurs nuages ---------- */
  let stage = null;
  function backdrop(w, h) {
    if (stage && stage.w === w && stage.h === h && stage.full) return stage.c;
    const c = mk(w * 2, h * 2), g = c.getContext('2d'); g.scale(2, 2);
    const q = g.createLinearGradient(0, 0, 0, h); [[0, '#1d1258'], [.28, '#4a2391'], [.55, '#8e2f97'], [.8, '#b23a80'], [1, '#d65a78']].forEach(([a, s]) => q.addColorStop(a, s)); g.fillStyle = q; g.fillRect(0, 0, w, h);
    const r = dice(19); g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { const y = r() * r() * h * .7; g.globalAlpha = (.25 + r() * .7) * (1 - y / h); g.beginPath(); g.arc(r() * w, y, .35 + r() * r() * .9, 0, 7); g.fill(); } g.globalAlpha = 1;
    const v = tint('voile', 'fin'); g.globalAlpha = .55; g.drawImage(v, -20, h * .1, w + 40, h * .78); g.globalAlpha = 1;
    const n = tint('devant', 'fin'); if (n) { const k = (w + 40) / 494; g.drawImage(n, -20, h - 54, 494 * k, 117 * k); }
    stage = { w, h, c, full: !!n }; return c;
  }
  function fin(g, w, h, t, o, { out, emoji, wrap, SYS }) {
    ['objets', 'lum', 'lune', 'devant'].forEach(load);
    const N = o.trio.length, hit = Fete.coups(N), top = 100 + o.plus, H = (h - top - 40) / N, FONT = `KHautText, ${SYS}`, z = Math.min(1, H / 200, w / 390 + .06) * 176, INK = '#fff4ea';
    g.globalAlpha = 1; g.drawImage(backdrop(w, h), 0, 0, w, h);
    g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `400 ${19 * o.ech}px ${FONT}`; g.globalAlpha = out((t - .28) / .3);
    g.fillText(`${o.score - o.trio.length + hit.filter(x => t >= x).length} / ${o.total}`, 28, 75 + o.plus);
    o.trio.forEach((p, i) => {
      const y = top + H * i, s = t - hit[i], a = out((t - .28 - i * .06) / .3), max = w - z - 38;
      g.save(); g.translate(0, y + H / 2 + 6);
      emoji(g, p.emoji, 47, -30, 36, a); g.globalAlpha = a; g.fillStyle = INK; g.textAlign = 'left';
      let size = 24, lines; do { g.font = `400 ${size}px ${FONT}`; lines = wrap(g, p.name, max); } while ((lines.length > 3 || lines.some(l => g.measureText(l).width > max)) && --size > 12);
      lines.forEach((l, j) => g.fillText(l, 28, 12 + j * size * 1.17));
      if (p.desc) { let k = 15; do g.font = `400 ${k}px ${FONT}`; while (g.measureText(p.desc).width > max + 6 && --k > 11); g.fillText(p.desc, 28, 18 + lines.length * size * 1.17); }
      g.restore();
      if (s < -.16) return;
      // L'objet monte de son nuage, dépasse un peu, puis se pose ; ses fenêtres s'allument ensuite.
      const u = clamp((s + .16) / .5), b = 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2, X = w - 6 - z / 2, Y = y + H / 2;
      g.save(); g.translate(X, Y); g.globalAlpha = clamp(u * 4); g.translate(0, (1 - b) * z * .34); g.scale(.72 + .28 * b, .72 + .28 * b);
      const spr = (img, k, q = 1) => { if (img && q > 0) { const f = g.globalAlpha; g.globalAlpha = f * q; g.drawImage(img, k * 340, 0, 340, 340, -z / 2, -z / 2, z, z); g.globalAlpha = f; } };
      if (i % 3 === 0) { const m = tint('lune', 'fin'); if (m) { const R = z * .39; g.save(); g.translate(0, -z * .1); g.rotate((1 - b) * .5 - .1); g.drawImage(m, -R, -R, R * 2, R * 2); g.restore(); } }
      spr(pic.objets, i % 3);
      if (i % 3 && pic.lum) for (let k = 0; k < 6; k++) { const q = clamp((s - .16 - (k * 5 % 6) * .07) / .1); if (q > 0) { g.save(); g.beginPath(); g.rect(-z / 2, -z / 2 + z * k / 9, z, z / 9 + .3); g.clip(); spr(pic.lum, i % 3 - 1, q); g.restore(); } }
      g.restore();
      const f = 1 - clamp((s - .1) / .7); if (s > 0 && f > 0) { const r = dice(5 + i * 7), P = new Path2D(STAR); g.fillStyle = '#fff3cf'; for (let k = 0; k < 9; k++) { const q = -Math.PI * (r() * 1.1 - .05), R = z * (.34 + .28 * r()) * (.7 + .5 * out(s / .5)), e = .35 + r() * .7; g.save(); g.globalAlpha = f; g.translate(X + Math.cos(q) * R, Y - z * .06 + Math.sin(q) * R * .8); g.scale(e, e); g.fill(P); g.restore(); } }
    });
    g.globalAlpha = 1;
  }
  /* ---------- La grande fête : la lune se lève sur le quartier, chaque lieu devient une étoile, un trait les relie ---------- */
  let lueur = null, acquis = null;
  function halo() { if (lueur) return lueur; lueur = mk(128, 128); const g = lueur.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 'rgba(255,244,214,1)'], [.18, 'rgba(255,226,170,.62)'], [.5, 'rgba(255,186,150,.2)'], [1, 'rgba(255,170,150,0)']].forEach(([a, c]) => q.addColorStop(a, c)); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return lueur; }
  function grande(g, w, h, t, o, { out, emoji, wrap, semis, tombe, rangs, SYS }) {
    ['fond', 'fen', 'lune', 'devant'].forEach(load);
    const N = o.trio.length, FONT = `KHautText, ${SYS}`, k = w / 390, H = 340 * k, Y = h - H + 26 * k, bas = h - 292 * k, S = semis(N, 14, 196, w - 28, bas - 196, 92, true), hit = tombe(N, S.c), T = hit[N - 1], r = dice(23);
    g.globalAlpha = 1; g.drawImage(backdrop(w, h), 0, 0, w, h);
    // La lune, d'abord cachée derrière les tours.
    const u = out((t - .15) / (T + .2)), haut = 196, R = Math.min(152 * k, (bas - haut) * .56), mx = w / 2, my = h - H * .55 + ((haut + bas) / 2 + 4 - h + H * .55) * u, gl = halo();
    g.globalAlpha = .5; g.drawImage(gl, mx - R * 2.1, my - R * 2.1, R * 4.2, R * 4.2); g.globalAlpha = 1;
    const m = tint('lune', 'fin'); if (m) { g.save(); g.translate(mx, my); g.rotate((1 - u) * .7 - .1); g.drawImage(m, -R, -R, 2 * R, 2 * R); g.restore(); }
    g.globalAlpha = .4 * clamp((t - .7) / .8); g.fillStyle = '#3c1470'; g.beginPath(); g.arc(mx, my, R * .995, 0, 7); g.fill(); // la lune baisse un peu : les étoiles se lisent dessus
    // Le ciel des lieux.
    const P = o.trio.map((_, i) => { const [x, y] = S.at(i), a = r() * 7, d = N < 3 ? 0 : S.s * .17; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; }), Z = S.s * .5;
    // Un trait puis une étoile par lieu. Ce qui ne bouge plus est gardé sur un calque : cent lieux coûtent autant que dix.
    const E = Z * .98, trait = (c, i, q) => { const [a, b] = P[i - 1], [x, y] = P[i], l = Math.hypot(x - a, y - b), e = Math.min(.42, Z * .8 / l), f = e + (1 - 2 * e) * q; c.lineCap = 'round'; c.strokeStyle = '#fff1cf'; c.lineWidth = Math.max(1, S.s * .028); c.shadowColor = '#ffd9a0'; c.shadowBlur = 7; c.globalAlpha = .95; c.beginPath(); c.moveTo(a + (x - a) * e, b + (y - b) * e); c.lineTo(a + (x - a) * f, b + (y - b) * f); c.stroke(); c.shadowBlur = 0; };
    const B = rangs(g, o, w, h, S, hit, t, (c, i) => { const [x, y] = P[i], L = Z * 2.3; if (i) trait(c, i, 1); c.globalAlpha = .5; c.drawImage(gl, x - L / 2, y - L / 2, L, L); emoji(c, o.trio[i].emoji, x, y, E); });
    if (B) B.montre(g, .7, (l, s) => { g.globalAlpha = out(s / .3); B.rangee(g, l, (1 - out(s / .4)) * S.dy * .5); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .9 * (1 - clamp(s / .7)); B.rangee(g, l, (1 - out(s / .4)) * S.dy * .5); }); // une rangée s'allume d'un coup, puis se calme
    else {
    if (!acquis || acquis.o !== o || acquis.w !== w || acquis.h !== h) { const z = Math.min(3, devicePixelRatio || 1); acquis = { o, w, h, n: 0, c: mk(w * z, h * z) }; acquis.g = acquis.c.getContext('2d'); acquis.g.scale(z, z); }
    while (acquis.n < N && t - hit[acquis.n] > .85) { const i = acquis.n++, [x, y] = P[i], c = acquis.g, L = Z * 2.3; if (i) trait(c, i, 1); c.globalAlpha = .5; c.drawImage(gl, x - L / 2, y - L / 2, L, L); emoji(c, o.trio[i].emoji, x, y, E); }
    clearTimeout(acquis.fin); { const moi = acquis; moi.fin = setTimeout(() => { moi.c.width = 0; if (acquis === moi) acquis = null; }, 1500); }
    g.globalAlpha = 1; g.drawImage(acquis.c, 0, 0, w, h);
    for (let i = Math.max(1, acquis.n); i < N; i++) { const q = clamp((t - hit[i - 1]) / Math.max(.05, hit[i] - hit[i - 1])); if (!q) break; trait(g, i, q); }
    }
    // Les tours et leurs nuages, puis les fenêtres : les dernières s'allument avec le dernier lieu.
    const f = tint('fond', 'fin'); g.globalAlpha = 1; if (f) g.drawImage(f, 0, Y, w, H);
    if (pic.fen) { const s = w / 780; FEN.forEach((l, i) => { const q = clamp((t - .7 - i * (T - .4) / 12) / .12); if (q) { g.globalAlpha = q; l.forEach(([x, y, a, b]) => g.drawImage(pic.fen, x, y, a, b, x * s, Y + (y + Y0) * s, a * s, b * s)); } }); g.globalAlpha = 1; g.drawImage(pic.fen, 452, 150 - Y0, 136, 114, 452 * s, Y + 150 * s, 136 * s, 114 * s);
      g.fillStyle = '#5a2470'; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = hit.filter(x => t >= x).length; let z = 27 * k; const txt = `${o.total - N + n}/${o.total}`; do g.font = `400 ${z}px ${FONT}`; while (g.measureText(txt).width > 60 * k && --z > 9); g.fillText(txt, 520 * s, Y + 208 * s); }
    if (B) { if (t > T + .5) { g.globalCompositeOperation = 'lighter'; B.chacune(g, l => { const pul = Math.max(0, Math.sin((t - T) * 3.4 - l * 6.3 / B.l)) ** 4; if (pul > .04) { g.globalAlpha = pul * .6; B.rangee(g, l); } }); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; } }
    else P.forEach(([x, y], i) => {
      const s = t - hit[i]; if (s < 0) return;
      if (i < acquis.n) { const pul = t > T + .5 ? Math.max(0, Math.sin((t - T) * 3.4 - i * 6.3 / N)) ** 4 : 0; if (pul > .04) { const L = Z * 3; g.globalAlpha = pul * .55; g.globalCompositeOperation = 'lighter'; g.drawImage(gl, x - L / 2, y - L / 2, L, L); g.globalCompositeOperation = 'source-over'; } return; } // une lueur court le long du trait
      const b = out(s / .4) + .64 * Math.sin(clamp(s / .4) * Math.PI) * (1 - clamp(s / .4)), vif = 1 - clamp(s / .85), L = Z * (2.3 + vif * 1.5);
      g.globalAlpha = .5 + vif * .5; g.drawImage(gl, x - L / 2, y - L / 2, L, L); emoji(g, o.trio[i].emoji, x, y, E * b);
      if (vif > 0 && S.s > 34) { const st = new Path2D(STAR); g.fillStyle = '#fff6da'; for (let j = 0; j < 6; j++) { const a = j * 1.047 + i, D = Z * (.6 + .7 * out(s / .6)), e = S.s / 92 * (.5 + (j % 3) * .24); g.save(); g.globalAlpha = vif; g.translate(x + Math.cos(a) * D, y + Math.sin(a) * D); g.scale(e, e); g.fill(st); g.restore(); } }
    });
    // Étoiles filantes, une fois la liste au complet.
    for (let j = 0; j < 5; j++) { const s = (t - T - .3 - j * .55) / .7; if (s <= 0 || s >= 1) continue; const x = w * (.95 - .2 * (j * 3 % 5) / 1.6) - s * w * .5, y = 172 + (j * 47 % 80) + s * w * .24, q = g.createLinearGradient(x, y, x + 74, y - 35); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,220,230,0)'); g.globalAlpha = Math.sin(s * Math.PI); g.strokeStyle = q; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 74, y - 35); g.stroke(); }
    const a = out((t - .35) / .5); g.globalAlpha = a; g.fillStyle = '#fff4ea'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let z = 33; do g.font = `400 ${z}px ${FONT}`; while (g.measureText(o.titre).width > w - 40 && --z > 14); g.fillText(o.titre, w / 2, 122 + 14 * (1 - a)); z = 17; do g.font = `400 ${z}px ${FONT}`; while (g.measureText(o.sous).width > w - 44 && --z > 10); g.fillText(o.sous, w / 2, 152 + 14 * (1 - a)); g.globalAlpha = 1;
  }
  // Les nuages du passage, prêts avant qu'on choisisse ce style.
  const pret = () => load('devant').then(() => tint('devant', 'fin'));
  return { decor, paint, cut, band, bank, fin, grande, pret };
})();
