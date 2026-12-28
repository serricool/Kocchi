/* © 2026 Léo Fournier. All rights reserved. */
/* Estampe : une gravure sur bois tirée en couleurs. Les planches (mer, vague, Fuji, barque, cerisier) sont imprimées d'avance dans
   estampe-planche.webp par notre propre atelier ; tous les dessins sont originaux. Une unité --u vaut un point sur un écran de 390 x 844. */
const Estampe = (() => {
  const I = '#10223c', C = '#faf3e0', ROUGE = '#c8321c', MER = '#123662', NS = 'http://www.w3.org/2000/svg', TAU = Math.PI * 2;
  const PX = 2.2, LARGE = 858, HAUT = 1375; // pixels par point, taille de la planche
  const PIECES = { large: [0, 0, 858, 172], avant: [0, 176, 858, 185], vague: [0, 365, 528, 497], cerisier: [537, 365, 321, 290], cote: [0, 866, 735, 224], barque: [0, 1094, 290, 277] };
  const dice = q => () => (q = q * 16807 % 2147483647) / 2147483647, f1 = v => v.toFixed(1);
  const svg = (box, inner, more = {}) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', box); for (const k in more) s.setAttribute(k, more[k]); s.innerHTML = inner; return s; };
  const image = src => { const i = new Image(); i.src = src; return i; };
  let planche, sceaux, papier, voile = null, encre = null;
  const charger = () => { if (!planche) { planche = image('app/estampe-planche.webp'); sceaux = image('app/estampe-sceaux.webp'); papier = image('app/estampe-papier.webp'); } };

  /* ---------- Le trait : un coup de pinceau, plein au milieu, pointu aux bouts ---------- */
  function trait(P, w, seed = 1) {
    const r = dice(seed), n = P.length, up = [], down = [];
    P.forEach(([x, y], i) => { const [a, b] = P[Math.max(0, i - 1)], [c, d] = P[Math.min(n - 1, i + 1)], l = Math.hypot(c - a, d - b) || 1, t = i / (n - 1), h = w / 2 * Math.min(1, t * 5, (1 - t) * 5) ** .7 * (.75 + r() * .5), nx = -(d - b) / l * h, ny = (c - a) / l * h; up.push(`${f1(x + nx)} ${f1(y + ny)}`); down.unshift(`${f1(x - nx)} ${f1(y - ny)}`); });
    return `M${up.join('L')}L${down.join('L')}Z`;
  }
  // Une griffe d'écume : elle s'enroule en s'amincissant.
  function griffe(x, y, a, L, tour, w) {
    const up = [], down = [], n = 9;
    for (let i = 0; i <= n; i++) { const t = i / n, h = a + tour * t ** 1.5, q = w / 2 * (1 - t) ** .62; up.push(`${f1(x - Math.sin(h) * q)} ${f1(y + Math.cos(h) * q)}`); down.unshift(`${f1(x + Math.sin(h) * q)} ${f1(y - Math.cos(h) * q)}`); x += Math.cos(h) * L / n; y += Math.sin(h) * L / n; }
    return `M${up.join('L')}L${down.join('L')}Z`;
  }
  const oiseau = (x, y, z, k) => `<path transform="translate(${x} ${y}) scale(${z})" d="M-21 ${-6 - k}C-13 -11 -5 -7 -.500 .5C4 -8 12 ${-13 + k} 22 ${-9 + k}C14 -8.500 6 -3 2.500 5C1.500 7.500 .8 9 -1 10.500C-1.800 8 -2.800 6 -4 4C-7.500 -2 -13 -5 -21 ${-6 - k}Z" fill="${I}"/>`;
  // Banc de brume : bord net dessiné d'un côté, fondu de l'autre, quelques filets gravés.
  const brume = (c, x, y, w, sens) => `<g class="${c}"><g transform="translate(${x} ${y})${sens < 0 ? ' scale(-1 1)' : ''}"><path d="M0 0H${w - 30}a6.500 6.500 0 0 1 0 13H${w * .42}a5 5 0 0 0 0 10H${w - 8}a7 7 0 0 1 0 14H${w * .3}a4.500 4.500 0 0 0 0 9H${w * .62}a5.500 5.500 0 0 1 0 11H0Z" fill="url(#esb)"/><path d="M${w * .16} 3.500H${w - 31}M${w * .3} 26.500H${w - 9}M${w * .3} 33.500H${w - 14}M${w * .2} 53.500H${w * .6}" stroke="#7fa9c6" stroke-width=".8" stroke-linecap="round" opacity=".7"/></g></g>`;

  function piece(nom, classe) {
    const [x, y, w, h] = PIECES[nom], d = document.createElement('div'), s = d.style, u = v => `calc(var(--u) * ${(v / PX).toFixed(3)})`;
    d.className = `es ${classe || 'es-' + nom}`; s.width = u(w); s.height = u(h); s.backgroundSize = `${u(LARGE)} ${u(HAUT)}`; s.backgroundPosition = `${u(-x)} ${u(-y)}`;
    return d;
  }
  // Le fil du bois et les fibres du papier, posés une fois pour toutes sur le ciel, le soleil et la mer.
  function poser(c) {
    const g = c.getContext('2d'), aller = () => { c.width = voile.width; c.height = voile.height; g.drawImage(voile, 0, 0); };
    if (voile) return aller();
    papier.decode().then(() => {
      if (!voile) { voile = document.createElement('canvas'); voile.width = papier.naturalWidth; voile.height = papier.naturalHeight; const v = voile.getContext('2d'); v.drawImage(papier, 0, 0); const m = v.getImageData(0, 0, voile.width, voile.height), d = m.data; for (let i = 0; i < d.length; i += 4) { d[i + 3] = Math.max(0, 253 - d[i]); d[i] = 16; d[i + 1] = 16; d[i + 2] = 34; } v.putImageData(m, 0, 0); }
      aller();
    }).catch(() => {});
  }
  function decor() {
    charger();
    const b = document.createElement('div'), r = dice(17), group = (c, ...kids) => { const d = document.createElement('div'); d.className = c; d.append(...kids); return d; };
    let rond = ''; for (let i = 0; i < 240; i++) { const a = i / 240 * TAU, q = 99 + (r() - .5) * .35 + Math.sin(a * 3 + 1) * .5 + Math.sin(a * 11) * .25; rond += `${i ? 'L' : 'M'}${f1(Math.cos(a) * q)} ${f1(Math.sin(a) * q)}`; }
    const soleil = svg('-100 -100 200 200', `<defs><linearGradient id="ess" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor"/><stop offset=".3" stop-color="currentColor" stop-opacity=".96"/><stop offset="1" stop-color="currentColor" stop-opacity=".5"/></linearGradient></defs><path d="${rond}Z" fill="url(#ess)"/>`, { class: 'sun' });
    const vb = '0 0 390 844', bas = { preserveAspectRatio: 'xMidYMax slice' };
    const ciel = svg(vb, `<defs><linearGradient id="esb"><stop offset="0" stop-color="${C}" stop-opacity=".95"/><stop offset=".6" stop-color="${C}" stop-opacity=".82"/><stop offset="1" stop-color="${C}" stop-opacity=".3"/></linearGradient></defs>${brume('k1', 404, 246, 150, -1)}${brume('k2', -16, 484, 104, 1)}${brume('k3', 404, 500, 84, -1)}`, bas);
    const petale = `<path d="M0 -9.500C5.500 -7 7.500 2.500 .5 9.500C-6.500 4 -6.500 -5 -2.200 -8.700L-.9 -6.400Z" fill="#f6b4c4" stroke="${I}" stroke-width=".9" stroke-linejoin="round"/><path d="M.5 8C.2 3 -.2 0 -.8 -4M.4 5C2 2 3 0 3.200 -3" fill="none" stroke="#c9607c" stroke-width=".7" stroke-linecap="round"/>`;
    const petales = svg(vb, `<g class="petales">${[[52, 292, 20, 700], [366, 440, -30, 420], [262, 236, 60, 260], [350, 318, 10, 150], [22, 452, -20, 90], [150, 246, 45, 54], [24, 336, 80, 30]].map(([x, y, a, at]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(1.25)"><g class="stick" data-at="${at}">${petale}</g></g>`).join('')}</g>`, bas);
    const enseigne = svg('0 0 60 160', `<path d="M13.500 6.500L46.800 5.600L47.300 94.200L14 95Z" fill="${I}" opacity=".32"/><path d="M12 5L45 4L45.600 92.600L12.600 93.200Z" fill="${C}" stroke="${I}" stroke-width="1.500" stroke-linejoin="round"/><path d="M15.300 8.200L41.800 7.500L42.300 89.500L15.800 90Z" fill="none" stroke="${I}" stroke-width=".7"/><path d="M12 5L45 4V9.500L12 10.500ZM12.600 87.700L45.600 87.100V92.600L12.600 93.200Z" fill="${ROUGE}" opacity=".9"/>${['こ', 'っ', 'ち'].map((c, i) => `<text class="cartel" x="28.700" y="${32 + i * 23}" font-size="21" text-anchor="middle" fill="${I}">${c}</text>`).join('')}<path d="M19.600 101.300L38.300 100.700L38.800 119.600L20 120.300Z" fill="${ROUGE}"/><path d="M22.500 104.600Q29 106.500 36 104.400M24.500 109H34M26.200 106V117M32.400 106V117" stroke="${C}" stroke-width="1.800" fill="none"/><path d="M21 118.300l1.600 -.5M36.800 102.600l.9 .8M21.300 112.500l.7 .9" stroke="${C}" stroke-width=".9"/>`, { class: 'enseigne haut' });
    const oiseaux = svg('0 0 120 70', oiseau(28, 20, .8, 0) + oiseau(66, 42, .58, 3) + oiseau(20, 52, .44, 2) + oiseau(94, 20, .36, 1), { class: 'oiseaux haut' });
    const voile_ = document.createElement('span'); voile_.className = 'boatemo';
    const profond = document.createElement('div'); profond.className = 'es es-fond';
    profond.append(svg('0 0 390 100', `<defs><pattern id="esv" width="26" height="13" patternUnits="userSpaceOnUse"><g fill="none" stroke="#8fb8d0" stroke-width=".7"><path d="M.5 13a12.500 12.500 0 0 1 25 0M4.500 13a8.500 8.500 0 0 1 17 0M8.500 13a4.500 4.500 0 0 1 9 0"/><path d="M-12.500 6.500a12.500 12.500 0 0 1 14 -5.500M24.500 1a12.500 12.500 0 0 1 14 5.500" opacity=".0"/></g></pattern><linearGradient id="esf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity=".3"/></linearGradient><mask id="esm"><path d="M0 0H390V100H0Z" fill="url(#esf)"/></mask></defs><path d="M0 0H390V100H0Z" fill="url(#esv)" mask="url(#esm)"/>`, { preserveAspectRatio: 'xMidYMin slice' }));
    const grain = document.createElement('canvas'); grain.className = 'es-grain'; poser(grain);
    b.className = 'estampe';
    b.append(soleil, ciel, piece('cote'), group('es-bande w1', piece('large', 'es-tuile'), piece('large', 'es-tuile')), group('barque', piece('barque'), voile_), piece('vague', 'es-vague vague'), group('es-bande w3', piece('avant', 'es-tuile'), piece('avant', 'es-tuile')), profond, oiseaux, piece('cerisier'), petales, enseigne, grain);
    return b;
  }
  // Tout ce qui bouge suit la distance : rien ne s'anime à l'arrêt.
  function quest(deco, { d, base, e, css, mix, clamp }) {
    const $1 = c => deco.querySelector(c), near = clamp(1 - Math.log2(Math.max(d, 15) / 15) / Math.log2(1000 / 15)), u = v => `calc(var(--u) * ${v.toFixed(2)})`, move = (c, x, y, more = '') => { $1(c).style.transform = `translate3d(${u(x)}, ${u(y)}, 0)${more}`; };
    const s = $1('.sun').style; s.transform = `scale(${(.52 + near * .48).toFixed(4)})`; s.color = css(d < 54 ? mix(base, [255, 122, 38], .3) : mix(base, [240, 62, 26], .34 + .3 * clamp(d / 700)));
    move('.w1', -(d * .5 % 388.5), -near * 3); move('.w3', -(d * 1.5 % 388.5), 0);
    move('.vague', -34 + near * 34, 66 - near * 66);
    move('.barque', 332 - near * 40, 697 - near * 6 + Math.sin(d * .35) * 2.5, ` rotate(${(Math.sin(d * .35) * 3.4).toFixed(2)}deg)`);
    [['.k1', near * 34], ['.k2', -near * 30], ['.k3', near * 40]].forEach(([c, x]) => $1(c).setAttribute('transform', `translate(${f1(x)} 0)`));
    const t = $1('.boatemo'); Emojis.met(t, e);
  }

  /* ---------- Le bord entre deux bandes : une lame, son écume en griffes ---------- */
  function bord(i) {
    const r = dice(31 + i * 7), n = 4, ph = i * .37, creux = x => { const t = ((x / 390 * n + ph) % 1 + 1) % 1; return 1 - Math.abs(Math.sin(Math.PI * t)); }; // crêtes pointues, creux ronds
    const Y = x => 17 - 11 * creux(x) ** 1.3 + Math.sin(x / 31 + i) * 1.2, E = x => 7 + 7 * creux(x - 7), P = [], Q = []; for (let x = -20; x <= 410; x += 5) { P.push([x, Y(x)]); Q.push([x, Y(x) + E(x)]); }
    const L = A => A.map(p => p.map(f1).join(' ')).join('L'), veine = (k, x0, w) => { const A = []; for (let x = x0; x < x0 + w; x += 4) A.push([x, Y(x) + E(x) * k]); return trait(A, 1.700, x0 + 9); };
    let g = '', o = '', pale = '', mi = '';
    for (let q = -1; q <= n; q++) { // à chaque crête, une main d'écume qui retombe vers l'avant
      const x = (q - ph) * 390 / n; mi += veine(.62, x - 40 | 0, 62); pale += veine(.4, x - 52 | 0, 40) + veine(.82, x + 14 | 0, 34);
      for (let k = 0; k < 9; k++) { const at = x - 20 + k * 4.4 + r() * 2, l = 5 + k * .9 + r() * 4; g += griffe(at, Y(at) + 1, .35 + r() * .5 + (8 - k) * .07, l, 1.7 + r() * .7, l * .4); }
      for (let k = 0; k < 7; k++) { const a = -.9 + r() * 1.7, d = 17 + r() * 13; o += `M${f1(x + 11 + Math.cos(a) * d)} ${f1(Y(x) + 6 + Math.sin(a) * d * .7)}h.01`; }
    }
    return ['0 0 390 40', `<path class="p" d="M-20 0L${L(P)}V0Z"/><path d="M${L(P)}L${L(Q.reverse())}Z" fill="#1c5288" stroke="${I}" stroke-width="1.300" stroke-linejoin="round"/><path d="${mi}" fill="#7fb0cc"/><path d="${pale}" fill="${C}"/><path d="${trait(P, 5.500, i + 3)}" fill="${I}"/><path d="${trait(P, 3.400, i + 3)}" fill="${C}"/><path d="${g}" fill="${C}" stroke="${I}" stroke-width="1.100" stroke-linejoin="round"/><path d="${o}" stroke="${I}" stroke-width="2.900" stroke-linecap="round"/><path d="${o}" stroke="${C}" stroke-width="1.600" stroke-linecap="round"/>`];
  }
  /* ---------- La lame qui passe d'un écran à l'autre ---------- */
  function lame(W, H) {
    charger();
    const d = document.createElement('div'), c = document.createElement('div'), z = Math.max(1, W / 390), put = (n, x, y, more = '') => { const p = piece(n); p.style.setProperty('--u', z + 'px'); p.style.left = x * z + 'px'; p.style.top = y + 'px'; p.style.transform = more; d.append(p); };
    d.className = 'lame'; d.style.height = H + 'px'; c.className = 'es'; c.style.cssText = `left:0;width:100%;top:70px;bottom:52px;background:${MER}`; d.append(c);
    put('avant', 0, 0); put('large', -140, 58); put('large', 250, 58); put('avant', -200, 104); put('avant', 190, 104); put('large', 0, 162); put('avant', -90, 212); put('avant', 300, 212);
    put('avant', 0, H - 84 * z, 'scaleY(-1)');
    return d;
  }

  /* ---------- La page de fin : une feuille de carnet, la mer en bas, trois sceaux pressés à l'encre rouge ---------- */
  const poncif = (g, nom, x, y, z = 1) => { const [a, b, w, h] = PIECES[nom]; g.drawImage(planche, a, b, w, h, x, y, w / PX * z, h / PX * z); };
  let feuille = null;
  function page(g, w, h, fond, lignes) {
    charger();
    const pret = planche.complete && papier.complete && papier.naturalWidth, cle = [w, h, fond, pret, lignes.length].join();
    if (!feuille || feuille.cle !== cle) {
      const c = document.createElement('canvas'), z = Math.min(3, devicePixelRatio), q = c.getContext('2d'); c.width = w * z; c.height = h * z; q.scale(z, z); c.cle = cle; feuille = c;
      q.fillStyle = fond; q.fillRect(0, 0, w, h);
      if (pret) {
        const k = w / 390; q.save(); q.translate(w + 5, 38); q.scale(-1, 1); poncif(q, 'cerisier', 0, 0, .84); q.restore();
        q.fillStyle = MER; q.fillRect(0, h - 12, w, 12); poncif(q, 'avant', 0, h - 66, k);
        q.globalCompositeOperation = 'multiply'; q.drawImage(papier, 0, 0, w, h); q.globalCompositeOperation = 'source-over';
      }
      q.fillStyle = I; lignes.forEach((y, i) => { const P = []; for (let x = 20; x <= w - 20; x += 14) P.push([x, y + Math.sin(x / 47 + i * 2) * .8]); q.fill(new Path2D(trait(P, 1.9, 7 + i))); });
    }
    g.drawImage(feuille, 0, 0, w, h);
  }
  // L'encre est rouge ; sur une couleur de menu trop proche, elle prend celle du texte.
  const clair = c => c.reduce((s, v, i) => s + (v / 255 <= .04045 ? v / 255 / 12.92 : ((v / 255 + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i], 0) + .05;
  let teinte = '';
  function sceau(g, i, fond, texte) {
    charger();
    const rvb = h => { h = h.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3'); return /^#[0-9a-f]{6}$/i.test(h) ? [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)) : null; }, F = rvb(fond || ''), E = [194, 34, 20], q = F ? clair(F) / clair(E) : 9, ton = Math.max(q, 1 / q) < 1.9 && rvb(texte || '') || E;
    if (teinte !== String(ton)) { teinte = String(ton); encre = null; }
    if (!encre && sceaux.complete && sceaux.naturalWidth) { encre = document.createElement('canvas'); encre.width = 768; encre.height = 256; const e = encre.getContext('2d'); e.drawImage(sceaux, 0, 0); const m = e.getImageData(0, 0, 768, 256), d = m.data; for (let k = 0; k < d.length; k += 4) { d[k + 3] = Math.max(0, d[k] - 6) * 1.16; d[k] = ton[0]; d[k + 1] = ton[1]; d[k + 2] = ton[2]; } e.putImageData(m, 0, 0); }
    if (encre) g.drawImage(encre, i * 256, 0, 256, 256, -62, -62, 124, 124); else { g.fillStyle = `rgb(${ton})`; g.fillRect(-52, -52, 104, 104); }
  }
  /* ---------- La grande fête : le soleil se lève sur la baie, un médaillon imprimé par lieu, puis la vague et les pétales ---------- */
  let baie = null;
  function grande(g, w, h, t, o, { clamp, out, mix, emoji, semis, tombe, pose, rangs, titre, SYS }) {
    charger(); const pret = planche.complete && planche.naturalWidth && papier.complete && papier.naturalWidth, css = getComputedStyle(document.body), fond = css.getPropertyValue('--menu').trim(), ink = css.getPropertyValue('--menuink').trim(), cle = [w, h, fond, !!pret].join(), k = w / 390, F = `KEstampe, ${SYS}`;
    const N = o.trio.length, mer = h - 104 * k, S = semis(N, 16, 172, w - 32, mer - 58 * k - 172, 96), hit = tombe(N, S.c), T = hit[N - 1], f = t - T - .2;
    const toile = (W, H, fn) => { const c = document.createElement('canvas'), z = Math.min(3, devicePixelRatio || 1); c.width = Math.ceil(W * z); c.height = Math.ceil(H * z); const q = c.getContext('2d'); q.scale(z, z); fn(q); return c; };
    if (!baie || baie.cle !== cle || baie.o !== o) {
      const R = S.s * .44, r = dice(43), rond = (q, L, s) => { q.beginPath(); for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, d = L * (1 + (r() - .5) * .012 + Math.sin(a * 3 + s) * .008); q.lineTo(Math.cos(a) * d, Math.sin(a) * d); } q.closePath(); };
      const grain = q => { if (pret) { q.globalCompositeOperation = 'multiply'; q.drawImage(papier, 0, 0, w, h); q.globalCompositeOperation = 'source-over'; } };
      const couleur = (() => { const q = toile(1, 1, q => { q.fillStyle = fond; q.fillRect(0, 0, 1, 1); }).getContext('2d').getImageData(0, 0, 1, 1).data; return Math.hypot(q[0] - 200, q[1] - 50, q[2] - 28) < 95 ? C : ROUGE; })(); // un soleil rouge sur un ciel rouge ne se verrait pas
      baie = { cle, o, R, ciel: toile(w, h, q => { q.fillStyle = fond; q.fillRect(0, 0, w, h); const l = q.createLinearGradient(0, h * .3, 0, mer); l.addColorStop(0, 'rgba(250,243,224,0)'); l.addColorStop(1, 'rgba(250,243,224,.62)'); q.fillStyle = l; q.fillRect(0, 0, w, h); grain(q); }),
        soleil: toile(300, 300, q => { q.translate(150, 150); rond(q, 146, 1); q.fillStyle = couleur; q.fill(); if (pret) { q.globalCompositeOperation = 'multiply'; q.clip(); q.drawImage(papier, -150, -150, 300, 300); } }),
        devant: toile(w, h, q => { if (!pret) return; const u = PIECES.cote; poncif(q, 'cote', (w - u[2] / PX * k * 1.17) / 2, mer - u[3] / PX * k * 1.17 + 22 * k, k * 1.17); q.fillStyle = MER; q.fillRect(0, mer + 40 * k, w, h); poncif(q, 'large', 0, mer - 14 * k, k); poncif(q, 'large', -140 * k, mer + 30 * k, k); poncif(q, 'large', 250 * k, mer + 30 * k, k); }),
        cerisier: toile(w, 160, q => { if (pret) { q.translate(w + 5, 38); q.scale(-1, 1); poncif(q, 'cerisier', 0, 0, .84); } }),
        medaille: [0, 1, 2].map(i => toile(R * 2.5, R * 2.5, q => { q.translate(R * 1.25, R * 1.25); rond(q, R, i); q.fillStyle = 'rgba(16,34,60,.24)'; q.save(); q.translate(R * .05, R * .07); q.fill(); q.restore(); q.fillStyle = C; q.fill(); q.strokeStyle = I; q.lineWidth = Math.max(1, R * .05); q.stroke(); rond(q, R * .86, i + 2); q.strokeStyle = [ROUGE, '#1c5288', '#c98a1c'][i]; q.lineWidth = Math.max(.8, R * .06); q.stroke(); })) };
      const p = dice(8); baie.petales = Array.from({ length: 44 }, () => [p(), p(), 50 + p() * 70, p() * 6, .7 + p() * .8]);
    }
    const b = baie, moi = b; clearTimeout(b.bye); b.bye = setTimeout(() => { if (baie === moi) baie = null; }, 1500);
    const calque = c => g.drawImage(c, 0, 0, w, h); g.globalAlpha = 1; calque(b.ciel);
    // Le soleil monte derrière la montagne à mesure que les lieux arrivent.
    const n = hit.reduce((a, x) => a + out((t - x) / .5), 0) / N, L = 118 * k, y = mer + 60 * k - n * (mer - 172) * .52; g.drawImage(b.soleil, w / 2 - L, y - L, 2 * L, 2 * L); calque(b.devant);
    // La barque, puis la grande vague.
    if (pret) { const a = clamp(f / 2.6), [bx, by, bw, bh] = PIECES.barque; g.save(); g.translate(w + 90 - a * (w * .5 + 30), mer + 10 * k + Math.sin(t * 2.2) * 2.4); g.rotate(Math.sin(t * 2.2) * .05); const e = .8 * k; g.drawImage(planche, bx, by, bw, bh, -bw / PX * e / 2, -bh / PX * e * .72, bw / PX * e, bh / PX * e); g.restore(); const v = out(clamp(f / 1.1)), [vx, vy, vw, vh] = PIECES.vague, z = 1.02 * k; if (v) g.drawImage(planche, vx, vy, vw, vh, -46 * k - (1 - v) * 120 * k, h - vh / PX * z * v + 26 * k + Math.sin(t * 1.4) * 2, vw / PX * z, vh / PX * z); poncif(g, 'avant', -((t * 9) % 60) * k, h - 56 * k, k * 1.18); }
    g.drawImage(b.cerisier, 0, 0, w, 160);
    // Les médaillons, pressés l'un après l'autre.
    const R = b.R, frappe = (c, i, x, m) => { const d = R * 2.5; c.drawImage(b.medaille[i % 3], x - d / 2, m - d / 2, d, d); emoji(c, o.trio[i].emoji, x, m, R * 1.08, c.globalAlpha); }, place = (c, i) => frappe(c, i, ...S.at(i)), B = rangs(g, o, w, h, S, hit, t, place), Q = !B && pose(o, w, h, hit, t, .55, place);
    if (B) B.montre(g, .2, (l, s, m) => { const q = clamp((s + .14) / .14), z = mix(1.45, 1, q ** 3) * (s > 0 ? 1 - .04 * Math.sin(clamp(s / .2) * Math.PI) : 1); g.globalAlpha = q; g.translate(w / 2, m); g.scale(z, z); g.translate(-w / 2, -m); B.rangee(g, l); }, .14); // une planche par rangée
    if (Q) calque(Q.c);
    for (let i = B ? N : Q ? Q.n : 0; i < N; i++) { const s = t - hit[i]; if (s < -.14) break; const [x, m] = S.at(i), q = clamp((s + .14) / .14), z = mix(1.9, 1, q ** 3) * (s > 0 ? 1 - .07 * Math.sin(clamp(s / .2) * Math.PI) : 1); g.save(); g.translate(x, m); g.scale(z, z); g.globalAlpha = q; frappe(g, i, 0, 0); g.restore(); if (s > 0 && S.s > 30) { const e = 1 - clamp(s / .55); g.fillStyle = [ROUGE, '#1c5288', '#c98a1c'][i % 3]; for (let j = 0; j < 9; j++) { const a = j / 9 * TAU + i, D = R * (1 + .55 * out(s / .4)); g.globalAlpha = e; g.beginPath(); g.ellipse(x + Math.cos(a) * D, m + Math.sin(a) * D, R * .07, R * .045, a, 0, TAU); g.fill(); } g.globalAlpha = 1; } }
    // Les pétales s'envolent du cerisier.
    if (f > 0) b.petales.forEach(([a, c, v, q, z]) => { const X = w * (1.25 - a * .9) - f * v * .9 + Math.sin(f * 2 + q) * 14, Y = -30 - c * 160 + f * v * 1.9; if (Y < -10 || X < -10) return; g.save(); g.translate(X, Y); g.rotate(q + f * 1.6); g.scale(z, z * (.5 + .5 * Math.abs(Math.cos(f * 3 + q)))); g.fillStyle = '#f6b4c4'; g.strokeStyle = I; g.lineWidth = .8; g.beginPath(); g.moveTo(0, -7); g.bezierCurveTo(5, -5, 6, 2, .4, 7); g.bezierCurveTo(-5, 3, -5, -4, -1.600, -6.500); g.closePath(); g.fill(); g.stroke(); g.restore(); });
    const a = out((t - .3) / .5); g.globalAlpha = a; g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; titre(g, o.titre, 26, 122, w - 150, 34, n => `400 ${n}px ${F}`); titre(g, o.sous, 26, 149, w - 150, 18, n => `400 ${n}px ${F}`); g.globalAlpha = 1;
  }
  return { decor, quest, bord, lame, page, sceau, grande, charger };
})();
