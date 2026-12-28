/* © 2026 Léo Fournier. All rights reserved. */
/* Compteur : le tableau de bord d'une vieille voiture. Le nombre tourne sur de vrais rouleaux, l'aiguille montre la direction, le voyant porte l'emoji du lieu.
   Le chrome, les vitres et l'émail sont des images à nous (calculées), sans couleur ni chiffre ; tout le reste est dessiné ici. */
const Compteur = (() => {
  const $ = id => document.getElementById(id);
  const mk = (w, h, c) => { const n = document.createElement('canvas'); n.width = Math.max(1, Math.round(w)); n.height = Math.max(1, Math.round(h)); if (c) n.className = c; return n; };
  const div = c => { const n = document.createElement('div'); n.className = c; return n; };
  const clamp = x => Math.max(0, Math.min(1, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const CHIFFRES = 'KCompteur', TITRE = 'KCompteurTitre', TEXTE = 'KCompteurTexte', SYS = '-apple-system, system-ui, sans-serif', CREME = '#fff8ea';
  const onde = n => document.body.dataset.skin === n;

  /* ---------- Couleurs : émail, encre des chiffres, dernier rouleau, aiguille ---------- */
  const TON = [ // du plus loin au plus près ; deux teintes voisines se fondent ; le bleu cède d'un coup à l'orange (leur mélange serait gris), la feuille de style adoucit le passage
    [800, '#2872b8', '#16324f', '#d9381e'], [405.01, '#2f7fc4', '#16324f', '#d9381e'], [405, '#e8a428', '#4a1d0c', '#c4261a'], [180, '#ee981b', '#4a1d0c', '#c4261a'],
    [62, '#e9781a', '#4a1a0c', '#b8221a'], [50, '#d8321f', '#5a0d0a', '#1f1a18'], [20, '#cf2418', '#5a0d0a', '#1f1a18']
  ].map(([d, ...c]) => [d, c.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)))]);
  function ton(d) {
    let i = 0; while (i < TON.length - 2 && d < TON[i + 1][0]) i++;
    const [a, A] = TON[i], [b, B] = TON[i + 1], f = Math.round(clamp((a - d) / (a - b)) * 24) / 24;
    const [fond, encre, vif] = A.map((c, j) => `rgb(${c.map((v, k) => Math.round(v + (B[j][k] - v) * f)).join(', ')})`);
    return { fond, encre, vif, key: i + '/' + f };
  }
  function peint(n, t) { if (n.dataset.ton === t.key) return; n.dataset.ton = t.key; n.style.setProperty('--fond', t.fond); n.style.setProperty('--encre', t.encre); n.style.setProperty('--vif', t.vif); }

  /* ---------- Images ---------- */
  const pic = {}, wait = {};
  const load = k => wait[k] = wait[k] || new Promise(r => { const i = new Image(); i.onload = () => { pic[k] = i; r(i); }; i.onerror = () => { delete wait[k]; r(null); }; i.src = `app/compteur-${k}.webp`; });

  /* ---------- Les rouleaux ---------- */
  // La fenêtre fait 348 × 186 points, vitre comprise ; les rouleaux en occupent 338. Un chiffre s'écrase vers le haut et le bas, comme sur un cylindre.
  const W = 348, H = 186, L = 338, R = H / 2 * 1.06, PAS = 1.0404 * H / R, CELL = PAS * R;
  const glyphes = {}; let police = 0;
  function glyphe(n, w) { // un chiffre à plat, en blanc : l'encre vient après
    const id = n + '/' + w; if (glyphes[id]) return glyphes[id];
    const z = 2.4, c = mk(w * z, CELL * z), g = c.getContext('2d'); let s = H * .98; g.font = `900 ${s}px ${CHIFFRES}`;
    const large = Math.max(...'0123456789'.split('').map(k => g.measureText(k).width)); s *= Math.min(1, (w - 11) / large);
    g.scale(z, z); g.font = `900 ${s}px ${CHIFFRES}`; g.fillStyle = '#fff'; g.textAlign = 'center'; const m = g.measureText('0'); g.fillText(n, w / 2, CELL / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    return glyphes[id] = c;
  }
  // `roues` : [position, pâle au zéro, dernier rouleau] ; seules celles qui ont bougé sont redessinées.
  function trace(c, roues, t, virgule, x0 = 0, y0 = 0, g = c.getContext('2d'), z = c.width / W) {
    const n = roues.length, w = L / n, vu = c.roues || [], tout = c.ton !== t.key || vu.length !== n || c.virgule !== virgule || c.police !== police;
    roues.forEach(([p, pale, vif], i) => {
      const id = p === null ? '-' : p.toFixed(3) + pale; if (!tout && vu[i] === id) return; vu[i] = id;
      const X = x0 + (5 + i * w) * z, pas = Math.max(2, Math.round(z * 1.4)), h = H * z;
      g.save(); g.beginPath(); g.rect(X - (i ? 0 : 6 * z), y0, w * z + (i && i < n - 1 ? 0 : 6 * z), h); g.clip(); g.clearRect(X - 6 * z, y0, (w + 12) * z, h);
      if (p === null) { g.fillStyle = '#fff'; g.fillRect(X + w * z * .3, y0 + h / 2 - 6 * z, w * z * .4, 12 * z); } // pas de position : un tiret
      else for (let y = 0; y < h; y += pas) {
        const a = Math.asin(Math.max(-1, Math.min(1, (y / z - H / 2) / R))), b = Math.asin(Math.max(-1, Math.min(1, ((y + pas) / z - H / 2) / R))), u = p + a / PAS + .5, k = Math.floor(u), q = ((k % 10) + 10) % 10, G = glyphe(q, w), e = G.height / CELL;
        const sy = (u - k) * G.height, sh = Math.max(.5, (b - a) * R * e); if (sy + sh > G.height) continue;
        g.globalAlpha = pale && !q ? .2 : 1; g.drawImage(G, 0, sy, G.width, sh, X, y0 + y, w * z, pas);
      }
      g.globalAlpha = 1;
      if (virgule && i === n - 2) { g.fillStyle = '#fff'; g.beginPath(); g.arc(X + (w - 9) * z, y0 + 150 * z, 6 * z, 0, 7); g.fill(); if (Langues.decimal(0)[1] === ',') { g.beginPath(); g.moveTo(X + (w - 3) * z, y0 + 150 * z); g.quadraticCurveTo(X + (w - 3) * z, y0 + 163 * z, X + (w - 13) * z, y0 + 167 * z); g.lineTo(X + (w - 9) * z, y0 + 152 * z); g.fill(); } }
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = vif ? CREME : t.encre; g.fillRect(X - 6 * z, y0, (w + 12) * z, h);
      g.globalCompositeOperation = 'destination-over'; g.fillStyle = vif ? t.vif : '#f7efdc'; g.fillRect(X - 6 * z, y0, (w + 12) * z, h); g.restore();
    });
    c.roues = vu; c.ton = t.key; c.virgule = virgule; c.police = police;
  }
  // Où en est chaque rouleau. Le dernier tourne avec la distance, les autres sont entraînés quand il passe de 9 à 0.
  const cran = v => { const n = Math.floor(v), f = v - n; return n + smooth(.2, .8, f); };
  function roues(v, n) {
    const l = []; let p = v, k = 1;
    for (let i = 0; i < n; i++) { l.unshift([p, i > 0 && v < k * 10 - 1 ? 1 : 0, i === 0]); const b = Math.floor(p / 10); p = b + Math.max(0, p - b * 10 - 9); k *= 10; }
    return l;
  }
  // Mètres (ou pieds) jusqu'à 999 ; au-delà, des kilomètres (ou des miles), le dernier rouleau en dixièmes jusqu'à dix.
  const mesure = d => { const g = Geo.grande(d); return !Geo.loin(d) ? { v: Geo.petite(d), m: 'm', n: 3 } : g < 9.95 ? { v: g * 10, m: 'd', n: 3 } : { v: g, m: 'k', n: g < 999.5 ? 3 : 5 }; };

  // Une fenêtre complète. `suit` fait tourner les rouleaux jusqu'à la distance, et pose le chiffre rond à l'arrêt.
  const fenetres = new Set(); let image = 0, avant = 0;
  function fenetre(z) {
    const f = div('cp-fen'), c = mk(W * z, H * z, 'cp-rouleaux'), i = div('cp-vitre'); f.append(c, i); f.c = c; f.p = null;
    f.suit = d => {
      const q = mesure(Math.max(0, d)), now = performance.now(); f.t = ton(d);
      if (f.m !== q.m + q.n) { f.m = q.m + q.n; f.n = q.n; f.p = null; i.classList.toggle('cp-cinq', q.n === 5); }
      f.but = q.v; f.vu = now; if (f.p === null || calme.matches) { f.p = Math.round(q.v); }
      fenetres.add(f); if (!image) { avant = now; image = requestAnimationFrame(tourne); } if (f.neuf !== 1 || calme.matches) { f.neuf = 1; pose(f); }
    };
    // Distance inconnue : trois tirets, jamais un faux nombre.
    f.vide = t => { fenetres.delete(f); f.t = t; f.p = f.m = null; f.neuf = 0; i.classList.remove('cp-cinq'); pose(f); };
    return f;
  }
  const TIRETS = [[null, 0, 0], [null, 0, 0], [null, 0, 1]];
  const pose = f => f.m ? trace(f.c, roues(f.p, f.n), f.t, f.m[0] === 'd') : trace(f.c, TIRETS, f.t, false);
  function tourne(now) {
    image = 0; const dt = Math.min(60, now - avant); avant = now;
    fenetres.forEach(f => {
      if (!f.isConnected || !onde('compteur')) return fenetres.delete(f);
      const repos = now - f.vu > 240, but = repos ? Math.round(f.but) : cran(f.but), e = but - f.p; f.p = Math.abs(e) < .004 ? but : f.p + e * (1 - Math.exp(-dt / (repos ? 90 : 55)));
      pose(f); if (repos && f.p === but) fenetres.delete(f);
    });
    if (fenetres.size) image = requestAnimationFrame(tourne);
  }
  // La police arrive après le premier dessin : on repeint alors tous les rouleaux.
  const pret = document.fonts ? Promise.all([`900 40px ${CHIFFRES}`, `700 20px ${TITRE}`, `600 20px ${TEXTE}`].map(f => document.fonts.load(f, Langues.signs()))).catch(() => {}) : Promise.resolve();
  const repeint = () => { police++; Object.keys(glyphes).forEach(k => delete glyphes[k]); document.querySelectorAll('.cp-fen').forEach(f => { if (f.t) pose(f); }); nomme(); };

  /* ---------- L'écran de la flèche ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (box, inner, c) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', box); s.setAttribute('class', c); s.innerHTML = inner; return s; };
  const TETE = 'M0 -114L48.500 -41H-48.500Z', CORPS = 'M-6.500 -42H6.500L9.200 85H-9.200Z';
  function graduations() {
    let t = ''; for (let a = 0; a < 360; a += 6) { const [r0, r1, l] = a % 90 === 0 ? [111, 135, 6.4] : a % 30 === 0 ? [118, 135, 3.4] : [128, 135, 1.6]; t += `<path d="M0 ${-r0}V${-r1}" stroke-width="${l}" transform="rotate(${a})"/>`; }
    return t;
  }
  function make() {
    ['cadre3', 'voyant'].forEach(load); pret.then(repeint);
    const box = div('cpt'), z = Math.min(3, devicePixelRatio || 1), k = Math.min(1.1, innerWidth / 390);
    const f = fenetre(z * k), c = div('cp-cadran'), o = div('cp-ombre'), a = div('cp-aiguille');
    c.append(svg('-162 -162 324 324', graduations(), 'cp-grad'));
    o.append(svg('-150 -150 300 300', `<path d="${TETE}${CORPS}"/>`, 'cp-fl'));
    // Deux pans : la lumière vient du haut à gauche, chacun s'éclaire ou s'assombrit quand l'aiguille tourne.
    a.append(svg('-150 -150 300 300', `<g class="cp-corps"><path d="${CORPS}"/><path d="${TETE}"/></g><path class="cp-g" d="M0 -114V85H-9.200L-6.500 -41H-48.500Z"/><path class="cp-d" d="M0 -114V85H9.200L6.500 -41H48.500Z"/><path class="cp-fil" d="M0 -112L-46 -42.500"/>`, 'cp-fl'));
    c.append(o, a, div('cp-moyeu')); box.append(div('cp-tole'), f, c, div('cp-vis a'), div('cp-vis b'), div('cp-vis c')); box.f = f; box.c = c; box.o = o.firstChild; box.a = a.firstChild; box.pans = [a.querySelector('.cp-g'), a.querySelector('.cp-d')];
    veille(); return box;
  }
  function quest(box, { d }) {
    const t = ton(d); peint($('quest'), t); if ($('num').textContent === '…') box.f.vide(t); else box.f.suit(d); // le nombre, lui, ne vole pas : la fenêtre du choix vient se poser à sa place
  }
  function turn(box, deg) {
    const off = deg === null; if (off !== box.off) { box.off = off; $('quest').dataset.sans = String(off); }
    if (off) return; const k = deg.toFixed(1); if (k === box.k) return; box.k = k;
    box.a.style.transform = box.o.style.transform = `rotate(${k}deg)`;
    const r = (deg + 33) * Math.PI / 180, g = Math.cos(r); // pan gauche tourné vers la lumière : g proche de 1
    [g, -g].forEach((v, i) => { const s = box.pans[i].style; s.fill = v > 0 ? '#fff' : '#000'; s.opacity = (Math.abs(v) * (v > 0 ? .2 : .24)).toFixed(2); });
  }

  /* ---------- Les noms : toujours aussi grands que possible, deux lignes au plus ---------- */
  let regle = null;
  function lignes(g, t, max) { let n = 1, x = 0, pire = 0; const e = g.measureText(' ').width; t.split(/[ ]/).forEach(m => { const w = g.measureText(m).width; pire = Math.max(pire, w); if (x && x + e + w > max) { n++; x = w; } else x += (x ? e : 0) + w; }); return pire > max ? 9 : n; }
  function taille(t, max, [grand, mini, deux, bas]) {
    regle = regle || mk(1, 1).getContext('2d'); const f = s => { regle.font = `700 ${s}px ${TITRE}, ${SYS}`; };
    for (let s = grand; s >= mini; s--) { f(s); if (lignes(regle, t, max) < 2) return s; }
    for (let s = deux; s > bas; s--) { f(s); if (lignes(regle, t, max) < 3) return s; }
    return bas;
  }
  let oeil = null;
  function nomme() { const q = $('qname'), b = q && q.querySelector('b'); if (b && onde('compteur')) { q.style.setProperty('--nom', taille(b.textContent, innerWidth - 50, [27, 20, 21, 12]) + 'px'); const s = q.querySelector('span'); if (s) q.dataset.petit = String(s.textContent.length > 38); if (q.offsetHeight) $('quest').style.setProperty('--pied', q.offsetHeight + 'px'); } }
  function veille() { const q = $('qname'); if (!oeil && q) { oeil = new MutationObserver(nomme); oeil.observe(q, { childList: true, subtree: true, characterData: true }); } nomme(); }

  /* ---------- Le choix : trois tableaux de bord, une baguette chromée entre eux ---------- */
  function band(b, { d }) {
    b.d = d; peint(b, ton(d)); const n = b.querySelector('.big');
    if (!b.f) {
      b.f = fenetre(Math.min(3, devicePixelRatio || 1) * .72);
      // Le texte change sans que la couleur change : le compteur suit le texte.
      const suit = () => { if (!onde('compteur')) return; if (b.f.parentNode !== n) n.append(b.f); const t = n.firstChild && n.firstChild.nodeType === 3 ? n.firstChild.data.replace(/\s/g, '').replace(',', '.') : ''; if (!t || isNaN(t)) return; b.f.suit(Geo.enMetres(+t, b.querySelector('.km').textContent)); };
      new MutationObserver(suit).observe(n, { childList: true, characterData: true, subtree: true }); b.suit = suit;
      const l = b.querySelector('.label b'); if (l) l.style.setProperty('--nom', taille(l.textContent, innerWidth - 50, innerHeight < 740 ? [18, 12, 13, 10] : [20, 15, 16, 11]) + 'px');
    }
    b.suit();
  }

  /* ---------- La fin : le compteur ajoute trois lieux, trois voyants s'allument ---------- */
  const VERT = { fond: '#1f9c86', encre: '#123d36', vif: '#d9381e', key: 'fin' }, LAMPE = [['#6cb8f6', '#2f86d2'], ['#ffc452', '#f0960f'], ['#ff6f58', '#dd3018']];
  let scene = null, rideau = 0;
  const rond = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); };
  function decor(w, h, o, outils) {
    const z = Math.min(3, devicePixelRatio || 1), c = mk(w * z, h * z), g = c.getContext('2d'), k = Math.min(w / 390, (h - 47) / 720), haut = h * .125 + (h < 740 ? 12 : 0);
    g.scale(z, z); g.fillStyle = VERT.fond; g.fillRect(0, 0, w, h); if (pic.tole) g.drawImage(pic.tole, 0, 0, w, h);
    const F = { w: 268 * k, h: 268 * k * H / W, x: (w - 268 * k) / 2, y: haut }; const r = [0, 56, 47, 41, 38, 38][o.trio.length] * k, N = o.trio.length, rang = Math.min(3, N === 4 ? 2 : N), pas = Math.min([0, 330, 165, 122][rang] * k, (w - 34) / rang), y = F.y + F.h + 154 * k;
    g.fillStyle = CREME; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `900 ${35 * k}px ${CHIFFRES}, ${SYS}`; g.shadowColor = 'rgba(0,30,24,.35)'; g.shadowOffsetY = 1.500 * z; Langues.fit(g, Langues.t('endPlaces', { n: o.score }), w - 44); g.fillText(Langues.t('endPlaces', { n: o.score }), w / 2, F.y + F.h + 53 * k);
    g.font = `600 ${17 * k}px ${TEXTE}, ${SYS}`; g.fillText(Langues.t('endOf', { n: o.total }), w / 2, F.y + F.h + 76 * k);
    const place = i => { const l = i / rang | 0, m = Math.min(rang, N - l * rang); return [w / 2 + (i % rang - (m - 1) / 2) * pas, y - (N > 3 ? 22 * k : 0) + l * 150 * k]; };
    o.trio.forEach((p, i) => { // le nom de chaque lieu sous son voyant
      const [x, y] = place(i); let s = 15 * k, l; do { g.font = `700 ${s}px ${TITRE}, ${SYS}`; l = outils.wrap(g, p.name, pas - 8); } while ((l.length > 3 || l.some(t => g.measureText(t).width > pas - 8)) && (s -= .5) > 8.500);
      l.slice(0, 3).forEach((t, j) => g.fillText(t, x, y + r + 32 * k + j * s * 1.2));
    });
    g.shadowColor = 'transparent'; if (pic.vis) [[22, F.y + F.h + 20 * k], [w - 22, F.y + F.h + 20 * k], [22, h - 40], [w - 22, h - 40]].forEach(([x, v]) => g.drawImage(pic.vis, x - 12 * k, v - 12 * k, 24 * k, 24 * k));
    const roul = mk(W * z * F.w / W, H * z * F.w / W); return scene = { w, h, o, c, F, r, place, k, roul, pret: !!(pic.tole && pic.voyant && pic.cadre3 && pic.vis), police };
  }
  /* ---------- La grande fête : l'aiguille va au bout du cadran, un voyant s'allume pour chaque lieu ---------- */
  let grand = null;
  const BOUT = 2.2; // du début au bout du cadran, de part et d'autre du haut
  function tableau(w, h, o, outils) {
    const z = Math.min(3, devicePixelRatio || 1), c = mk(w * z, h * z), g = c.getContext('2d'), k = Math.min(w / 390, (h - 47) / 797), N = o.trio.length, D = { x: w / 2, y: 62 + 138 * k, r: 131 * k };
    g.scale(z, z); g.fillStyle = VERT.fond; g.fillRect(0, 0, w, h); if (pic.tole) g.drawImage(pic.tole, 0, 0, w, h);
    if (pic.cadran) g.drawImage(pic.cadran, D.x - D.r * 1.04, D.y - D.r * 1.04, D.r * 2.08, D.r * 2.08);
    // Les graduations, une couleur chaude au bout ; sept nombres ronds au plus.
    const polaire = (a, r) => [D.x + Math.sin(a) * r, D.y - Math.cos(a) * r]; g.lineCap = 'butt';
    g.strokeStyle = VERT.vif; g.lineWidth = 9 * k; g.beginPath(); g.arc(D.x, D.y, D.r * .845, BOUT * .74 - Math.PI / 2, BOUT - Math.PI / 2); g.stroke();
    const pas = [1, 2, 5, 10, 20, 25, 50, 100, 200].find(p => o.total / p <= 7) || Math.ceil(o.total / 7), sous = Math.max(1, Math.min(5, pas)); g.strokeStyle = g.fillStyle = VERT.encre; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let v = 0; v <= o.total + 1e-6; v += pas / sous) { const gros = Math.abs(v / pas - Math.round(v / pas)) < 1e-6, a = -BOUT + 2 * BOUT * v / o.total, [x, y] = polaire(a, D.r * .885), [x2, y2] = polaire(a, D.r * (gros ? .76 : .82)); g.lineWidth = (gros ? 4 : 1.700) * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (gros && (o.total - v >= pas * .6 || v >= o.total)) { g.font = `900 ${21 * k}px ${CHIFFRES}, ${SYS}`; const [p, q] = polaire(v >= o.total ? a - .24 : a, D.r * .62); g.fillText(Math.round(v), p, q); } } // le dernier nombre s'écarte un peu : l'aiguille s'arrête là
    if (o.total % pas) { const [x, y] = polaire(BOUT, D.r * .885), [x2, y2] = polaire(BOUT, D.r * .76), [p, q] = polaire(BOUT - .24, D.r * .62); g.lineWidth = 4 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); g.fillText(o.total, p, q); }
    // Le titre, puis le mur de voyants.
    const y = D.y + D.r + 52 * k; g.fillStyle = CREME; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,30,24,.35)'; g.shadowOffsetY = 1.500 * z; let s = 36 * k; do g.font = `900 ${s}px ${CHIFFRES}, ${SYS}`; while (g.measureText(o.titre.toUpperCase()).width > w - 44 && --s > 14); g.fillText(o.titre.toUpperCase(), w / 2, y);
    s = 17 * k; do g.font = `600 ${s}px ${TEXTE}, ${SYS}`; while (g.measureText(o.sous).width > w - 44 && --s > 10); g.fillText(o.sous, w / 2, y + 25 * k); g.shadowColor = 'transparent';
    const S = outils.semis(N, 16, y + 40 * k, w - 32, h - y - 40 * k - 34, 88 * k), r = S.s * .38, e = r / 44 * 62;
    if (pic.vis) [[22, D.y - D.r + 6 * k], [w - 22, D.y - D.r + 6 * k], [22, D.y + D.r - 6 * k], [w - 22, D.y + D.r - 6 * k]].forEach(([x, v]) => g.drawImage(pic.vis, x - 12 * k, v - 12 * k, 24 * k, 24 * k));
    // Chaque voyant, éteint puis allumé, dessiné une fois.
    const lampe = (p, i, on) => { const q = mk(r * 4.4 * z, r * 4.4 * z), a = q.getContext('2d'), [c0, c1] = LAMPE[i % 3]; a.scale(z, z); a.translate(r * 2.2, r * 2.2);
      if (on) { const l = a.createRadialGradient(0, 0, r * .9, 0, 0, r * 2.1); l.addColorStop(0, c0); l.addColorStop(1, c0 + '00'); a.globalAlpha = .44; a.fillStyle = l; a.fillRect(-r * 2.2, -r * 2.2, r * 4.4, r * 4.4); a.globalAlpha = 1; }
      rond(a, 0, 0, r + 1); a.fillStyle = '#22594f'; a.fill(); if (on) { const l = a.createRadialGradient(0, -r * .1, 0, 0, 0, r); l.addColorStop(0, c0); l.addColorStop(1, c1); a.fillStyle = l; a.fill(); }
      outils.emoji(a, p.emoji, 0, 0, r * 1.06, on ? 1 : .3); if (!on) { rond(a, 0, 0, r); a.fillStyle = 'rgba(28,74,66,.45)'; a.fill(); } if (pic.voyant) a.drawImage(pic.voyant, -e, -e, 2 * e, 2 * e); return q; };
    const eteint = N > 40 && lampe({ emoji: '' }, 0, false); // petits et éteints, ils se ressemblent tous
    o.trio.forEach((p, i) => { const [x, v] = S.at(i); g.drawImage(eteint || lampe(p, i, false), x - r * 2.2, v - r * 2.2, r * 4.4, r * 4.4); });
    const F = { w: 98 * k, h: 98 * k * H / W, x: D.x - 49 * k, y: D.y + D.r * .45 };
    return grand = { w, h, o, c, k, D, S, r, F, lampe: i => lampe(o.trio[i], i, true), lampes: [], roul: mk(W * z * F.w / W, H * z * F.w / W), pret: ['tole', 'voyant', 'cadre3', 'cadran', 'vis', 'moyeu'].every(n => pic[n]), police };
  }
  function grande(g, w, h, t, o, outils) {
    ['tole', 'voyant', 'cadre3', 'cadran', 'vis', 'moyeu'].forEach(load);
    if (!grand || grand.o !== o || grand.w !== w || grand.h !== h || grand.police !== police || !grand.pret && ['tole', 'voyant', 'cadre3', 'cadran', 'vis', 'moyeu'].every(n => pic[n])) tableau(w, h, o, outils);
    clearTimeout(rideau); rideau = setTimeout(() => { grand = null; }, 1500);
    const { D, S, r, F, k, lampes, roul, c } = grand, N = o.trio.length, HIT = outils.tombe(N, S.c), T = HIT[N - 1]; g.globalAlpha = 1; g.drawImage(c, 0, 0, w, h);
    let v = o.total - N; HIT.forEach(s => { v += smooth(0, .22, t - s); });
    // Les voyants : allumés un par un, puis une vague de lumière les traverse.
    const place = (g, i, L) => { const [x, y] = S.at(i); g.drawImage(lampes[i] || (lampes[i] = grand.lampe(i)), x - L / 2, y - L / 2, L, L); };
    const B = outils.rangs(g, o, w, h, S, HIT, t, (g, i) => { place(g, i, r * 4.4); lampes[i] = null; }, { attend: !grand.pret });
    if (B) { // une longue liste : l'allumage se fait rangée par rangée
      B.montre(g, .1, (l, s) => { g.globalAlpha = s < .04 ? .8 : s < .08 ? .4 : 1; B.rangee(g, l); });
      if (t > T + .5) { g.globalCompositeOperation = 'lighter'; B.chacune(g, (l, y) => { const a = Math.max(0, Math.sin((t - T - .5) * 5 - y / 70)) ** 6; if (a > .04) { g.globalAlpha = a * .45; B.rangee(g, l); } }); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    } else o.trio.forEach((_, i) => { const s = t - HIT[i]; if (s < 0) return; const [x, y] = S.at(i), a = s < .06 ? .8 : s < .1 ? .4 : 1, onde2 = t > T + .5 ? Math.max(0, Math.sin((t - T - .5) * 5 - (x + y) / 90)) ** 6 : 0, b = 1 + .1 * Math.exp(-s * 9) * Math.cos(s * 26) + .09 * onde2, L = r * 4.4 * b; g.globalAlpha = a; place(g, i, L); });
    g.globalAlpha = 1; trace(roul, roues(v, 3), VERT, false); g.save(); g.beginPath(); g.rect(F.x, F.y, F.w, F.h); g.clip(); g.drawImage(roul, F.x, F.y, F.w, F.h); g.restore(); const q = F.w / W; if (pic.cadre3) g.drawImage(pic.cadre3, F.x - 14 * q, F.y - 14 * q, 376 * q, 218 * q);
    // L'aiguille dépasse un peu, tremble au bout.
    const fin = t - T - .1, a = -BOUT + 2 * BOUT * v / o.total + (fin > 0 ? .1 * Math.exp(-fin * 2.2) * Math.sin(fin * 22) + .006 * Math.sin(t * 47) : 0);
    [[3, 5, 'rgba(60,30,10,.28)'], [0, 0, VERT.vif]].forEach(([x, y, c]) => { g.save(); g.translate(D.x + x * k, D.y + y * k); g.rotate(a); g.scale(k, k); g.fillStyle = c; g.beginPath(); g.moveTo(0, -112); g.lineTo(5.500, 24); g.lineTo(-5.500, 24); g.closePath(); g.fill(); g.restore(); });
    if (pic.moyeu) g.drawImage(pic.moyeu, D.x - 24 * k, D.y - 24 * k, 52 * k, 52 * k);
  }
  function fin(g, w, h, t, o, outils) {
    ['tole', 'voyant', 'cadre3', 'vis'].forEach(load);
    if (!scene || scene.o !== o || scene.w !== w || scene.h !== h || scene.police !== police || !scene.pret && pic.tole && pic.voyant && pic.cadre3 && pic.vis) decor(w, h, o, outils);
    clearTimeout(rideau); rideau = setTimeout(() => { if (scene) scene.c.width = scene.roul.width = 0; scene = null; }, 1200);
    const { F, r, place, k } = scene, HIT = Fete.coups(o.trio.length); g.globalAlpha = 1; g.drawImage(scene.c, 0, 0, w, h);
    // Le compteur : un cran par lieu, qui claque.
    const N = o.trio.length; let v = o.score - N; HIT.forEach(s => { const u = clamp((t - s) / .3); v += u < 1 ? smooth(0, .8, u) + .05 * Math.sin(u * Math.PI) * (u > .7 ? 1 : 0) : 1; }); v = Math.max(0, v);
    trace(scene.roul, roues(v, 3), VERT, false); g.save(); g.beginPath(); g.roundRect ? g.roundRect(F.x, F.y, F.w, F.h, 7 * k) : g.rect(F.x, F.y, F.w, F.h); g.clip(); g.drawImage(scene.roul, F.x, F.y, F.w, F.h); g.restore();
    const q = F.w / W; if (pic.cadre3) g.drawImage(pic.cadre3, F.x - 14 * q, F.y - 14 * q, 376 * q, 218 * q);
    o.trio.forEach((p, i) => {
      const [x, y] = place(i), s = t - HIT[i], a = s < 0 ? 0 : s < .09 ? .8 : s < .15 ? .35 : 1, [c0, c1] = LAMPE[i % 3], bond = s > 0 ? 1 + .07 * Math.exp(-s * 9) * Math.cos(s * 26) : 1;
      if (a) { const R = r * 2.1, l = g.createRadialGradient(x, y, r * .9, x, y, R); g.globalAlpha = a * (.55 + .25 * Math.exp(-Math.max(0, s) * 4)); l.addColorStop(0, c0); l.addColorStop(1, c0 + '00'); g.fillStyle = l; g.fillRect(x - R, y - R, 2 * R, 2 * R); g.globalAlpha = 1; }
      g.save(); g.translate(x, y); g.scale(bond, bond); rond(g, 0, 0, r + 1); g.fillStyle = '#22594f'; g.fill();
      if (a) { const l = g.createRadialGradient(0, -r * .1, 0, 0, 0, r); l.addColorStop(0, c0); l.addColorStop(1, c1); g.globalAlpha = a; g.fillStyle = l; g.fill(); g.globalAlpha = 1; }
      outils.emoji(g, p.emoji, 0, 0, r * 1.06, .34 + .66 * a); if (!a) { rond(g, 0, 0, r); g.fillStyle = 'rgba(28,74,66,.45)'; g.fill(); }
      const e = r / 44 * 62; if (pic.voyant) g.drawImage(pic.voyant, -e, -e, 2 * e, 2 * e); g.restore();
    });
    const u = outils.out((t - HIT[N - 1] - .3) / .4); if (u > 0) { g.globalAlpha = u; g.fillStyle = CREME; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const b = Math.min(h - 62, place(N - 1)[1] + r + (N > 3 ? 104 : 172) * k); g.font = `700 ${30 * k}px ${TITRE}, ${SYS}`; Langues.fit(g, Langues.t('endRoad'), w - 44); g.fillText(Langues.t('endRoad'), w / 2, b + 10 * (1 - u)); g.font = `600 ${18 * k}px ${TEXTE}, ${SYS}`; Langues.fit(g, Langues.t('endLights', { n: N }), w - 44); g.fillText(Langues.t('endLights', { n: N }), w / 2, b + 29 * k + 10 * (1 - u)); g.globalAlpha = 1; }
  }

  /* ---------- Passages ---------- */
  function passage(o, P) {
    const { to, from, W: w, H: h, back } = o;
    if (o.big) { // la baguette chromée traverse l'écran ; le suivant se découvre derrière elle
      const e = P.edge(w, 20, ''); e.classList.add('baguette'); const a = back ? -20 : h + 10, b = back ? h + 10 : -20, far = back ? -2 * h : 3 * h, poly = y => `polygon(0px ${y}px, ${w}px ${y}px, ${w}px ${far}px, 0px ${far}px)`, d = { duration: 620, easing: 'cubic-bezier(.5, .05, .2, 1)', fill: 'both' }, at = y => `translateY(${y - 6}px)`;
      return { parts: [e], list: [[to, { clipPath: [poly(a), poly(b)] }, d], [e, { transform: [at(a), at(b)] }, d]] };
    }
    // Entre deux menus : l'écran tourne d'un cran, comme un rouleau.
    const s = back ? -1 : 1, r = h / 2, T = a => `perspective(${2.6 * h}px) translateZ(${-r}px) rotateX(${a}deg) translateZ(${r}px)`, d = { duration: 460, easing: 'cubic-bezier(.45, .05, .2, 1)', fill: 'both' }, n = [to, from].filter(Boolean);
    n.forEach(x => { x.style.backfaceVisibility = 'hidden'; x.style.transformOrigin = '50% 50%'; });
    const noir = P.edge(w, h, '#1b1512');
    return { parts: [noir], start: () => { noir.style.zIndex = 0; n.forEach(x => { if (!x.style.zIndex) x.style.zIndex = 5; }); }, list: [[to, { transform: [T(-90 * s), T(0)], filter: ['brightness(.45)', 'brightness(1)'] }, d], from && [from, { transform: [T(0), T(90 * s)], filter: ['brightness(1)', 'brightness(.45)'] }, d]], end: () => n.forEach(x => { x.style.backfaceVisibility = x.style.transformOrigin = x.style.zIndex = ''; }) };
  }
  // Contact : pendant que la fenêtre du choix prend sa place, le cadran se pose et l'aiguille fait le tour d'essai d'un tableau de bord qu'on allume.
  const FLY = [640, 'cubic-bezier(.45, .1, .2, 1)'];
  function flair(back, { edge }) {
    const box = $('deco'), o = { duration: FLY[0], direction: back ? 'reverse' : 'normal', fill: 'both' };
    if (box && box.c) {
      const go = (n, f, e) => n.animate(f, { ...o, easing: e || FLY[1] }).finished.then(a => a.cancel(), () => {});
      go(box.c, { opacity: [0, 0, 1, 1], offset: [0, .22, .6, 1], transform: ['translateY(26vh) scale(.86)', 'translateY(26vh) scale(.86)', 'none', 'none'] });
      box.querySelectorAll('.cp-vis').forEach(n => go(n, { opacity: [0, 0, 1], offset: [0, .7, 1] }));
      [box.a, box.o].forEach(n => { const g = n.parentNode; go(g, { rotate: ['-150deg', '-150deg', '12deg', '0deg'], offset: [0, .3, .82, 1] }, 'linear'); });
    }
    return [edge(1, 1, 'none'), { opacity: [0, 0] }];
  }

  /* ---------- Sons : rouleau, relais, démarreur, carillon de bord ---------- */
  function kit({ osc, noise, low, hz, drum, bell }) {
    const cr = (c, o, t, p, f = 1) => { noise(c, o, t, 'bandpass', 3100 * f, 1.6, p, .009); osc(c, o, t, 'triangle', 760 * f, 420 * f, p * .6, .001, .03); osc(c, o, t, 'sine', 240 * f, 170 * f, p * .5, .001, .05); };
    const relais = (c, o, t, p) => { cr(c, o, t, p, .8); cr(c, o, t + .028, p * .45, 1.3); };
    const rouleau = (c, o, t, n, p, pas) => { for (let i = 0; i < n; i++) cr(c, o, t + i * pas * (1 + i * .12), p * (.55 + .45 * i / n), 1.1 - i * .03); };
    // Un petit quatre cylindres, étouffé par l'habitacle : quelques tours, puis il s'éloigne.
    const moteur = (c, o, t, f0, f1, p, d) => { const w = low(c, o, t, 340, 520, d, 1.1); osc(c, w, t, 'sawtooth', f0, f1, p, d * .25, d * .75); osc(c, w, t, 'square', f0 / 2, f1 / 2, p * .5, d * .25, d * .75); osc(c, w, t, 'triangle', f0 * 2.01, f1 * 2.01, p * .4, d * .2, d * .7); noise(c, o, t, 'lowpass', 260, .7, p * .5, d * .7, d * .3); };
    const carillon = (c, o, t, n, p, d = .9) => { osc(c, o, t, 'sine', hz(n), hz(n), p, .004, d); osc(c, o, t, 'sine', hz(n) * 2.01, hz(n) * 2, p * .34, .003, d * .5); osc(c, o, t, 'triangle', hz(n) * 3, hz(n) * 3, p * .1, .002, d * .22); };
    // Une touche de piano électrique, douce, un peu tremblée par le haut-parleur de portière.
    const rhodes = (c, o, t, n, p, d) => { osc(c, o, t, 'sine', hz(n), hz(n), p, .006, d); osc(c, o, t, 'sine', hz(n) * 1.003, hz(n) * 1.003, p * .5, .008, d); osc(c, o, t, 'triangle', hz(n) * 2, hz(n) * 2, p * .14, .003, d * .5); osc(c, o, t, 'sine', hz(n) * 7, hz(n) * 7, p * .05, .001, .06); };
    return {
      tap: (c, o, t) => cr(c, o, t, .3),
      pick: (c, o, t) => { relais(c, o, t, .3); moteur(c, o, t + .06, 58, 92, .16, .5); rouleau(c, o, t + .12, 5, .16, .055); carillon(c, o, t + .5, 7, .07, .4); },
      back: (c, o, t) => { rouleau(c, o, t, 3, .2, .05); relais(c, o, t + .2, .24); },
      arrive: (c, o, t) => { relais(c, o, t, .22); [[0, 12], [.17, 16], [.34, 19]].forEach(([s, n]) => carillon(c, o, t + .06 + s, n, .13, s > .3 ? 1.2 : .6)); },
      done: (c, o, t) => { relais(c, o, t, .36); carillon(c, o, t + .06, 14, .13, .4); carillon(c, o, t + .17, 19, .14, .8); },
      stamp: (c, o, t, i) => { relais(c, o, t, .5); drum(c, o, t, .24, 120); carillon(c, o, t + .06, [7, 11, 14][i], .15, .6); },
      // Petite ballade du soir, originale, en sol : basse ronde, piano électrique, balais.
      // Le moteur monte, l'aiguille touche le bout : la ballade du soir accélère et finit sur un carillon.
      grande: (c, o, t) => {
        relais(c, o, t, .4); moteur(c, o, t, 62, 150, .15, .8); const B = 60 / 126, at = b => t + .25 + b * B; [[0, -26], [1, -19], [2, -22], [3, -15], [4, -21], [5, -14], [6, -26]].forEach(([b, n]) => { osc(c, o, at(b), 'sine', hz(n), hz(n), .26, .008, b === 6 ? 1.3 : B * .8); osc(c, o, at(b), 'triangle', hz(n) * 2, hz(n) * 2, .08, .006, B * .6); });
        [[0, [-7, -3, 2, 7]], [1.5, [-7, -3, 2, 7]], [2, [-3, 2, 5, 9]], [3.5, [-3, 2, 5, 9]], [4, [-2, 3, 7, 12]], [5, [-5, 0, 3, 10]], [6, [-7, -3, 2, 9, 14]]].forEach(([b, l]) => l.forEach((n, i) => rhodes(c, o, at(b) + i * .012, n, .05, b === 6 ? 1.8 : B * 1.2)));
        [[0, 14, .7], [.75, 17, .7], [1.5, 21, .5], [2, 24, 1], [3, 21, .5], [3.5, 19, .5], [4, 22, .8], [4.75, 24, .4], [5.25, 27, .7], [6, 26, 2.8]].forEach(([b, n, d]) => rhodes(c, o, at(b), n, .12, d * B * 1.1)); for (let i = 0; i < 13; i++) noise(c, o, at(i / 2), 'highpass', 6500, .7, i % 2 ? .02 : .035, .05, .008); [1, 3, 5].forEach(b => noise(c, o, at(b), 'bandpass', 2300, .7, .07, .09)); [0, 2, 4, 6].forEach(b => drum(c, o, at(b), .2, 110)); [26, 33, 38].forEach((n, i) => carillon(c, o, at(6.5 + i * .25), n - 12, .07, 1.1));
      },
      party: (c, o, t) => {
        const B = 60 / 112, E = B / 2; [[0, -26], [1.5, -19], [2, -22], [3.5, -17], [4, -21], [5.5, -14], [6, -26]].forEach(([b, n]) => { osc(c, o, t + b * B * .8, 'sine', hz(n), hz(n), .26, .008, B * .9); osc(c, o, t + b * B * .8, 'triangle', hz(n) * 2, hz(n) * 2, .08, .006, B * .6); });
        [[0, [-7, -3, 2]], [2, [-5, -1, 5]], [4, [-9, -2, 3]], [6, [-7, -3, 2, 9]]].forEach(([b, l]) => l.forEach((n, i) => rhodes(c, o, t + b * B * .8 + i * .012, n, .055, b === 6 ? 1.7 : B * 1.5)));
        [[0, 14, 1], [1, 17, .5], [1.5, 21, 1.1], [2.75, 19, .5], [3.25, 17, .6], [4, 15, .8], [4.75, 19, .5], [5.25, 24, .7], [6, 21, 2.6]].forEach(([b, n, d]) => rhodes(c, o, t + b * B * .8, n, .12, d * B * 1.1));
        for (let i = 0; i < 13; i++) noise(c, o, t + i * E * .8, 'highpass', 6500, .7, i % 2 ? .02 : .035, .05, .008); [1, 3, 5].forEach(b => noise(c, o, t + b * B * .8, 'bandpass', 2300, .7, .06, .09)); cr(c, o, t + 6 * B * .8, .1);
      }
    };
  }
  return { make, quest, turn, band, fin, grande, passage, flair, kit, FLY };
})();
Styles.add('compteur', {
  fonts: ['KCompteur', 'KCompteurTitre', 'KCompteurTexte'], long: 5.2, pane: true, fit: () => 1,
  make: Compteur.make, quest: Compteur.quest, turn: Compteur.turn, band: Compteur.band, fin: Compteur.fin, grande: Compteur.grande, passage: Compteur.passage, flair: Compteur.flair, kit: Compteur.kit, fly: Compteur.FLY,
});
