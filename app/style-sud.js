/* © 2026 Léo Fournier. All rights reserved. */
/* Plein sud : la plage. Tout ce qui est propre au style (décor, bandes, page de fin, passages, sons).
   Le décor ne défile jamais : c'est la lumière qui avance. Plus on approche, plus le soleil descend vers la mer.
   La mer, le poste de secours, le voilier, le palmier et les planches sont modelés et encrés par notre propre moteur, à trois heures du jour. */
(() => {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const clamp = x => Math.max(0, Math.min(1, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), rgba = (c, a = 1) => `rgba(${c.map(Math.round).join()},${a})`;
  const set = (n, p, v) => { if (n.style[p] !== v) n.style[p] = v; };

  /* ---------- Humeurs : froid (matin turquoise), tiède (fin d'après-midi orange), chaud (couchant rouge et rose) ---------- */
  const TON = {
    ciel: [['#5b86d2', '#7f98e2', '#a9a2e8', '#deaee0', '#ffc9c0'], ['#ec5a22', '#f67628', '#ff9636', '#ffb858', '#ffe0a0'], ['#c4175a', '#ea2f45', '#fb5a3c', '#ff8f3e', '#ffc55e']],
    haut: ['#8f97e0', '#dd4f56', '#b51d63'], bas: ['#f3b3d3', '#ffbe74', '#ff6a55'], soleil: ['#ffe6dc', '#fff2bc', '#ffeaa0'],
    ombre: ['#4552ad', '#b23b2a', '#7d0a48'], encre: ['#1b1240', '#2b0f38', '#2a0830'], nuit: ['#342878', '#78243c', '#5c0e48'],
    tranche: ['#ff5a8c', '#ff3b6a', '#ff3b6a'], voile: ['#e6e4ff', '#ffe3bd', '#ffdcae'], eclat: ['#dffcff', '#fff0c8', '#ffe2a6']
  };
  const HEURES = ['froid', 'tiede', 'chaud'], PUR = { froid: [0, 0], tiede: [1, 0], chaud: [1, 1] };
  const PART = [0, .3, .58, .8, 1], HZ = 509; // l'horizon, sur un dessin de 390 x 844
  // Part de tiède et de chaud selon la distance, par petits crans : les images changent rarement, l'œil ne voit qu'un fondu.
  const mood = d => [Math.round(smooth(600, 260, d) * 12) / 12, Math.round(smooth(64, 51, d) * 6) / 6];
  const mix3 = ([a, b, c], [t, k]) => a.map((v, i) => { v += (b[i] - v) * t; return v + (c[i] - v) * k; });
  const ton = (k, m) => mix3(TON[k].map(hex), m);
  // La place du soleil et sa taille, en continu : c'est lui qui dit si l'on s'approche.
  const COURSE = [[5, 200, 502, 86], [22, 205, 470, 78], [64, 226, 410, 62], [260, 262, 330, 42], [600, 286, 170, 24], [2500, 292, 140, 20]];
  function astre(d) {
    const i = Math.max(1, COURSE.findIndex(c => c[0] >= d)), a = COURSE[i - 1], b = COURSE[i], k = d >= 2500 ? 1 : clamp((Math.log(Math.max(d, 1)) - Math.log(a[0])) / (Math.log(b[0]) - Math.log(a[0])));
    return d >= 2500 ? COURSE[5].slice(1) : [1, 2, 3].map(j => a[j] + (b[j] - a[j]) * k);
  }
  // Le ciel d'une heure, jusqu'à l'horizon placé à y.
  const degrade = (i, y) => `linear-gradient(${PART.map((p, j) => `${TON.ciel[i][j]} ${(p * y).toFixed(1)}px`).join()})`;

  /* ---------- Images ---------- */
  const FILE = { nuages: 'app/sud-nuages.webp', fin: 'app/plage-fin.webp', planches: 'app/plage-planches.webp' };
  HEURES.forEach(k => { FILE['mer-' + k] = `app/plage-mer-${k}.webp`; FILE['objets-' + k] = `app/plage-objets-${k}.webp`; });
  const pic = {}, wait = {}, done = {}, SCENE = ['nuages', ...HEURES.flatMap(k => ['mer-' + k, 'objets-' + k])];
  const load = k => wait[k] = wait[k] || new Promise(r => { const i = new Image(); i.onload = () => { pic[k] = i; r(i); }; i.onerror = () => { delete wait[k]; r(null); }; i.src = FILE[k]; });
  // Dans chaque planche d'objets : ce qui est devant, le voilier, le palmier (place dans l'image, puis place dans le décor).
  const COUPE = { avant: [0, 0, 780, 624, 0, 429, 390, 312], voile: [0, 626, 157, 191, 104, 429.5, 78.5, 95.5], palme: [300, 626, 260, 528, 340, 72, 130, 264] };
  // Une image dans l'humeur du moment.
  function blend(g, k, [t, c], ...at) {
    const put = (m, a) => { const i = a > 0 && pic[`${k}-${m}`]; if (i) { g.globalAlpha = a; g.drawImage(i, ...at); } };
    if (c < 1) { if (t < 1) put('froid', 1); put('tiede', t); }
    put('chaud', c); g.globalAlpha = 1;
  }
  // Les nuages : l'image ne donne que leur épaisseur et leur liseré ; coloriés une fois par humeur.
  function coton(k) {
    const W = pic.nuages.width, H = pic.nuages.height, c = mk(W, H), x = c.getContext('2d', { willReadFrequently: true }), m = PUR[k]; x.drawImage(pic.nuages, 0, 0);
    const im = x.getImageData(0, 0, W, H), d = im.data, A = ton('haut', m), B = ton('bas', m), S = ton('soleil', m).map((v, i) => B[i] * .45 + v * .55);
    for (let y = 0, j = 0; y < H; y++) {
      const q = smooth(.25, .95, y / H), C = A.map((v, i) => v + (B[i] - v) * q);
      for (let X = 0; X < W; X++, j += 4) { const v = d[j]; if (v < 6) { d[j + 3] = 0; continue; } const e = Math.max(0, v - 156) / 99; for (let i = 0; i < 3; i++) d[j + i] = C[i] + (S[i] - C[i]) * e; d[j + 3] = (Math.min(1, v / 153) * .47 * (1 - e) + e * .62) * 255; }
    }
    x.putImageData(im, 0, 0); return c;
  }
  const nuage = k => done[k] = done[k] || coton(k);
  function nuages(g, [t, c], w, h) {
    if (!pic.nuages) return;
    [['froid', (1 - t) * (1 - c)], ['tiede', t * (1 - c)], ['chaud', c]].forEach(([k, a]) => { if (a > 0) { g.globalAlpha = a; g.drawImage(nuage(k), 0, 0, w, h); } }); g.globalAlpha = 1;
  }
  const disque = (c, r, f = 1) => [[0, .5 * f], [.4, .18 * f], [1, 0]].map(([p, a]) => [p, rgba(c, a)]);
  function soleil(g, m, x, y, r) {
    const c = ton('soleil', m), q = g.createRadialGradient(x, y, r, x, y, r * 3.4); disque(c).forEach(s => q.addColorStop(...s));
    g.fillStyle = q; g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8); g.fillStyle = rgba(c.map(v => v * .75 + 64)); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  function emoji(g, e, x, y, s) { g.fillStyle = '#000'; Emojis.trace(g, e, x, y, s); }

  /* ---------- L'écran de la flèche ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, c, ...kids) => { const n = document.createElement(tag); n.className = c; n.append(...kids); return n; };
  const trace = (c, box, inner) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', c); s.setAttribute('viewBox', box); s.innerHTML = inner; return s; };
  const des = q => () => (q = q * 16807 % 2147483647) / 2147483647;
  // Les reflets : de petites lames de lumière, serrées à l'horizon, larges près du bord, plus nombreuses sous le soleil.
  function lames(seed) {
    const r = des(seed); let t = '';
    for (let i = 0; i < 46; i++) { const z = r() ** 1.5, y = 3 + z * 104, w = (4 + z * 22) * (.6 + r() * .8), h = .55 + z * 1.7, x = i % 3 ? 212 + (r() - .5) * (90 + z * 150) : r() * 390; t += `M${(x - w).toFixed(1)} ${y.toFixed(1)}q${(w * .5).toFixed(1)} ${(-h).toFixed(2)} ${w.toFixed(1)} ${(-h * .7).toFixed(2)}t${w.toFixed(1)} ${(h * .7).toFixed(2)}q${(-w * .6).toFixed(1)} ${(h * .9).toFixed(2)} ${(-w).toFixed(1)} ${(h * .5).toFixed(2)}t${(-w).toFixed(1)} ${(-h * .5).toFixed(2)}z`; }
    return `<path d="${t}"/>`;
  }
  // Le bord de l'eau : une nappe claire et son ourlet d'écume, au trait irrégulier.
  function ourlet() {
    const y = x => 12 + Math.sin(x * .021 + 1) * 3.4 + Math.sin(x * .063) * 1.4 + Math.sin(x * .17) * .5, pts = f => { let s = ''; for (let x = -20; x <= 410; x += 5) s += `L${x} ${(y(x) + f(x)).toFixed(1)}`; return s; }, back = f => { let s = ''; for (let x = 410; x >= -20; x -= 5) s += `L${x} ${(y(x) + f(x)).toFixed(1)}`; return s; };
    const e = x => 2.2 + Math.sin(x * .09 + 2) * 1 + Math.sin(x * .23) * .6;
    return `<path class="nappe" d="M-20 -8${pts(() => 0)}L410 -8Z"/><path class="ecume" d="M-20 12${pts(e)}${back(x => -e(x) * .5)}Z"/><path class="ecume fine" d="M-20 4${pts(x => -8.5 + Math.sin(x * .05) * 1.6)}${back(x => -9.6 + Math.sin(x * .05) * 1.6 - Math.max(0, Math.sin(x * .13)) * .9)}Z"/>`;
  }
  const POINTE = [[0, -1.1], [.86, .86], [0, .44], [-.86, .86]];
  function fleche(svg, deg) {
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), Z = 66, E = 10, T = POINTE.map(([u, v]) => [(u * c - v * s) * Z, (u * s + v * c) * Z]), B = T.map(([x, y]) => [x, y + E]);
    const d = l => 'M' + l.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z', p = svg.children;
    const sens = l => l.reduce((n, q, i) => { const r = l[(i + 1) % l.length]; return n + q[0] * r[1] - r[0] * q[1]; }, 0) < 0 ? l.slice().reverse() : l; // même sens partout, sinon les faces se trouent
    p[0].setAttribute('d', d(T)); p[1].setAttribute('d', T.map((q, i) => d(sens([q, T[(i + 1) % 4], B[(i + 1) % 4], B[i]]))).join('') + d(sens(B))); p[2].setAttribute('d', d(T));
  }
  const pile = c => el('div', 'pile ' + c, ...HEURES.map((k, i) => { const n = el('i', k), [x, y, w, h, X, Y, W, H] = COUPE[c] || [0, 0, 780, 678, 0, 505, 390, 339]; Object.assign(n.style, { background: `url(${FILE[(c === 'mer' ? 'mer-' : 'objets-') + k]}) ${-x / 2}px ${-y / 2}px / 390px auto no-repeat`, ...(c === 'voile' ? {} : { left: X + 'px', top: Y + 'px' }), width: W + 'px', height: H + 'px' }); return n; }));
  function make() {
    const barque = el('div', 'barque', el('div', 'houle', pile('voile'), el('b', 'embleme')));
    const box = el('div', '', el('div', 'ciel', el('div', 'pile fond', ...HEURES.map(k => el('i', k))), el('i', 'astre'), el('div', 'pile coton', ...HEURES.map(k => { const c = mk(585, 705); c.className = k; return c; }))),
      el('div', 'avance', el('div', 'scene', pile('mer'), el('div', 'reflets', trace('un', '0 0 390 112', lames(41)), trace('deux', '0 0 390 112', lames(97))), barque, trace('ourlet', '0 0 390 30', ourlet()), pile('avant'), pile('palme'),
        trace('dalle', '-130 -110 260 220', '<path class="o" transform="translate(10 24)"/><path class="t"/><path class="f"/>'), el('i', 'bas'))));
    Promise.all(SCENE.map(load)).then(() => { box.querySelectorAll('.coton canvas').forEach((c, i) => setTimeout(() => { if (pic.nuages) c.getContext('2d').drawImage(nuage(HEURES[i]), 0, 0); }, 20 * i)); bandes(); });
    ['fin', 'planches'].forEach(load);
    return box;
  }
  function cadre(box) {
    const W = innerWidth, H = document.body.clientHeight || innerHeight, k = Math.max(W / 390, H / 844), over = 844 * k - H, y = over > 1 ? -over * .72 : 0, key = [W, H].join();
    if (box.cadre === key) return; box.cadre = key; box.k = k; box.x0 = (W - 390 * k) / 2; box.y0 = y; box.hz = HZ * k + y;
    box.querySelector('.scene').style.transform = `translate(${box.x0.toFixed(1)}px, ${y.toFixed(1)}px) scale(${k.toFixed(4)})`;
    box.querySelectorAll('.fond i').forEach((n, i) => { n.style.background = degrade(i, box.hz + 14); });
    box.querySelector('.coton').style.height = (box.hz + 26).toFixed(1) + 'px'; box.air = '';
  }
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  let ici = null;
  function quest(box, o) {
    ici = [box, o]; cadre(box);
    const v = String(document.getElementById('num').textContent.includes(',')); if (o.q.dataset.virgule !== v) o.q.dataset.virgule = v;
    const m = mood(o.d), air = m.join(), $1 = c => box.querySelector(c);
    turn(box, o.deg);
    // Le soleil et le voilier glissent quand on marche ; quand l'écran s'ouvre ou change de lieu, ils sont déjà à leur place.
    box.classList.toggle('vif', box.d !== undefined && Math.abs(o.d - box.d) < 60 && !document.body.classList.contains('busy')); box.d = o.d;
    if (air !== box.air) {
      box.air = air; const q = o.q.style; ['ombre', 'encre', 'tranche', 'voile', 'eclat'].forEach(k => q.setProperty('--' + k, rgba(ton(k, m)))); q.setProperty('--nuit', ton('nuit', m).map(Math.round).join());
      // Les trois heures sont l'une sur l'autre : passer du matin au couchant ne change que leur opacité.
      const plein = [m[1] < 1 && m[0] < 1 ? 1 : 0, m[1] < 1 ? m[0] : 0, m[1]], leger = [1 - Math.max(m[0], m[1]), m[0] * (1 - m[1]), m[1]];
      box.querySelectorAll('.pile').forEach(p => [...p.children].forEach((n, i) => set(n, 'opacity', String(+(p.classList.contains('coton') ? leger : plein)[i].toFixed(3)))));
      const c = ton('soleil', m); $1('.astre').style.background = `radial-gradient(closest-side, ${rgba(c.map(v => v * .75 + 64))} 29.2%, ${disque(c).map(([p, a]) => `${a} ${(29.6 + p * 70.4).toFixed(1)}%`).join()})`;
    }
    const [x, y, r] = astre(o.d); set($1('.astre'), 'transform', `translate(${(box.x0 + x * box.k).toFixed(1)}px, ${(box.y0 + y * box.k).toFixed(1)}px) scale(${(r * box.k / 87.6).toFixed(3)})`);
    // Le voilier rentre au port : il grandit un peu à mesure que l'on approche, l'emoji du lieu sur sa voile.
    const near = 1 - clamp(Math.log(Math.max(o.d, 8) / 8) / Math.log(900 / 8)); set($1('.barque'), 'transform', `translate(${(122 + near * 6).toFixed(1)}px, ${(516 + near * 7).toFixed(1)}px) scale(${(1.08 + near * .42).toFixed(3)})`);
    const b = $1('.embleme'); Emojis.met(b, o.e);
  }
  // L'écran change de taille (barre de Safari, retour du mode paysage) : tout se recale, même à l'arrêt.
  addEventListener('resize', () => { if (ici && ici[0].isConnected) quest(...ici); bandes(); });
  function turn(box, deg) {
    const t = deg === null || deg === undefined ? null : Math.round(deg * 2) / 2; if (t === box.turn) return; box.turn = t;
    const s = box.querySelector('.dalle'); s.classList.toggle('off', t === null); if (t !== null) fleche(s, t);
  }

  /* ---------- Le choix : trois fois la même plage, chacune à son heure ---------- */
  const VUE = [[1.02, 0, 1, 74, [250, 66]], [1.3, 0, -1, 78, [96, 74]], [1.12, 6, 1, 96, [226, 70]]]; // agrandissement, décalage, sens, hauteur du sol, soleil
  const seen = new Map();
  function band(b, o) {
    seen.set(b, o); if (seen.size > 9) seen.forEach((_, old) => { if (old !== b && !old.isConnected) seen.delete(old); });
    const i = Math.max(0, o.i) % 3, m = mood(o.d), air = m.join();
    let c = b.querySelector('.vue');
    if (!c) { c = mk(1, 1); c.className = 'vue'; c.dataset.garde = '1'; b.prepend(el('span', 'ciel'), c); SCENE.forEach(k => load(k).then(bandes)); load('planches'); }
    b.querySelector('.side').dataset.planche = i;
    if (b.air !== air) { b.air = air; ['ombre', 'encre', 'voile'].forEach(k => b.style.setProperty('--' + k, rgba(ton(k, m)))); b.style.setProperty('--nuit', ton('nuit', m).map(Math.round).join()); }
    // Pendant qu'une bande grandit ou rétrécit, son image attend : elle sera refaite à la bonne taille.
    if (document.body.classList.contains('busy')) { clearTimeout(b.tard); b.tard = setTimeout(() => { const o = seen.get(b); if (o && b.isConnected) band(b, o); }, 250); return; }
    const w = b.clientWidth, h = b.clientHeight, key = [air, w, h].join(); if (SCENE.some(k => !pic[k]) || !w || c.dataset.key === key) return; c.dataset.key = key;
    const D = 20, [z, dx, way, sol, sun] = VUE[i], k = w / 390 * z, low = h - sol * h / 281; // l'image dépasse un peu en haut, sous la vague
    c.width = w * 2; c.height = (h + D) * 2; c.style.height = h + D + 'px';
    const g = c.getContext('2d'), G = g.createLinearGradient(0, 0, 0, low + D); g.setTransform(2, 0, 0, 2, 0, 0);
    PART.forEach((p, j) => G.addColorStop(p, rgba(mix3(TON.ciel.map(l => hex(l[j])), m)))); g.fillStyle = G; g.fillRect(0, 0, w, h + D); g.translate(0, D);
    soleil(g, m, sun[0] * w / 390, low - sun[1] * h / 281 * (1 - m[1] * .55), (22 + m[0] * 12 + m[1] * 22) * w / 390);
    g.save(); if (i === 1) { g.translate(w, 0); g.scale(-1, 1); } g.translate(0, low - 420 + i * 14); nuages(g, m, w, 440); g.restore();
    if (way < 0) { g.translate(w, 0); g.scale(-1, 1); }
    g.translate((dx - (z - 1) * 390) * w / 390, low - HZ * k); g.scale(k, k);
    blend(g, 'mer', m, 0, 505, 390, 339);
    if (i !== 1) { const [x, y, W, H, , , L, A] = COUPE.voile, s = i ? .74 : .62; blend(g, 'objets', m, x, y, W, H, i ? 196 : 205, 517 - A * s, L * s, A * s); }
    const [x, y, W, H, ...at] = COUPE.avant; blend(g, 'objets', m, x, y, W, H, ...at);
  }
  const bandes = () => seen.forEach((o, b) => { if (b.isConnected) band(b, o); else seen.delete(b); });
  // La séparation : une vague qui lèche la bande du dessous. Pleine sur toute la jonction, irrégulière sur ses deux bords.
  function vague(W, H, seed, amp = 1) {
    const r = des(seed), a = Array.from({ length: 6 }, () => r() * 6.283), f = (x, i) => (Math.sin(x * .017 + a[i]) * 3.2 + Math.sin(x * .041 + a[i + 1]) * 2 + Math.abs(Math.sin(x * .052 + a[i + 2])) * 3.4) * amp;
    const bord = (y, i, s) => { const l = []; for (let x = -10; x <= W + 10; x += 6) l.push(`${x} ${(y + s * f(x, i)).toFixed(1)}`); return l; }, j = (p, q) => 'M' + p.join('L') + 'L' + q.slice().reverse().join('L') + 'Z';
    let bulles = ''; const n = Math.round(W / 15); for (let i = 0; i < n; i++) { const x = (i + r()) * 15, y = H - 3 * amp + f(x, 1) * .9 + r() * 5 * amp, q = (.7 + r() * 1.5) * Math.sqrt(amp); bulles += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${q.toFixed(1)}"/>`; }
    const e = 5 * amp, haut = bord(e + 2 * amp, 0, -1), bas = bord(H - 9 * amp, 1, 1);
    return `<path d="${j(haut, bas)}" fill="#1fa3b0"/><path d="${j(bord(H * .42, 2, .6), bas)}" fill="#46c5c6"/><path d="${j(bord(H * .5, 3, .5), bord(H * .5 + 1.6 * amp, 2, .4))}" fill="#bff3ea" opacity=".75"/><path d="${j(haut, bord(e + 4.6 * amp, 0, -.75))}" fill="#0d6f86"/><path d="${j(bord(H - 13 * amp, 3, .7), bas)}" fill="#fff8ee"/><g fill="#fff8ee">${bulles}</g>`;
  }

  /* ---------- La fin : trois planches de surf plantées dans le sable, l'une après l'autre ---------- */
  // Pour chaque planche : sa place dans l'image, sa place sur la plage, le milieu de l'emoji et du nom, les couleurs du nom.
  const PLANCHE = [{ s: [0, 0, 207, 685], x: 0, y: 389.5, c: '#fff8ee', o: 'rgba(150,20,50,.55)', k: 53 }, { s: [214, 0, 211, 710], x: 142.5, y: 392.5, c: '#5a1236', o: 'rgba(255,226,150,.6)', k: 52.500 }, { s: [428, 0, 206, 686], x: 287, y: 389.5, c: '#fff8ee', o: 'rgba(8,70,60,.55)', k: 49.500 }];
  // Un seul lieu : la planche du milieu. Deux : celles des côtés, rapprochées.
  const RANG = [0, [PLANCHE[1]], [{ ...PLANCHE[0], x: 45 }, { ...PLANCHE[2], x: 242 }], PLANCHE, ...[4, 5].map(n => Array.from({ length: n }, (_, i) => { const P = PLANCHE[i % 3], e = n > 4 ? .72 : .84, pas = 390 / n; return { ...P, e, x: pas * (i + .5) - P.s[2] / 4 * e, y: 732 - P.s[3] / 2 * e + (i % 2) * -12 }; }))];
  let film = null, clean = 0;
  // Le nom sur la planche : une à quatre lignes, la plus grande taille possible, jamais coupé (un mot trop long est resserré).
  function lignes(g, name, w, h, SYS) {
    for (let size = 24; ; size -= .5) {
      g.font = `400 ${size}px KSudTexte, ${SYS}`; const l = [''];
      name.split(' ').forEach(m => { const e = l[l.length - 1]; if (e && g.measureText(e + ' ' + m).width > w) l.push(m); else l[l.length - 1] = e ? e + ' ' + m : m; });
      if (size <= 10 || l.length * size * 1.12 <= h && l.every(x => g.measureText(x).width <= w)) return { size, l };
    }
  }
  function prepare(w, h, o, SYS) {
    const z = Math.min(2, devicePixelRatio || 2), k = Math.max(w / 390, h / 844), ox = (w - 390 * k) / 2, oy = (h - 844 * k) * .72, m = [1, 1], cote = f => { const c = mk(w * z, h * z), g = c.getContext('2d'); g.scale(z, z); f(g); return c; };
    const fond = cote(g => { const y = HZ * k + oy + 14, q = g.createLinearGradient(0, 0, 0, y); PART.forEach((p, i) => q.addColorStop(p, TON.ciel[2][i])); g.fillStyle = q; g.fillRect(0, 0, w, h); });
    const ciel = cote(g => nuages(g, m, w, HZ * k + oy + 26));
    const plage = cote(g => {
      g.save(); g.translate(ox, oy); g.scale(k, k); if (pic.fin) g.drawImage(pic.fin, 0, 425, 390, 419); g.restore();
      const n = hex(TON.nuit[2]), v = g.createLinearGradient(0, h * .84, 0, h); v.addColorStop(0, rgba(n, 0)); v.addColorStop(1, rgba(n, .82)); g.fillStyle = v; g.fillRect(0, h * .84, w, h * .16);
    });
    const rang = RANG[o.trio.length], planches = o.trio.map((t, i) => {
      const P = rang[i], bord = PLANCHE.findIndex(q => q.c === P.c && q.k === P.k), [sx, sy, sw, sh] = P.s, u = k * z, c = mk(sw / 2 * u, sh / 2 * u), g = c.getContext('2d'); g.scale(u, u); if (pic.planches) g.drawImage(pic.planches, sx, sy, sw, sh, 0, 0, sw / 2, sh / 2);
      const tilt = P.e ? 0 : [-.055, 0, .06][bord]; g.translate(P.k, P.e ? 158 : 175); g.rotate(tilt);
      // L'emoji sur une pastille claire, comme un autocollant de surfeur.
      g.fillStyle = 'rgba(60,8,40,.22)'; g.beginPath(); g.arc(1.5, -69, 27, 0, 7); g.fill(); g.fillStyle = '#fff8ee'; g.beginPath(); g.arc(0, -71, 27, 0, 7); g.fill(); emoji(g, t.emoji, 0, -71, 34);
      if (P.e) { g.translate(0, 64); g.rotate(-Math.PI / 2); }
      const { size, l } = P.e ? lignes(g, t.name, 186, 62, SYS) : lignes(g, t.name, 80, 94, SYS); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = P.c; g.lineJoin = 'round'; g.strokeStyle = P.o; g.lineWidth = 3;
      l.forEach((x, j) => { const y = (P.e ? 0 : 14) + (j - (l.length - 1) / 2) * size * 1.12 + size * .35; g.strokeText(x, 0, y, P.e ? 190 : 82); g.fillText(x, 0, y, P.e ? 190 : 82); });
      return c;
    });
    return { w, h, k, ox, oy, fond, ciel, plage, rang, planches, full: !!(pic.fin && pic.planches && pic.nuages), key: o.trio.map(t => t.name).join() };
  }
  // Une planche tombe, se plante, vibre puis se tient droite ; le sable saute à son pied.
  function plante(g, i, s) {
    const P = film.rang[i], c = film.planches[i], E = P.e || 1, W = P.s[2] / 2 * E, H = P.s[3] / 2 * E, pied = P.y + H - 9; if (s < -.3) return;
    const chute = s < 0 ? 1 - ((s + .3) / .3) ** 2 : 0, vibre = s > 0 ? Math.exp(-s * 5.5) * Math.sin(s * 34) * .05 * (i % 2 ? -1 : 1) : 0, tasse = s > 0 ? 1 - Math.exp(-s * 16) * .05 : 1;
    // Son ombre s'allonge vers nous : le soleil est derrière.
    g.save(); g.globalAlpha = .42 * (1 - chute); g.fillStyle = '#7a1a58'; g.translate(P.x + W / 2, pied); g.beginPath(); g.ellipse(0, 3, 34, 6, 0, 0, 7); g.fill(); g.restore();
    g.save(); g.translate(P.x + W / 2, pied - chute * 620); g.rotate(vibre + chute * .12 * (i - 1)); g.scale(1, tasse); g.drawImage(c, -W / 2, -H + 9, W, H); g.restore();
    // Le petit tas de sable où elle est plantée.
    if (s >= 0) { const a = clamp(s / .12); g.save(); g.translate(P.x + W / 2 + ([4, 0, -5][i] || 0), pied + 2); g.scale(a * E, a * E); g.fillStyle = '#c4522c'; g.beginPath(); g.moveTo(-31, 9); g.quadraticCurveTo(-20, -6, -6, -4); g.quadraticCurveTo(2, -9, 11, -4); g.quadraticCurveTo(22, -5, 32, 9); g.quadraticCurveTo(0, 14, -31, 9); g.fill(); g.fillStyle = '#f2753c'; g.beginPath(); g.moveTo(-29, 7); g.quadraticCurveTo(-18, -5, -7, -3); g.quadraticCurveTo(-1, -7, 5, -3); g.quadraticCurveTo(-8, 1, -12, 9); g.fill(); g.restore(); }
    if (s > 0 && s < .75) { const r = des(71 + i * 13); for (let j = 0; j < 26; j++) { const a = -Math.PI * (.12 + r() * .76), v = 70 + r() * 150, x = Math.cos(a) * v * s, y = Math.sin(a) * v * s + 420 * s * s, q = 1 + r() * 2.6; if (y > 14) continue; g.globalAlpha = 1 - s / .75; g.fillStyle = j % 3 ? '#ff9a55' : '#ffd9a0'; g.beginPath(); g.arc(P.x + W / 2 + x, pied + y, q, 0, 7); g.fill(); } g.globalAlpha = 1; }
  }
  const MOUETTE = (g, x, y, s, f) => { g.save(); g.translate(x, y); g.scale(s, s); const a = Math.sin(f) * 5; g.beginPath(); g.moveTo(-15, -3 - a); g.quadraticCurveTo(-7, -8 - a * .4, 0, 0); g.quadraticCurveTo(7, -8 - a * .4, 15, -3 - a); g.quadraticCurveTo(7, -4 - a * .2, 0, 4); g.quadraticCurveTo(-7, -4 - a * .2, -15, -3 - a); g.fill(); g.restore(); };
  function fin(g, w, h, t, o, { out, clamp, SYS }) {
    ['nuages', 'fin', 'planches', 'objets-chaud'].forEach(load);
    if (!film || film.w !== w || film.h !== h || !film.full && pic.fin && pic.planches && pic.nuages || film.key !== o.trio.map(p => p.name).join() || t < film.t) film = prepare(w, h, o, SYS);
    film.t = t; clearTimeout(clean); clean = setTimeout(() => { film = null; }, 2500); // les grandes images ne restent pas en mémoire
    const f = film, k = f.k, X = x => f.ox + x * k, Y = y => f.oy + y * k;
    g.globalAlpha = 1; g.drawImage(f.fond, 0, 0, w, h);
    soleil(g, [1, 1], X(195), Y(440 + 26 * smooth(0, 5.6, t)), 92 * k); // il finit de se coucher pendant la fête
    g.drawImage(f.ciel, 0, 0, w, h);
    g.fillStyle = 'rgba(92,14,72,.8)'; [[.1, .335, .62, 0], [.17, .36, .45, 1.7], [.02, .372, .5, 3.1]].forEach(([a, b, s, p]) => MOUETTE(g, w * (a + t * .1), h * (b - t * .012), s * k, t * 9 + p));
    g.drawImage(f.plage, 0, 0, w, h);
    g.save(); g.translate(f.ox, f.oy); g.scale(k, k);
    if (pic['objets-chaud']) { const [x, y, W, H, , , L, A] = COUPE.voile; g.save(); g.translate(117 + t * 3, 518); g.rotate(Math.sin(t * 1.3) * .02); g.drawImage(pic['objets-chaud'], x, y, W, H, -L / 2 * .8, -A * .8, L * .8, A * .8); g.restore(); }
    const HIT = Fete.coups(o.trio.length); (o.trio.length > 3 ? o.trio.map((_, i) => i) : [0, 2, 1].filter(i => i < o.trio.length)).forEach(i => plante(g, i, t - HIT[i])); g.restore();
    // Le titre tombe avec le début, le compte avance d'un cran à chaque planche.
    const N = o.trio.length, hit = HIT.filter(x => t >= x).length, last = hit ? t - HIT[hit - 1] : 9, a = out(clamp((t - .12) / .42)), pop = hit === N && last < .4 ? 1 + .07 * Math.sin(last / .4 * Math.PI) : 1, enc = TON.encre[2];
    g.save(); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.globalAlpha = clamp(t / .25);
    const bravo = Langues.t('endWell'), T = Math.min(88 * w / 390, h * .115), y0 = h * .212; g.translate(w / 2, y0 - (1 - a) * h * .12); g.scale(pop, pop); g.font = `400 ${T}px KSud, ${SYS}`; Langues.fit(g, bravo, w - 40); g.strokeStyle = enc; g.lineWidth = T * .1; g.strokeText(bravo, 0, 0); g.fillStyle = enc; g.fillText(bravo, T * .03, T * .05); g.fillStyle = '#fff'; g.fillText(bravo, 0, 0); g.restore();
    g.save(); g.textAlign = 'center'; g.globalAlpha = hit ? clamp((t - HIT[0]) / .12) : 0; const hop = hit && last < .22 ? 1 + .12 * Math.sin(last / .22 * Math.PI) : 1; g.translate(w / 2, y0 + T * .4); g.scale(hop, hop); g.font = `400 ${Math.max(19, T * .25)}px KSudTexte, ${SYS}`; g.fillStyle = '#fff'; g.shadowColor = 'rgba(92,14,72,.5)'; g.shadowBlur = 8; const compte = Langues.t('endCount', { n: hit, score: o.score - o.trio.length + hit, total: o.total }); Langues.fit(g, compte, w - 40); g.fillText(compte, 0, 0); g.restore();
    g.globalAlpha = 1;
  }

  /* ---------- La grande fête : la nuit tombe sur la plage, un lampion s'allume par lieu, puis le feu de camp ---------- */
  let soiree = null;
  const LAMPION = [['#ff5a4a', '#c22a3a'], ['#ffb02e', '#d9741c'], ['#29b8a8', '#0f7d80'], ['#ff6aa0', '#c0317a']];
  function grande(g, w, h, t, o, { out, clamp, semis, tombe, pose, rangs, titre, SYS }) {
    ['nuages', 'fin', 'planches', 'objets-chaud'].forEach(load); const plein = !!(pic.fin && pic.nuages), N = o.trio.length, haut = h * .245, S = semis(N, 8, haut, w - 16, h * .735 - haut, 92), hit = tombe(N, S.c), end = hit[N - 1], f = t - end - .2, nuit = smooth(.4, end + .4, t), z = Math.min(3, devicePixelRatio || 1);
    if (!soiree || soiree.o !== o || soiree.w !== w || soiree.h !== h || soiree.plein !== plein) {
      const F = prepare(w, h, { trio: [] }, SYS), r = S.s * .36, fleche = Math.min(20, S.s * .3), P = o.trio.map((_, i) => { const [x, y] = S.at(i), l = Math.floor(i / S.c), u = x / w * 2 - 1; return [x, y + (1 - u * u) * fleche - fleche * .45, l]; });
      const lampe = (i, on) => { const c = mk(r * 4 * z, r * 4 * z), q = c.getContext('2d'), [a, b] = LAMPION[i % 4]; q.scale(z, z); q.translate(r * 2, r * 2); if (on) { const l = q.createRadialGradient(0, 0, r * .6, 0, 0, r * 2); l.addColorStop(0, 'rgba(255,214,130,.75)'); l.addColorStop(.4, 'rgba(255,170,90,.28)'); l.addColorStop(1, 'rgba(255,150,80,0)'); q.fillStyle = l; q.fillRect(-r * 2, -r * 2, r * 4, r * 4); }
        q.fillStyle = '#4a0f3c'; q.fillRect(-r * .34, -r * 1.1, r * .68, r * .2); q.fillRect(-r * .3, r * .92, r * .6, r * .16); // les deux anneaux
        q.beginPath(); q.ellipse(0, 0, r * 1.02, r * .96, 0, 0, 7); q.fillStyle = on ? a : '#6d2350'; q.fill(); q.save(); q.clip(); q.strokeStyle = on ? b : '#54183f'; q.lineWidth = Math.max(.7, r * .05); for (let j = -3; j <= 3; j++) { q.beginPath(); q.ellipse(0, 0, Math.abs(j) / 3.4 * r + .01, r, 0, j < 0 ? Math.PI / 2 : -Math.PI / 2, j < 0 ? Math.PI * 1.5 : Math.PI / 2); q.stroke(); } q.restore();
        q.beginPath(); q.arc(0, 0, r * .7, 0, 7); q.fillStyle = on ? '#fff6dc' : '#8a4668'; q.fill(); q.globalAlpha = on ? 1 : .3; emoji(q, o.trio[i].emoji, 0, 0, r * .98); q.globalAlpha = 1; return c; };
      // Les câbles et les lampions éteints, d'un bloc.
      const fils = mk(w * z, h * z), q = fils.getContext('2d'); q.scale(z, z); q.strokeStyle = '#5a1446'; q.lineWidth = Math.max(1.1, S.s * .02); const lignes = [];
      for (let l = 0; l < S.l; l++) { const p = P.find(p => p[2] === l), u = p[0] / w * 2 - 1, y0 = p[1] - (1 - u * u) * fleche - r * 1.2, y = x => { const u = x / w * 2 - 1; return y0 + (1 - u * u) * fleche; }; q.beginPath(); for (let x = -4; x <= w + 4; x += 8) q.lineTo(x, y(x)); q.stroke(); lignes.push(y); }
      const eteints = {}; o.trio.forEach((_, i) => { const [x, y] = P[i], e = o.trio[i].emoji; q.drawImage(eteints[e] = eteints[e] || lampe(i, false), x - r * 2, y - r * 2, r * 4, r * 4); });
      soiree = { o, w, h, plein, F, S, r, P, fils, lignes, lampe, on: [] };
    }
    const s = soiree, F = s.F, k = F.k, r = s.r, X = x => F.ox + x * k, Y = y => F.oy + y * k; clearTimeout(s.bye); s.bye = setTimeout(() => { if (soiree === s) soiree = null; }, 1500);
    g.globalAlpha = 1; g.drawImage(F.fond, 0, 0, w, h); soleil(g, [1, 1], X(195), Y(430 + 150 * nuit), 92 * k); g.drawImage(F.ciel, 0, 0, w, h); g.drawImage(F.plage, 0, 0, w, h);
    g.save(); g.translate(F.ox, F.oy); g.scale(k, k); if (pic['objets-chaud']) { const [x, y, W, H, , , L, A] = COUPE.voile; g.save(); g.translate(96 + t * 4, 518); g.rotate(Math.sin(t * 1.3) * .02); g.drawImage(pic['objets-chaud'], x, y, W, H, -L / 2 * .8, -A * .8, L * .8, A * .8); g.restore(); } g.restore();
    // La nuit : le ciel vire au violet, les premières étoiles.
    g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .84 * nuit; const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#3a1c78'); v.addColorStop(.55, '#a04a92'); v.addColorStop(1, '#5a2a78'); g.fillStyle = v; g.fillRect(0, 0, w, h); g.restore();
    { const q = des(19); g.fillStyle = '#fff3d6'; for (let j = 0; j < 46; j++) { const x = q() * w, y = q() * h * .5, d = .6 + q() * 1.1, a = nuit * (.5 + .5 * Math.sin(t * 2 + j * 2)); g.globalAlpha = Math.max(0, a); g.beginPath(); g.arc(x, y, d, 0, 7); g.fill(); } g.globalAlpha = 1; }
    // Le feu de camp, sur le sable, une fois la liste au complet.
    const feu = out(clamp(f / .6)); { const x = w / 2, y = h - 46 * k, e = k * 1.05; g.save(); g.translate(x, y); g.scale(e, e); if (feu) { const l = g.createRadialGradient(0, -20, 6, 0, -10, 230); l.addColorStop(0, 'rgba(255,190,90,.62)'); l.addColorStop(.4, 'rgba(255,120,60,.24)'); l.addColorStop(1, 'rgba(255,100,60,0)'); g.globalCompositeOperation = 'lighter'; g.globalAlpha = feu * (.9 + .1 * Math.sin(t * 17)); g.fillStyle = l; g.fillRect(-230, -240, 460, 300); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
      g.lineCap = 'round'; [[-26, 6, 24, -5], [26, 6, -24, -5], [-30, 2, 30, 4]].forEach(([a, b, c, d]) => { g.strokeStyle = '#3c0c30'; g.lineWidth = 11; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.strokeStyle = '#8a3a3c'; g.lineWidth = 6.500; g.stroke(); });
      [['#ff4a2e', 27, 82], ['#ff9a2e', 19, 58], ['#ffe07a', 11, 34]].forEach(([c, L, H], j) => { const m = feu * (1 + .1 * Math.sin(t * 13 + j * 2)), p = Math.sin(t * 9 + j) * 5; g.fillStyle = c; g.beginPath(); g.moveTo(-L, 0); g.bezierCurveTo(-L * 1.2, -H * .4 * m, -L * .3 + p, -H * .5 * m, p * 1.4, -H * m); g.bezierCurveTo(L * .4 + p, -H * .6 * m, L * 1.250, -H * .36 * m, L, 0); g.quadraticCurveTo(0, 9, -L, 0); if (feu) g.fill(); }); g.restore();
      if (feu) { const q = des(33); for (let j = 0; j < 34; j++) { const a = q(), v = 70 + q() * 90, u = (f * v / 330 + q()) % 1, x2 = x + (a - .5) * 50 + Math.sin(u * 9 + j) * 20 * u; if (f < u * .8) continue; g.globalAlpha = (1 - u) * .95; g.fillStyle = j % 3 ? '#ffb04a' : '#fff0b0'; g.beginPath(); g.arc(x2, y - 40 - u * 330, 1 + q() * 1.5, 0, 7); g.fill(); } g.globalAlpha = 1; } }
    // Les guirlandes.
    const vue = clamp((t - .1) / .4); g.globalAlpha = vue; g.drawImage(s.fils, 0, 0, w, h); g.globalAlpha = 1; if (s.S.s > 36) { const pas = s.S.s / 4, vif = f > 0 ? 1 : nuit * .75; s.lignes.forEach((y, l) => { for (let x = pas * .5, j = 0; x < w; x += pas, j++) { const a = vif * (f > 0 && (Math.floor(t * 5) + j + l) % 3 === 0 ? 1 : .62); g.globalAlpha = a * vue; g.fillStyle = '#ffe6a0'; g.beginPath(); g.arc(x, y(x) + 2, 1.9, 0, 7); g.fill(); } }); g.globalAlpha = 1; }
    const lampe = i => s.on[i] = s.on[i] || s.lampe(i, true), place = (c, i) => { const [x, y] = s.P[i]; c.drawImage(lampe(i), x - r * 2, y - r * 2, r * 4, r * 4); s.on[i] = null; }, B = rangs(g, o, w, h, S, hit, t, place), C = !B && pose(o, w, h, hit, t, .5, place);
    if (B) { // une longue liste : une guirlande entière s'allume d'un coup
      B.montre(g, .1, (l, q) => { g.globalAlpha = q < .05 ? .7 : q < .1 ? .4 : 1; B.rangee(g, l); });
      if (f > 0) { g.save(); g.globalCompositeOperation = 'lighter'; B.chacune(g, l => { const a = Math.max(0, Math.sin(f * 4.4 - l * .7)) ** 6; if (a > .05) { g.globalAlpha = a * .4; B.rangee(g, l); } }); g.restore(); }
    }
    if (C) g.drawImage(C.c, 0, 0, w, h);
    for (let i = B ? N : C ? C.n : 0; i < N; i++) { const q = t - hit[i]; if (q < 0) break; const [x, y] = s.P[i], e = 1 + .16 * Math.exp(-q * 7) * Math.cos(q * 20), L = r * 4 * e; g.globalAlpha = q < .06 ? .7 : q < .1 ? .4 : 1; g.drawImage(lampe(i), x - L / 2, y - L / 2, L, L); g.globalAlpha = 1; }
    if (f > 0 && !B) { g.save(); g.globalCompositeOperation = 'lighter'; o.trio.forEach((_, i) => { const [x, y] = s.P[i], a = Math.max(0, Math.sin(f * 4.4 - x / w * 3 - s.P[i][2] * .7)) ** 6; if (a < .05) return; g.globalAlpha = a * .34; g.fillStyle = '#ffc070'; g.beginPath(); g.arc(x, y, r * 1.2, 0, 7); g.fill(); }); g.restore(); }
    // Le titre de la plage.
    const a = out(clamp((t - .12) / .42)), m = o.titre.toUpperCase(), enc = TON.encre[2], y0 = h * .165, pop = f > 0 && f < .5 ? 1 + .07 * Math.sin(f / .5 * Math.PI) : 1; g.save(); g.translate(w / 2, y0 - (1 - a) * h * .1); g.scale(pop, pop); g.globalAlpha = clamp(t / .25); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; let T = 74 * w / 390; do g.font = `400 ${T}px KSud, ${SYS}`; while (g.measureText(m).width > w - 44 && --T > 16);
    g.strokeStyle = g.fillStyle = enc; g.lineWidth = T * .13; g.strokeText(m, 0, 0); g.fillText(m, T * .03, T * .05); g.fillStyle = '#fff'; g.fillText(m, 0, 0); g.shadowColor = 'rgba(60,10,60,.6)'; g.shadowBlur = 8; titre(g, o.sous, 0, 30, w - 40, 21, n => `400 ${n}px KSudTexte, ${SYS}`); g.restore(); g.globalAlpha = 1;
  }
  /* ---------- Passages ---------- */
  // Une vague traverse l'écran et laisse la page suivante derrière elle : vers le haut pour un menu, de côté d'un menu à l'autre.
  function passage({ to, W, H, back, big }, P) {
    const long = big ? W : H, loin = big ? H : W, ep = big ? 210 : 92, c = P.svg(long, ep, vague(long, ep, big ? 9 : 23, big ? 2.3 : 1.5)), e = P.edge(long, ep, c), o = { duration: big ? 640 : 420, easing: big ? 'cubic-bezier(.45, .1, .25, 1)' : P.SOFT, fill: 'both' };
    // L'écume est du côté où la vague avance.
    const a = back ? -ep / 2 : loin + ep / 2, b = back ? loin + ep / 2 : -ep / 2, far = back ? -2 * loin : 3 * loin, R = back ? '' : big ? ' scale(1, -1)' : ' scale(1, -1)';
    c.style.cssText = 'display:block;overflow:visible'; e.style.transformOrigin = '0 0';
    const poly = v => big ? `polygon(0px ${v}px, ${W}px ${v}px, ${W}px ${far}px, 0px ${far}px)` : `polygon(${v}px 0px, ${v}px ${H}px, ${far}px ${H}px, ${far}px 0px)`;
    const at = v => big ? `translateY(${v + (back ? -ep / 2 : ep / 2)}px)${R}` : `translateX(${v + (back ? -ep / 2 : ep / 2)}px) matrix(0, 1, 1, 0, 0, 0)${R}`;
    return { parts: [e], list: [[to, { clipPath: [poly(a), poly(b)] }, o], [e, { transform: [at(a), at(b)] }, o]] };
  }
  // Du choix à la flèche : la plage se pose et quelques mouettes s'envolent.
  function flair(back, { svg, edge, W, H, dice }) {
    const r = dice(23), q = document.getElementById('quest'); let t = ''; q.dataset.sens = document.body.dataset.sens = back ? 'retour' : 'aller';
    for (let i = 0; i < 6; i++) { const x = W * (.2 + r() * .55), y = H * (.36 + r() * .22), s = .7 + r() * .9; t += `<path transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${s.toFixed(2)}) rotate(${(r() * 24 - 16).toFixed(0)})" d="M-15 -${i % 2 ? 7 : 1}Q-7 -${i % 2 ? 11 : 7} 0 0Q7 -${i % 2 ? 11 : 7} 15 -${i % 2 ? 7 : 1}Q7 -4 0 4Q-7 -4 -15 -${i % 2 ? 7 : 1}Z"/>`; }
    return [edge(W, H, svg(W, H, `<g fill="#fff">${t}</g>`)), { transform: back ? ['translate(24vw, -26vh) scale(.6)', 'translate(-4vw, 6vh) scale(1.2)'] : ['translate(-6vw, 8vh) scale(1.3)', 'translate(30vw, -34vh) scale(.55)'], opacity: [0, .95, .9, 0] }];
  }

  /* ---------- Sons : vagues, mouettes, galets, planche dans le sable ---------- */
  const kit = S => {
    const { hz, osc, low, noise, soft, wood, kick, hat } = S;
    // Clavier électrique : une note ronde, une clochette, un léger tremblement.
    const piano = (c, o, t, ns, p, d) => ns.forEach((n, i) => { const s = t + i * .008; osc(c, o, s, 'sine', hz(n), hz(n), p, .006, d); osc(c, o, s, 'sine', hz(n) * 1.004, hz(n) * 1.004, p * .5, .006, d); osc(c, o, s, 'sine', hz(n) * 4, hz(n) * 4, p * .16, .002, d * .22); osc(c, low(c, o, s, 1800, 500, d), s, 'triangle', hz(n), hz(n), p * .5, .004, d * .6); });
    const vibes = (c, o, t, n, p, d) => { osc(c, o, t, 'sine', hz(n), hz(n), p, .003, d); osc(c, o, t, 'sine', hz(n) * 4, hz(n) * 4, p * .25, .002, d * .3); osc(c, o, t + .11, 'sine', hz(n), hz(n), p * .3, .02, d * .8); };
    // Basse ronde ; l'octave au-dessus l'aide à passer sur un petit haut-parleur.
    const basse = (c, o, t, n, p, d) => { osc(c, o, t, 'sine', hz(n) * 1.03, hz(n), p, .008, d); osc(c, low(c, o, t, 900, 240, d), t, 'triangle', hz(n) * 2, hz(n) * 2, p * .55, .006, d * .8); };
    const conga = (c, o, t, p, high) => { const f = high ? 330 : 215; osc(c, o, t, 'sine', f * 1.2, f, p, .002, high ? .12 : .2); osc(c, o, t, 'triangle', f * 2.3, f * 2, p * .25, .001, .04); noise(c, o, t, 'bandpass', high ? 1900 : 1100, 1.2, p * .4, .02); };
    const vague = (c, o, t, p, d) => { noise(c, o, t, 'lowpass', [500, 2400], .5, p, d * .55, d * .45); noise(c, o, t + d * .3, 'bandpass', [3600, 1400], .7, p * .4, d * .6, d * .2); };
    const mouette = (c, o, t, p, f = 1) => [0, .17, .31].forEach((s, i) => { const w = low(c, o, t + s, 3400, 1900, .2); osc(c, w, t + s, 'triangle', 1500 * f, 980 * f, p * (1 - i * .24), .03, .12); osc(c, w, t + s, 'sawtooth', 1510 * f, 990 * f, p * .22 * (1 - i * .24), .03, .1); });
    // La planche se plante : un coup mat, le bois qui vibre, le sable qui retombe.
    const planche = (c, o, t, p) => { osc(c, o, t, 'sine', 170, 58, p, .002, .16); wood(c, o, t, 420, p * .5); osc(c, o, t + .02, 'triangle', 212, 196, p * .3, .004, .22); noise(c, o, t, 'lowpass', [2600, 700], .7, p * .6, .12); noise(c, o, t + .07, 'highpass', 4200, .7, p * .13, .22, .02); };
    return {
      tap: (c, o, t) => { wood(c, o, t, 1150, .08); wood(c, o, t + .028, 1580, .045); },
      pick: (c, o, t) => { vague(c, o, t, .2, .8); vibes(c, o, t + .03, 7, .1, .4); vibes(c, o, t + .12, 12, .1, .5); vibes(c, o, t + .21, 14, .11, .7); },
      back: (c, o, t) => { vague(c, o, t, .15, .6); vibes(c, o, t, 12, .08, .3); vibes(c, o, t + .1, 7, .08, .5); },
      arrive: (c, o, t) => { vague(c, o, t, .2, 1.7); mouette(c, o, t + .75, .035); piano(c, o, t + .2, [-4, 3, 7, 12], .06, 1.3); vibes(c, o, t + .42, 15, .1, .6); vibes(c, o, t + .56, 19, .11, .9); },
      done: (c, o, t) => { conga(c, o, t, .3, 0); conga(c, o, t + .1, .26, 1); vague(c, o, t, .1, 1); piano(c, o, t + .17, [-9, -2, 2, 7], .07, .8); vibes(c, o, t + .17, 10, .1, .3); vibes(c, o, t + .29, 14, .12, .7); },
      stamp: (c, o, t, i) => { planche(c, o, t, .42); vibes(c, o, t + .03, [7, 10, 14][i], .16, .7); vibes(c, o, t + .11, [14, 19, 22][i], .09, .6); },
      // Deux mesures au soleil, 116 à la minute : basse, clavier, congas, claves et une petite phrase de vibraphone.
      // Le feu de camp : guitare de clavier, congas, une phrase de vibraphone et le bois qui crépite.
      grande: (c, o, t) => {
        const B = 60 / 122, at = x => t + x * B; vague(c, o, t, .09, 1.6); [[0, [-4, 0, 3, 7], .9], [1.5, [-4, 0, 3, 8], .5], [2, [-9, -2, 1, 6], .8], [3.5, [-9, -2, 3, 6], .5], [4, [-5, -2, 2, 5], .8], [5.5, [-5, -2, 2, 8], .4], [6, [-4, 0, 3, 7, 12], 2.4]].forEach(([s, n, d]) => piano(c, o, at(s), n, .055, d));
        [[0, -28, .5], [1.5, -21, .3], [2, -33, .5], [3.5, -26, .25], [4, -29, .5], [5.5, -22, .25], [6, -28, 1.5]].forEach(([s, n, d]) => basse(c, o, at(s), n, .26, d)); [[0, 12], [.75, 15], [1.5, 19], [2, 18], [2.75, 15], [3.5, 13], [4, 14], [4.5, 17], [5, 20], [5.5, 22], [6, 24], [6.04, 19]].forEach(([s, n], i) => vibes(c, o, at(s), n, .1, i > 9 ? 1.6 : .45));
        for (let i = 0; i < 24; i++) hat(c, o, at(i * .25), i % 4 === 2 ? .06 : .026, .02); [[.5, 1], [.75, 1], [1.5, 0], [1.75, 0], [2.5, 1], [2.75, 1], [3.5, 0], [3.75, 1], [4.5, 1], [4.75, 1], [5.25, 0], [5.5, 0], [5.75, 0], [6, 0]].forEach(([s, u]) => conga(c, o, at(s), .16, u)); [0, 2, 4, 6].forEach(s => kick(c, o, at(s), .24));
        const r = des(91); for (let i = 0; i < 26; i++) noise(c, o, t + .1 + r() * 3.8, 'bandpass', 1800 + r() * 3600, 2.500, .03 + r() * .05, .008 + r() * .012);
      },
      party: (c, o, t) => {
        const B = 60 / 116, at = x => t + x * B;
        [[0, [-4, 0, 3, 7], .9], [1.5, [-4, 0, 3, 7], .5], [2, [-4, 0, 2, 7], .8], [3.5, [-5, -2, 2, 5], .5], [4, [-5, -2, 2, 5], .4], [5, [-5, -2, 2, 5, 10], 2.4]].forEach(([s, n, d]) => piano(c, o, at(s), n, .055, d));
        [[0, -28, .5], [1.5, -21, .3], [2, -26, .5], [3.5, -26, .22], [4, -33, .35], [4.5, -26, .3], [5, -21, 1.5]].forEach(([s, n, d]) => basse(c, o, at(s), n, .26, d));
        [[0, 7], [.5, 10], [1, 12], [1.75, 10], [2.5, 7], [3, 14], [3.5, 12], [4, 10], [4.5, 12], [5, 15], [5.03, 19]].forEach(([s, n], i) => vibes(c, o, at(s), n, .1, i > 8 ? 1.6 : .4));
        for (let i = 0; i < 20; i++) hat(c, o, at(i * .25), i % 4 === 2 ? .06 : .028, .02);
        [[.5, 1], [.75, 1], [1.5, 0], [1.75, 0], [2.5, 1], [2.75, 1], [3.5, 0], [3.75, 0], [4.25, 1], [4.5, 1], [4.75, 0], [5, 0]].forEach(([s, u]) => conga(c, o, at(s), .15, u));
        [0, .75, 1.5, 2.5, 3, 4, 4.75].forEach(s => wood(c, o, at(s), 1250, .05)); [0, 2, 4, 5].forEach(s => kick(c, o, at(s), .22)); vague(c, o, at(0), .07, 2); vague(c, o, at(4.6), .12, 1.9); mouette(c, o, at(6.4), .03, 1.1);
      }
    };
  };

  const WIDE = { 1: .331, ',': .236, '.': .236, '…': .708, '\u00a0': .234 };
  Styles.add('sud', {
    fonts: ['KSud', 'KSudTitre', 'KSudTexte'], long: 5.6, make, quest, turn, band, fin, grande, passage, flair, kit,
    cut: i => ['0 0 390 34', vague(390, 34, 5 + i * 6)],
    // Chiffres toujours aussi hauts : seule leur largeur s'ajuste à l'écran.
    fit: (t, size) => Math.min(1.16, (innerWidth - 44) / (size * [...t].reduce((a, c) => a + (WIDE[c] || .494), 0))),
    fly: [640, 'cubic-bezier(.4, .3, .1, 1)'], pane: true
  });
})();
