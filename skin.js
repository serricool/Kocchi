/* Styles : la disposition et les couleurs chaud / froid ne changent pas, seul l'habillage change. */
const Skin = (() => {
  const NAMES = { chiffre: 'Le chiffre', pixel: 'Pixel', manga: 'Manga', lahaut: 'Là-haut', maillot: 'Maillot', estampe: 'Estampe', ...Styles.each('label') };
  const NS = 'http://www.w3.org/2000/svg';
  const S = (tag, props = {}, ...kids) => { const n = document.createElementNS(NS, tag); for (const k in props) n.setAttribute(k, props[k]); n.append(...kids); return n; };
  const mix = (a, b, x) => a.map((v, i) => v + (b[i] - v) * x), css = c => `rgb(${c.map(Math.round).join(',')})`;
  const clamp = x => Math.max(0, Math.min(1, x));
  let name = 'chiffre', deco = null, seenKey = '', lastKey = '', arrowKey = '';
  const $ = id => document.getElementById(id);

  /* ---------- Pixel : le voyageur marche vers le lieu ---------- */
  const cells = {}, PAL = WALKER.pal.map(h => '#' + h);
  function sprite(k) {
    if (cells[k]) return cells[k];
    const [x, y, w, r] = WALKER.art[k], c = document.createElement('canvas'), list = [];
    for (const [, l, n] of r.matchAll(/([a-z.])(\d*)/g)) for (let j = +n || 1; j--;) list.push(l);
    c.width = w; c.height = list.length / w;
    const g = c.getContext('2d');
    list.forEach((l, q) => { if (l !== '.') { g.fillStyle = PAL[l.charCodeAt(0) - 97]; g.fillRect(q % w, Math.floor(q / w), 1, 1); } });
    return cells[k] = { c, x, y, h: c.height };
  }
  const GAIT = 'F12B45', NEAR = ['aB', 'aM', 'aM', 'aF', 'aM', 'aM'], FAR = ['fF', 'fM', 'fM', 'fB', 'fM', 'fM'];
  function man(g, X, ground, phase) {
    const L = 'legL' + GAIT[(phase + 3) % 6], R = 'legR' + GAIT[phase], low = k => sprite(k).y + sprite(k).h, y = ground - Math.max(low(L), low(R));
    [FAR[phase], L, R, 'core', NEAR[phase]].forEach(k => { const s = sprite(k); g.drawImage(s.c, X - 33 + s.x, y + s.y); });
  }
  const emo = {};
  // L'emoji du téléphone, réduit à une vingtaine de carreaux.
  function pixEmoji(e, n = 22) {
    if (emo[e + n]) return emo[e + n];
    const big = document.createElement('canvas'), c = document.createElement('canvas'), z = 8;
    big.width = big.height = n * z; c.width = c.height = n;
    const b = big.getContext('2d', { willReadFrequently: true }), g = c.getContext('2d');
    b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillStyle = '#000'; b.font = `${n * z * .84}px -apple-system, system-ui, sans-serif`;
    b.fillText(e, n * z / 2, n * z * .54);
    const d = b.getImageData(0, 0, n * z, n * z).data;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let r = 0, v = 0, u = 0, a = 0;
      for (let j = 0; j < z; j++) for (let i = 0; i < z; i++) { const q = ((y * z + j) * n * z + x * z + i) * 4, k = d[q + 3]; r += d[q] * k; v += d[q + 1] * k; u += d[q + 2] * k; a += k; }
      if (a / (z * z) > 120) { const f = t => Math.min(255, Math.round(t / a / 24) * 24); g.fillStyle = `rgb(${f(r)},${f(v)},${f(u)})`; g.fillRect(x, y, 1, 1); }
    }
    return emo[e + n] = c;
  }
  const K = '#21121e';
  const box = (g, x, y, w, h, c, o = K) => { g.fillStyle = o; g.fillRect(x, y, w, h); g.fillStyle = c; g.fillRect(x + 1, y + 1, w - 2, h - 2); };
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const scroll = d => Math.round(84 * Math.log2(3000 / Math.max(8, Math.min(3000, d))));
  const END = DecorPixel.END, GW = DecorPixel.GW;
  let GH = 634, FLOOR = 510, LOW = 36; // en carreaux ; recalculés selon l'écran
  // L'emoji cerné de blanc, comme un objet à ramasser.
  const items = {};
  function pickup(e) {
    if (items[e]) return items[e];
    const m = pixEmoji(e, 34), c = document.createElement('canvas'), w = document.createElement('canvas'); c.width = c.height = w.width = w.height = 40;
    const g = c.getContext('2d'), h = w.getContext('2d'); h.drawImage(m, 3, 3); h.globalCompositeOperation = 'source-in';
    const ring = (color, R) => { h.fillStyle = color; h.fillRect(0, 0, 40, 40); for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) if (Math.abs(x) + Math.abs(y) <= R + 1) g.drawImage(w, x, y); };
    ring(K, 3); ring('#fff', 2); g.drawImage(m, 3, 3);
    return items[e] = c;
  }
  function bubble(g, x, y) { box(g, x, y, 13, 17, '#fff'); r(g, K, x + 2, y + 17, 5, 1); r(g, '#fff', x + 3, y + 16, 3, 2); r(g, K, x + 3, y + 18, 3, 1); r(g, '#d61208', x + 5, y + 3, 3, 7); r(g, '#d61208', x + 5, y + 12, 3, 2); }
  // Ombre au pied, et reflet dans le sol mouillé la nuit.
  function shade(g, x, w, draw) { r(g, 'rgba(24,12,38,.34)', x + 2, FLOOR + 4, w - 4, 4); r(g, 'rgba(24,12,38,.34)', x, FLOOR + 5, w, 2); if (DecorPixel.isNight()) { g.save(); g.beginPath(); g.rect(0, FLOOR + 8, GW, 18); g.clip(); g.globalAlpha = .26; g.translate(0, 2 * FLOOR + 12); g.scale(1, -1); draw(); g.restore(); } draw(); }
  function scene(g, d, base, e, here) {
    const s = scroll(d), F = FLOOR;
    DecorPixel.back(g, s, base);
    const phase = d <= 8 || here ? 0 : ((Math.floor(-d / .75) % 6) + 6) % 6, at = 92 + Math.round((END - s) * .55), hop = [0, 1, 2, 2, 1, 0][phase];
    if (at < GW) shade(g, at + 7, 26, () => g.drawImage(pickup(e), at, F - 40 - hop));
    if (here) { [[-7, 4], [42, 0], [-9, 26], [45, 22], [18, -12]].forEach(([x, y]) => { r(g, K, at + x - 1, F - 42 + y, 5, 9); r(g, K, at + x - 3, F - 40 + y, 9, 5); r(g, '#ffd60a', at + x, F - 41 + y, 3, 7); r(g, '#ffd60a', at + x - 2, F - 39 + y, 7, 3); r(g, '#fff6c0', at + x, F - 39 + y, 3, 3); }); }
    shade(g, 42, 24, () => man(g, 52, F + 6, phase));
    if (here) bubble(g, 58, F - 77);
    DecorPixel.panel(g, 6, GH - LOW - 62, GW - 12, 73);
  }
  const shift = c => c === '#ffffff' ? ['#ffffff', '#ffe0d2', '#7d0a04'] : ['#123f68', '#07263f', '#fff5eb'];
  function pixArrow(g, deg, color) {
    const n = 33, z = 118 / 27, a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), P = [[50, 0], [92, 96], [50, 74], [8, 96]], on = new Uint8Array(n * n), [hi, lo, rim] = shift(color);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x + .5 - n / 2) * z, v = (y + .5 - n / 2) * z, X = 50 + u * c + v * s, Y = 50 - u * s + v * c;
      let q = false;
      for (let i = 0, j = 3; i < 4; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if (yi > Y !== yj > Y && X < (xj - xi) * (Y - yi) / (yj - yi) + xi) q = !q; }
      if (q) on[y * n + x] = X < 50 ? 1 : 2;
    }
    g.clearRect(0, 0, n, n);
    const at = (x, y) => x >= 0 && y >= 0 && x < n && y < n ? on[y * n + x] : 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = at(x, y);
      if (v) { g.fillStyle = v === 1 ? hi : lo; g.fillRect(x, y, 1, 1); }
      else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) { g.fillStyle = rim; g.fillRect(x, y, 1, 1); }
    }
  }

  /* ---------- Branchements ---------- */
  // Le décor pixel suit la taille de l'écran : la rue se pose juste au-dessus du nom.
  function measure() {
    const z = GW / document.documentElement.clientWidth, h = Math.round(document.body.clientHeight * z);
    LOW = Math.round((parseFloat(getComputedStyle(deco).scrollMarginBottom) || 48) * z);
    if (h > 200) { GH = h; FLOOR = GH - LOW - 92; }
    DecorPixel.size(GH, FLOOR, LOW);
    deco.width = GW; deco.height = GH; seenKey = lastKey = '';
  }
  addEventListener('resize', () => { if (name === 'pixel') measure(); });
  const step = (n, k, v) => { if (n[k] !== v) n[k] = v; };
  function set(n) {
    name = NAMES[n] ? n : 'chiffre'; document.body.dataset.skin = name; seenKey = lastKey = arrowKey = '';
    // La police du style est prête avant le premier nombre.
    const font = { pixel: ['KPixel', 'KPixelText'], manga: ['KManga'], lahaut: ['KHaut', 'KHautText'], maillot: ['KMaillot', 'KMaillotTrait', 'KMaillotText'], estampe: ['KEstampe'], ...Styles.each('fonts') }[name] || [];
    if (document.fonts) font.forEach(f => document.fonts.load(`40px ${f}`, '0123é').catch(() => {}));
    if (deco) deco.remove(); deco = null;
    const make = { chiffre: Chiffre.make, estampe: Estampe.decor, manga: Manga.make, lahaut: Lahaut.decor, maillot: Maillot.deco, ...Styles.each('make'), pixel: () => document.createElement('canvas') }[name];
    if (make) { deco = make(); deco.id = 'deco'; deco.setAttribute('aria-hidden', 'true'); $('qbg').after(deco); if (name === 'pixel') measure(); }
    const old = $('pixarrow'); if (old) old.remove();
    if (name === 'pixel') { const c = document.createElement('canvas'); c.id = 'pixarrow'; c.width = c.height = 33; $('arrow').append(c); }
  }
  function band(b, d, color, ink) {
    if (b.dataset.key !== color + name) { b.style.setProperty('--h', color); b.style.setProperty('--ink', ink); }
    const n = b.querySelector('.big'); step(n.dataset, 'n', n.textContent); step(b.dataset, 'hot', String(ink === '#ffffff')); if (b.previousSibling) step(b.dataset, 'upHot', b.previousSibling.dataset.hot || '');
    const veil = b.querySelector('.side > canvas'); if (veil && name !== 'lahaut' && !veil.dataset.garde) veil.remove();
    const key = color + name; if (b.dataset.key === key && (!b.previousSibling || b.dataset.up === b.previousSibling.dataset.key)) return;
    b.dataset.key = key; if (b.previousSibling) b.dataset.up = b.previousSibling.dataset.key;
    const i = [...b.parentNode.children].indexOf(b);
    if (!b.querySelector('.cut') || b.querySelector('.cut').dataset.for !== name) { const old = b.querySelector('.cut'); if (old) old.remove(); b.prepend(Decors.cut(name, i)); }
    if (i) b.style.setProperty('--p', b.previousSibling.style.getPropertyValue('--h'));
    if (name === 'pixel') { const e = b.querySelector('.emo'); if (!e.dataset.px) { e.dataset.px = e.textContent; const c = pickup(e.textContent), k = document.createElement('canvas'); k.width = k.height = c.width; k.getContext('2d').drawImage(c, 0, 0); e.replaceChildren(k); const f = DecorPixel.frieze(i); f.className = 'frise'; b.prepend(f); } }
    if (name === 'lahaut') Lahaut.band(b, d);
    if (Styles.all[name] && Styles.all[name].band) Styles.all[name].band(b, { d, i, color, ink });
    if (name === 'maillot') { const e = b.querySelector('.emo'); if (!e.dataset.px) { e.dataset.px = e.textContent; e.replaceChildren(Maillot.mini(e.textContent)); } }
  }
  function quest(d, base, ink, deg, e, here) {
    const q = $('quest'); q.style.setProperty('--h', css(base)); q.style.setProperty('--ink', ink);
    const same = [name, d.toFixed(1), css(base), ink, e, here, name === 'maillot' ? $('qname').textContent : '', Styles.all[name] && deg !== null ? Math.round(deg * 2) : deg === null].join();
    if (name === 'pixel' && deg !== null) { const k = ink + (deg * 2 | 0); if (k !== arrowKey) { arrowKey = k; pixArrow($('pixarrow').getContext('2d'), deg, ink); } }
    if (name === 'chiffre') Chiffre.turn(deco, deg);
    if (Styles.all[name] && Styles.all[name].turn) Styles.all[name].turn(deco, deg); // la flèche tourne sans que la distance change
    if (same === lastKey) return;
    lastKey = same;
    step($('num').dataset, 'n', $('num').textContent); step(q.dataset, 'hot', String(ink === '#ffffff')); step(q.dataset, 'here', String(!!here));
    if (Styles.all[name]) {
      if (deco) stick(d);
      const title = $('qname').querySelector('b');
      Styles.all[name].quest(deco, { d, base, ink, deg, e, here, q, title: title ? title.textContent : '' });
    } else if (name === 'pixel') {
      const key = [scroll(d), Math.floor(d / .75), css(base), e, here].join(); if (key !== seenKey) { seenKey = key; scene(deco.getContext('2d'), d, base, e, here); }
    } else if (name === 'estampe') {
      stick(d); Estampe.quest(deco, { d, base, e, css, mix, clamp });
    } else if (name === 'manga') {
      Manga.quest(deco, d, e, here);
    } else if (name === 'lahaut') {
      stick(d); Lahaut.paint(deco, d, e);
    } else if (name === 'maillot') {
      stick(d); const title = $('qname').querySelector('b'); Maillot.quest(deco, d, e, title ? title.textContent : '');
    }
  }
  // Là-haut : chiffres toujours aussi hauts, leur largeur s'ajuste à l'écran (largeurs de la police).
  const WIDE = { 1: 0.287, 2: 0.386, 3: 0.37, 4: 0.393, 5: 0.386, 6: 0.389, 7: 0.362, 8: 0.402, 9: 0.389, ',': 0.243, '…': 0.729, '\u00a0': 0.14 };
  const fit = t => Styles.all[name] && Styles.all[name].fit ? Styles.all[name].fit(t, parseFloat(getComputedStyle($('num')).fontSize)) : name !== 'lahaut' ? 0 : Math.min(1.25, (innerWidth - 44) / (parseFloat(getComputedStyle($('num')).fontSize) * [...t].reduce((a, c) => a + (WIDE[c] || 0.396), 0)));
  // Éclats et étoiles : ils apparaissent à leur distance, avec une petite marge pour ne pas clignoter.
  function stick(d) { deco.querySelectorAll('.stick').forEach(n => { const at = +n.dataset.at, on = n.classList.contains('on'); if (on ? d > at * 1.12 : d <= at) n.classList.toggle('on'); }); }
  return { set, band, quest, fit, item: pickup, NAMES, get name() { return name; } };
})();
