/* © 2026 Léo Fournier. All rights reserved. */
/* Cassette : une cassette vidéo posée sur une table en bois, sa fiche derrière, tout écrit au feutre.
   Trois images seulement, sans couleur : le relief de la cassette, le grain du bois, l'ombre de la fenêtre (rendus par notre propre moteur). Les teintes viennent de la distance. */
(() => {
  const NS = 'http://www.w3.org/2000/svg', $ = id => document.getElementById(id);
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  // Une image fixe à l'écran coûte moins qu'une toile : dessinée à part, elle y est déposée d'un bloc (sinon, toile ordinaire).
  const hors = typeof OffscreenCanvas !== 'undefined' && !!OffscreenCanvas.prototype.transferToImageBitmap && typeof ImageBitmapRenderingContext !== 'undefined';
  function depose(n, w, h, fn) { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); n.width = w; n.height = h; const c = hors ? new OffscreenCanvas(w, h) : n; fn(c.getContext('2d')); if (hors) n.getContext('bitmaprenderer').transferFromImageBitmap(c.transferToImageBitmap()); return n; }
  const clamp = x => Math.max(0, Math.min(1, x)), css = (c, a = 1) => `rgba(${c.map(Math.round).join(',')},${a})`, mix = (a, b, x) => a.map((v, i) => v + (b[i] - v) * x);
  const hex = s => [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16));
  const div = (cls, ...kids) => { const n = document.createElement('div'); n.className = cls; n.append(...kids); return n; };

  /* ---------- Couleurs : la fiche a exactement la couleur chaud / froid de l'appli, le reste l'accompagne ---------- */
  const AT = [25, 50, 55, 120, 220, 450, 600, 800], RAMPE = {
    fiche: ['d61208', 'dc2c08', 'fc6816', 'ff8b1e', 'ffb45c', 'f6e2c6', 'd6e8ee', 'cbe9f5'],
    bande: ['7e0610', '92080c', 'c81406', 'dc3606', 'e4660c', 'dc9a48', '2a9eea', '1794f0'],
    bois: ['c4381e', 'cc4220', 'e2602e', 'f0a25e', 'f4c692', 'f0dfc6', 'e6ecee', 'e8eff4'],
    ombre: ['5a0014', '64040e', '96140a', 'a62e10', 'b05a30', '7a6c80', '1478b4', '0c70b8'],
    fond: ['28000a', '2c0008', '380804', '3a1406', '3e2412', '2a2e40', '0e3052', '0a2c56'],
    coque: ['2a1c1e', '2a1c1e', '2c2020', '2c2422', '2e2826', '2e3036', '2c3440', '2b3441'],
    papier: ['fdeee0', 'fdeee0', 'fdf0dc', 'fdf2e0', 'fcf4e6', 'fbf6ea', 'f8f9f8', 'f8fafb']
  };
  for (const k in RAMPE) RAMPE[k] = RAMPE[k].map(hex);
  function tons(d, base, ink) {
    let i = 0; while (i < AT.length - 2 && d > AT[i + 1]) i++;
    const x = clamp((d - AT[i]) / (AT[i + 1] - AT[i])), o = { i, x, encre: ink === '#ffffff' ? 'blanc' : d < 330 ? 'brun' : 'bleu' };
    for (const k in RAMPE) o[k] = mix(RAMPE[k][i], RAMPE[k][i + 1], x);
    o.fiche = base; o.cle = base.map(v => Math.round(v / 7)).join() + o.encre; return o;
  }
  const palier = j => Object.fromEntries(Object.keys(RAMPE).map(k => [k, RAMPE[k][j]]));
  const nums = s => s.match(/[\d.]+/g).slice(0, 3).map(Number);
  const BLEU = '#1a2a78';

  /* ---------- Les images, changées une fois en calques d'ombre et de lumière ---------- */
  const pic = {}; let pret = null;
  const image = f => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = f; });
  // Le gris moyen devient transparent ; plus sombre : du noir, plus clair : du blanc.
  function calque(img, gris, sol) {
    const c = mk(img.width, img.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const im = g.getImageData(0, 0, c.width, c.height), d = im.data, s = sol && g.createImageData(c.width, c.height);
    for (let i = 0; i < d.length; i += 4) {
      const v = d[i] / gris, a = d[i + 3];
      if (sol && d[i] < 14) { s.data[i + 3] = a; d[i + 3] = 0; continue; } // hors de la cassette : l'ombre portée
      const up = v > 1.012; d[i] = d[i + 1] = d[i + 2] = up ? 255 : 0; d[i + 3] = up ? Math.min(150, (v - 1.012) * 560) : v > .985 ? 0 : (1 - v) * a;
    }
    g.putImageData(im, 0, 0); if (!sol) return c;
    const t = mk(c.width, c.height); t.getContext('2d').putImageData(s, 0, 0); return [c, t];
  }
  function charge() {
    return pret = pret || Promise.all(['app/cassette-coque.webp', 'app/cassette-bois.webp', 'app/cassette-ombre.webp'].map(image)).then(([a, b, c]) => {
      if (!a || !b || !c) { pret = null; return; }
      [pic.relief, pic.sol] = calque(a, 188.7, true); pic.grain = calque(b, 150); pic.fenetre = c;
      const n = mk(128, 128), g = n.getContext('2d'), im = g.createImageData(128, 128); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < im.data.length; i += 4) { const v = r(); im.data[i] = im.data[i + 1] = im.data[i + 2] = v > .5 ? 255 : 0; im.data[i + 3] = Math.abs(v - .5) * 13; } g.putImageData(im, 0, 0); pic.fibre = n; // fibre du papier
      refait();
    });
  }

  /* ---------- La cassette, en pixels d'un écran de 390 ; (0, 0) est le coin de son image ---------- */
  const U = 39, IW = 464, IH = 331.5, X = (x, h = 1.5) => ((x - .75) * 90 / (90 - h) + 5.95) * U, Y = (y, h = 1.5) => ((-y - .72) * 90 / (90 - h) + 4.25) * U;
  const BOX = { x: X(-4.75), y: Y(3.14), w: X(4.75) - X(-4.75), h: Y(-3.12) - Y(3.14) }, ETI = { x: X(-4.18), y: Y(2.26), w: X(4.18) - X(-4.18), h: Y(.78) - Y(2.26) };
  const FEN = [[-3.65, -.42], [.42, 3.65]].map(([a, b]) => [X(a), Y(.78), X(b) - X(a), Y(-1.58) - Y(.78)]), AXE = [[X(-2.1, 1.1), Y(-.42, 1.1)], [X(2.1, 1.1), Y(-.42, 1.1)]], LANG = [X(3.15 - .6), Y(-2.23), X(3.15 + .6) - X(3.15 - .6), Y(-2.61) - Y(-2.23)];
  const RMAX = 1.92 * U, RMIN = 1.0 * U, rayons = p => [1 - p, p].map(q => Math.sqrt(RMIN ** 2 + (RMAX ** 2 - RMIN ** 2) * q) / RMAX);
  const rond = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const cercle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); };
  // La bande enroulée : des tours serrés et deux reflets en éventail.
  let disque = null, moyeux = {};
  function rouleau() {
    if (disque) return disque; const z = 2, R = RMAX * z, c = disque = mk(R * 2, R * 2), g = c.getContext('2d'); g.translate(R, R);
    g.fillStyle = '#5c3222'; cercle(g, 0, 0, R - 1); g.fill(); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let q = R - 2; q > 30; q -= 1.5 + r() * 3) { g.strokeStyle = r() > .5 ? `rgba(255,205,170,${r() * .13})` : `rgba(20,4,0,${r() * .3})`; g.lineWidth = 1 + r(); cercle(g, 0, 0, q); g.stroke(); }
    [-2.3, .85].forEach(a => { for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(255,214,186,.028)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R - 1, a - .035 * i, a + .035 * i); g.fill(); } });
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2; cercle(g, 0, 0, R - 2); g.stroke(); return c;
  }
  function moyeu(ton = '#f6f5f0') {
    if (moyeux[ton]) return moyeux[ton]; const z = 2.5, S = 84, c = moyeux[ton] = mk(S * z, S * z), g = c.getContext('2d'); g.scale(z, z); g.translate(S / 2, S / 2);
    g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 5 * z; g.fillStyle = ton; cercle(g, 0, 0, 34); g.fill(); g.restore();
    g.strokeStyle = 'rgba(40,40,50,.22)'; g.lineWidth = 1; cercle(g, 0, 0, 33.4); g.stroke(); cercle(g, 0, 0, 27); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.9)'; cercle(g, 0, 0, 28); g.stroke();
    g.fillStyle = '#101014'; cercle(g, 0, 0, 19.5); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.6; cercle(g, 0, 0, 20); g.stroke();
    for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3 + .2); g.fillStyle = 'rgba(90,90,100,.9)'; g.fillRect(11, -3.4, 9.500, 7.800); g.fillStyle = ton; g.fillRect(11, -3.800, 9.500, 7); g.restore(); }
    return c;
  }
  function dessous(g, p, a, ton) { // le fond des fenêtres, les rouleaux et, si `a` est donné, les moyeux
    g.fillStyle = '#17181c'; FEN.forEach(f => g.fillRect(...f));
    rayons(p).forEach((k, i) => { const R = RMAX * k; g.save(); g.beginPath(); g.rect(...FEN[i]); g.clip(); g.drawImage(rouleau(), AXE[i][0] - R, AXE[i][1] - R, R * 2, R * 2); g.restore(); });
    if (a !== null) tourne(g, a, ton);
  }
  const tourne = (g, a, ton) => AXE.forEach(([x, y]) => { g.save(); g.translate(x, y); g.rotate(a); g.drawImage(moyeu(ton), -42, -42, 84, 84); g.restore(); });
  function languette(g, k) { // rouge à gauche : on peut encore effacer ; à droite : rangé
    const [x, y, w, h] = LANG, L = w * .54, u = x + 1 + (w - L - 2) * k; const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#ff6248'); q.addColorStop(.2, '#ee3a24'); q.addColorStop(1, '#c81f10');
    g.fillStyle = 'rgba(0,0,0,.6)'; rond(g, u + 1.500, y + 2, L, h - 2, 2); g.fill(); g.fillStyle = q; rond(g, u, y + 1, L, h - 2.500, 2); g.fill();
    g.fillStyle = 'rgba(90,0,0,.4)'; [.36, .5, .64].forEach(f => g.fillRect(u + L * f - .6, y + 4, 1.200, h - 8.500)); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(u + 2, y + 1.600, L - 4, 1);
  }
  // Coque, volet, étiquette, vis : la couleur d'abord, le relief par-dessus. Les fenêtres restent ouvertes.
  function dessus(g, { coque, volet, papier, trait, fond }, claire) {
    g.save(); g.globalAlpha = .74; g.drawImage(teint(pic.sol, fond), 0, 0, IW, IH); g.globalAlpha = 1;
    g.fillStyle = css(coque); g.beginPath(); { const r = 7, { x, y, w, h } = BOX; g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); FEN.forEach(f => g.rect(...f)); } g.fill('evenodd');
    const lum = g.createLinearGradient(BOX.x, BOX.y, BOX.x + BOX.w * .7, BOX.y + BOX.h); lum.addColorStop(0, `rgba(255,255,255,${claire ? .3 : .1})`); lum.addColorStop(1, `rgba(0,0,0,${claire ? .08 : .14})`); g.fillStyle = lum; g.fill('evenodd');
    g.fillStyle = css(volet); g.fillRect(X(-4.05, 1.57), Y(3.14, 1.57), X(4.05, 1.57) - X(-4.05, 1.57), Y(2.3, 1.57) - Y(3.14, 1.57));
    g.fillStyle = css(papier); rond(g, ETI.x, ETI.y, ETI.w, ETI.h, 3.500); g.fill(); g.save(); g.clip(); g.fillStyle = css(trait); g.fillRect(ETI.x, ETI.y, ETI.w, 5.500); g.fillStyle = css(mix(trait, papier, .62)); g.fillRect(ETI.x + 10, ETI.y + 37, ETI.w - 20, 1); g.restore();
    g.fillStyle = '#b4b6ba'; [[-4.45, -2.85], [4.45, -2.85], [-4.45, 2.55], [4.45, 2.55], [0, -2.82]].forEach(([x, y]) => { cercle(g, X(x), Y(y), 5); g.fill(); });
    g.fillStyle = '#0a0a0c'; g.fillRect(...LANG);
    // Vitre : un voile clair et deux reflets en biais.
    g.save(); g.beginPath(); FEN.forEach(f => g.rect(...f)); g.clip(); g.fillStyle = 'rgba(190,205,220,.07)'; g.fillRect(0, 0, IW, IH); g.fillStyle = 'rgba(255,255,255,.075)'; FEN.forEach(([x, y, w, h]) => { g.beginPath(); g.moveTo(x + w * .5, y); g.lineTo(x + w * .8, y); g.lineTo(x + w * .38, y + h); g.lineTo(x + w * .08, y + h); g.fill(); g.beginPath(); g.moveTo(x + w * .88, y); g.lineTo(x + w * .94, y); g.lineTo(x + w * .52, y + h); g.lineTo(x + w * .46, y + h); g.fill(); }); g.restore();
    g.drawImage(pic.relief, 0, 0, IW, IH); g.restore();
  }
  // Un calque noir teinté ; deux toiles de travail suffisent à tout le style.
  const pots = {};
  function teint(src, c) { const p = pots[src.width] = pots[src.width] || mk(src.width, src.height), g = p.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = css(c); g.fillRect(0, 0, p.width, p.height); return p; }
  // L'ombre de la fenêtre, calée sur l'écran entier, où que soit l'objet.
  function lumiere(g, c, a, W, H) { g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.imageSmoothingQuality = 'high'; g.drawImage(teint(pic.fenetre, c), 0, 0, W, H); g.restore(); }
  function bois(g, L, W, H) { g.fillStyle = css(L.bois); g.fillRect(0, 0, W, H); g.globalAlpha = .9; g.drawImage(pic.grain, 0, 0, W, H); g.globalAlpha = 1; }
  function fiche(g, L, x, y, w, h, bande, lignes = 0, pas = 41) {
    g.save(); g.shadowColor = css(L.fond, .55); g.shadowBlur = 9; g.shadowOffsetX = 5; g.shadowOffsetY = 6; g.fillStyle = css(L.fiche); rond(g, x, y, w, h, 4); g.fill(); g.restore();
    g.save(); rond(g, x, y, w, h, 4); g.clip();
    const q = g.createLinearGradient(x, y, x + w * .7, y + h); q.addColorStop(0, 'rgba(255,255,255,.16)'); q.addColorStop(.6, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x, y, w, h);
    g.fillStyle = css(L.bande); g.fillRect(x, y, w, bande); g.fillStyle = css(L.fond, .22); g.fillRect(x, y + bande, w, .8);
    g.fillStyle = css(mix(L.bande, L.fiche, .4)); for (let i = 0; i < lignes; i++) g.fillRect(x + 22, y + h - 22 - i * pas, w - 44, 1.100);
    g.fillStyle = g.createPattern(pic.fibre, 'repeat'); g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x, y, w, 1); g.fillRect(x, y, 1, h); g.fillStyle = css(L.fond, .28); g.fillRect(x + w - 1, y, 1, h); g.fillRect(x, y + h - 1, w, 1); g.restore();
  }

  /* ---------- Le nom sur l'étiquette : la plus grande écriture qui tient, sur une ou deux lignes ---------- */
  let regle = null;
  const large = (t, s) => { regle = regle || mk(1, 1).getContext('2d'); regle.font = `${s}px KCassette, -apple-system, system-ui, sans-serif`; return regle.measureText(t).width; };
  function ecrit(nom, desc, w) {
    let s = 26.5; while (s > 21 && large(nom, s) > w) s -= .5;
    if (large(nom, s) <= w) { let k = 15.500; while (k > 11 && large(desc, k) > w) k -= .5; return { s, k, lignes: [nom] }; }
    const mots = nom.split(' ');
    for (s = 22.500; ; s -= .5) {
      const l = ['']; mots.forEach(m => { const p = l[l.length - 1]; if (p && large(p + ' ' + m, s) > w) l.push(m); else l[l.length - 1] = p ? p + ' ' + m : m; });
      const reste = w - large(l[l.length - 1], s) - 10; let k = 16; while (k > 11.500 && large(desc, k) > reste) k -= .5;
      if ((l.length < 3 && l.every(t => large(t, s) <= w) && large(desc, k) <= reste) || s < 11) return { s, k, lignes: l };
    }
  }
  const PAUME = 58; // place gardée à droite pour la gommette
  function etiquette(n, nom, desc, k) {
    const r = ecrit(nom, desc, ETI.w - PAUME - 12); n[0].style.fontSize = r.s * k + 'px'; n[0].style.lineHeight = 1.06; n[1].style.fontSize = r.k * k + 'px';
    if (n[2]) n[0].replaceChildren(...r.lignes.flatMap((l, i) => i ? [document.createElement('br'), l] : [l]));
  }

  /* ---------- L'écran de la flèche ---------- */
  let G = null; // mesures de l'écran, en vrais pixels
  function mesure() {
    const W = document.documentElement.clientWidth || innerWidth, H = document.body.clientHeight || innerHeight, k = W / 390, bas = H - 100 * Math.min(1, H / 844), c = bas - BOX.h * k, haut = Math.min(76, H * .09), tall = H / W > 2;
    G = { W, H, k, c, haut, h: c + 6 * k - haut, tall };
    const s = $('quest').style, v = (n, x) => s.setProperty(n, x.toFixed(1) + 'px'), utile = G.h - 26;
    v('--u', k); v('--haut', haut); v('--boite', c); v('--eti', c + (ETI.y - BOX.y) * k);
    // Flèche en haut à gauche, nombre au milieu, « mètres » en bas à droite de la fiche.
    const fl = tall ? 112 * k : Math.min(84, utile * .3), y0 = haut + 24 + (tall ? 20 * k : 6), un = c - (tall ? 44 : 32) * k; v('--fl', fl); v('--fly', y0); v('--unit', un);
    const libre = un - y0 - fl; v('--chiffre', tall ? 232 * k : Math.min(W * .5, (libre - 20) / .774)); v('--milieu', tall ? un - 112 * k : y0 + fl + 4 + Math.min(W * .5 * .774, libre - 20) / 2); v('--tete', y0 + 2); return G;
  }
  function make() {
    const d = div(''), k = div('cas-k', div('cas-puits'), div('cas-rl'), div('cas-rl'), div('cas-m'), div('cas-m'), div('cas-coque', mk(1, 1), mk(1, 1)), div('cas-lang'), div('cas-nom', document.createElement('b'), document.createElement('span'), document.createElement('i')));
    const b = div('cas-bois', mk(1, 1), mk(1, 1)), f = div('cas-f', mk(1, 1), mk(1, 1)); d.append(b, f, k); d.className = 'cas'; d.calques = [b, f, k.children[5]];
    k.children[1].append(rouleau0()); k.children[2].append(rouleau0()); k.children[3].append(fige(moyeu())); k.children[4].append(fige(moyeu())); d.ang = 0;
    fleche(); veille(); charge(); mesure(); place(d); return d;
  }
  const copie = c => { const n = mk(c.width, c.height); n.getContext('2d').drawImage(c, 0, 0); return n; }, fige = c => depose(mk(1, 1), c.width, c.height, g => g.drawImage(c, 0, 0)), rouleau0 = () => fige(rouleau());
  // Tout est calé sur les mêmes mesures que le dessin.
  function place(d) {
    const { k, c, W, H } = G, K = d.querySelector('.cas-k'), px = (n, x, y, w, h) => { n.style.left = x * k + 'px'; n.style.top = y * k + 'px'; n.style.width = w * k + 'px'; n.style.height = h * k + 'px'; };
    K.style.left = 195 * k - (BOX.x + BOX.w / 2) * k + 'px'; K.style.top = c - BOX.y * k + 'px'; K.style.width = IW * k + 'px'; K.style.height = IH * k + 'px'; K.style.transformOrigin = `${(BOX.x + BOX.w / 2) * k}px ${(BOX.y + BOX.h / 2) * k}px`;
    const [puits, r1, r2, m1, m2, , lang, nom] = K.children; px(puits, FEN[0][0] - 1, FEN[0][1] - 1, FEN[1][0] + FEN[1][2] - FEN[0][0] + 2, FEN[0][3] + 2);
    [r1, r2].forEach((n, i) => px(n, ...FEN[i])); [r1, r2].forEach((n, i) => px(n.firstChild, AXE[i][0] - FEN[i][0] - RMAX, AXE[i][1] - FEN[i][1] - RMAX, RMAX * 2, RMAX * 2)); [m1, m2].forEach((n, i) => px(n, AXE[i][0] - 42, AXE[i][1] - 42, 84, 84));
    px(lang, LANG[0] + 1, LANG[1] + 1, LANG[2] * .54, LANG[3] - 2.500); lang.style.setProperty('--glisse', LANG[2] * .46 * k - 2 + 'px'); px(nom, ETI.x, ETI.y, ETI.w, ETI.h);
    const f = d.children[1]; f.style.left = '0'; f.style.top = G.haut - 10 + 'px'; f.style.width = W + 'px'; f.style.height = G.h + 30 + 'px';
    d.W = W; d.H = H; d.titre = null; d.fait = [[-1, -1], [-1, -1], [-1, -1]];
  }
  const Z = () => Math.min(2.5, Math.max(1.5, devicePixelRatio || 2));
  // Un calque (0 : table, 1 : fiche, 2 : coque) peint à un palier de couleur.
  function peint(d, quoi, n, L) {
    const { W, H, k, c, haut, h } = G, z = quoi ? Math.min(2.5, Z()) : 2, [w, e] = [[W, H], [W, h + 30], [IW * k, IH * k]][quoi];
    depose(n, w * z, e * z, g => {
      g.scale(z, z);
      if (quoi === 0) { bois(g, L, W, H); lumiere(g, L.ombre, .56, W, H); }
      else if (quoi === 1) { fiche(g, L, 5 * k, 10, W - 10 * k, h, 24 * k, G.tall ? 3 : 2, (G.tall ? 41 : 30) * k); g.translate(0, 10 - haut); lumiere(g, L.ombre, .56, W, H); } // avec une marge pour l'ombre de la fiche
      else { g.save(); g.scale(k, k); dessus(g, { coque: L.coque, volet: L.bande, papier: L.papier, trait: L.bande, fond: L.fond }); g.restore(); g.translate(-(195 - BOX.x - BOX.w / 2) * k, BOX.y * k - c); lumiere(g, L.fond, .4, W, H); }
    });
  }
  // La couleur de l'appli est droite entre deux paliers : deux toiles en fondu la suivent exactement, sans rien redessiner.
  // On ne repeint qu'en passant un palier, un calque à la fois, et la toile à refaire est alors invisible.
  let file = 0;
  function colore(d) {
    if (!pic.relief || !d.isConnected) return; const { i, x } = d.ou; let reste = false, peu = true;
    d.calques.forEach((c, q) => {
      const f = d.fait[q], bon = [0, 1].map(s => f[s] === (i % 2 === s ? i : i + 1)), va = s => { const j = i % 2 === s ? i : i + 1; peint(d, q, c.children[s], palier(j)); f[s] = j; bon[s] = true; };
      if (!bon[0] && !bon[1]) { va((x < .5 ? i : i + 1) % 2); reste = true; } else if (!bon[0] || !bon[1]) { if (peu && !file) { va(bon[0] ? 1 : 0); peu = false; } reste = reste || !bon[0] || !bon[1]; }
      const o = !bon[0] ? 1 : !bon[1] ? 0 : i % 2 ? 1 - x : x, t = String(Math.round(o * 12) / 12), v = t === '0' ? 'hidden' : '', u = t === '1' ? 'hidden' : '', [A, B] = c.children; if (B.style.opacity !== t) B.style.opacity = t; if (B.style.visibility !== v) B.style.visibility = v; if (A.style.visibility !== u) A.style.visibility = u;
    });
    if (reste && !file) file = setTimeout(() => { file = 0; colore(d); }, 70);
  }
  let dernier = null;
  function quest(d, o) {
    dernier = [d, o]; if (d.W !== document.documentElement.clientWidth || d.H !== document.body.clientHeight) { mesure(); place(d); }
    const L = tons(o.d, o.base, o.ink), q = o.q, n = $('num').textContent, set = (k, v) => { if (q.dataset[k] !== v) q.dataset[k] = v; }; set('ton', L.encre); set('l', String([...n].length));
    d.ou = L; colore(d);
    // Un cran par demi-mètre ; la bande passe de gauche à droite.
    const [, , K] = d.children, pas = Math.round(Math.min(o.d, 9999) * 2), p = o.here ? 1 : Math.round(clamp(1 - Math.log2(Math.max(o.d, 14) / 14) / Math.log2(1500 / 14)) * 60) / 60;
    if (d.pas !== undefined && pas !== d.pas) { d.ang += Math.max(-24, Math.min(24, d.pas - pas)) * 9; [3, 4].forEach(i => { K.children[i].style.transform = `rotate(${d.ang}deg)`; }); } d.pas = pas;
    if (d.part !== p) { d.part = p; rayons(p).forEach((r, i) => { K.children[1 + i].firstChild.style.transform = `scale(${r.toFixed(3)})`; }); }
    nomme(d);
  }
  // Le nom peut changer sans que la distance bouge : on suit celui de la page.
  function nomme(d) {
    const n = $('qname'), b = n.querySelector('b'), s = n.querySelector('span'), nom = b ? b.textContent : '', desc = s ? s.textContent : '', e = $('qemo').textContent, t = [nom, desc, e].join('|'); if (d.titre === t || !G) return;
    const [x, y, z] = d.querySelector('.cas-nom').children; d.titre = t; y.textContent = desc; Emojis.met(z, e); etiquette([x, y, true], nom, desc, G.k);
  }
  // La flèche au feutre se glisse dans la flèche de la page, qui la fait tourner ; elle ne se montre que dans ce style.
  function fleche() { const s = document.querySelector('#arrow svg'); if (s.querySelector('.cas-fl')) return; const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'cas-fl'); ['', 'b', 's'].forEach(c => { const t = document.createElementNS(NS, 'text'); t.setAttribute('class', c); t.setAttribute('x', '10.02'); t.setAttribute('y', '93.46'); t.textContent = 'A'; g.append(t); }); s.append(g); }
  // Les grands nombres des fiches reçoivent aussi leurs stries : leur texte est recopié dans data-n.
  let oeil = null;
  function veille() {
    if (oeil) return; const go = () => document.querySelectorAll('#sheet .big:not(.word)').forEach(n => { const m = n.firstElementChild || n; if (m.dataset.n !== m.textContent) m.dataset.n = m.textContent; });
    oeil = new MutationObserver(go); new MutationObserver(() => { if (document.body.dataset.skin === 'cassette' && document.querySelector('.cas')) nomme(document.querySelector('.cas')); }).observe($('qname'), { childList: true }); oeil.observe($('sheet'), { childList: true, characterData: true, subtree: true }); go();
  }

  /* ---------- Le choix : trois fiches les unes sur les autres, chacune avec sa cassette ---------- */
  const PENTE = [-1.1, .9, -.8], PENTE2 = [1.1, -.9, 1], suite = new WeakMap(), boite = b => b.offsetHeight - (b.nextElementSibling ? 99 : 122) * innerWidth / 390;
  function band(b, o) {
    suite.set(b, o); let c = b.querySelector('.cas-b'); if (!c) { c = mk(1, 1); c.className = 'cas-b'; c.dataset.garde = 1; b.prepend(c); b.querySelector('.label').style.rotate = PENTE2[o.i % 3] + 'deg'; }
    const L = tons(o.d, nums(o.color), o.ink), W = b.offsetWidth, h = b.offsetHeight, H = document.body.clientHeight, k = W / 390, z = Z(); if (b.dataset.ton !== L.encre) b.dataset.ton = L.encre;
    const lab = b.querySelector('.label'), cle = [L.cle, W, h, lab.textContent, regleFixe].join(); if (!pic.relief || !h || c.dataset.cle === cle) return; c.dataset.cle = cle;
    const haut = 16, dessousDe = b.nextElementSibling ? 1 : 0, i = o.i % 3, y = parseFloat(b.style.top) * H / 100, yc = boite(b), T = dessousDe ? Math.max(h + 22, yc + (BOX.h + 26) * k) + haut : h + haut; // la cassette entière, même la part que la fiche suivante cache
    const w = mk(W * z, T * z); c.style.height = T + 'px';
    let g = w.getContext('2d'); g.scale(z, z); g.translate(0, haut);
    if (!o.i) { g.save(); g.beginPath(); g.rect(0, -haut, W, T); g.clip(); bois(g, L, W, H); g.restore(); } else { const y0 = 14 * k; g.save(); g.beginPath(); g.rect(0, y0, W, T); g.clip(); g.translate(0, -y); bois(g, L, W, H); g.restore(); }
    if (dessousDe) { const f = g.createLinearGradient(0, h - 30, 0, h + 10); f.addColorStop(0, 'transparent'); f.addColorStop(1, '#000'); g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = f; g.fillRect(0, h - 30, W, T); g.restore(); }
    const fy = o.i ? 0 : Math.min(48, h * .15), fh = yc + 22 * k - fy; g.save(); g.translate(W / 2, fy + fh / 2); g.rotate(PENTE[i] * Math.PI / 180); fiche(g, L, 5 * k - W / 2, -fh / 2, W - 10 * k, fh, 12 * k); g.restore();
    g.save(); g.translate(0, -y); lumiere(g, L.ombre, .56, W, H); g.restore();
    const t = mk(W * z, T * z); g = t.getContext('2d'); g.scale(z, z); g.translate(195 * k, haut + yc + BOX.h * k / 2); g.rotate(PENTE2[i] * Math.PI / 180); g.scale(k, k); g.translate(-BOX.x - BOX.w / 2, -BOX.y - BOX.h / 2);
    dessous(g, .3, .4 + o.i); dessus(g, { coque: L.coque, volet: L.bande, papier: L.papier, trait: L.bande, fond: L.fond }); languette(g, 0);
    g.setTransform(z, 0, 0, z, 0, (haut - y) * z); lumiere(g, L.fond, .4, W, H); depose(c, w.width, w.height, g => { g.drawImage(w, 0, 0); g.drawImage(t, 0, 0); }); t.width = t.height = w.width = w.height = 1;
    // Le vrai texte se pose sur l'étiquette dessinée.
    lab.style.left = (195 - ETI.w / 2 + 8) * k - parseFloat(getComputedStyle(b.querySelector('.in')).left) + 'px'; lab.style.width = (ETI.w - PAUME - 12 + 0) * k + 'px'; lab.style.height = (ETI.h - 8) * k + 'px'; lab.style.top = yc + (ETI.y - BOX.y + 7) * k + 'px';
    b.style.setProperty('--row', h - yc + 12 * k + 'px'); etiquette([lab.children[0], lab.children[1] || { style: {} }], lab.children[0].textContent, lab.children[1] ? lab.children[1].textContent : '', k);
    let e = b.querySelector('.cas-g'); if (!e) { e = document.createElement('i'); e.className = 'cas-g'; b.append(e); } Emojis.met(e, b.querySelector('.emo').textContent); e.style.top = yc + (ETI.y - BOX.y + 7) * k + 'px'; e.style.rotate = PENTE2[i] * 5 + 'deg'; e.style.right = (195 - ETI.w / 2 + 7) * k + 'px';
  }
  // Au départ, la cassette du dessus : ce qui dépasse sous sa bande, l'écart avec la fiche qui monte, et la pente de celle-ci.
  const leave = (b, i) => { const c = b.querySelector('.cas-b'); return c && G ? [c.offsetHeight - 16 - b.offsetHeight, G.haut, Math.tan(PENTE[i % 3] * Math.PI / 180) * innerWidth / 2] : [0, 0, 0]; };
  let regleFixe = 0;
  // Images ou police arrivées après coup : on repasse.
  function refait() { if (document.body.dataset.skin !== 'cassette') return; if (dernier && dernier[0].isConnected) { dernier[0].titre = null; quest(...dernier); nomme(dernier[0]); } document.querySelectorAll('#bands .band').forEach(b => { const o = suite.get(b); if (o) band(b, o); }); }
  if (document.fonts) document.fonts.addEventListener('loadingdone', e => { if ((e.fontfaces || []).some(f => /KCassette/.test(f.family))) { regleFixe++; refait(); } });
  addEventListener('resize', () => { if (document.body.dataset.skin === 'cassette') setTimeout(refait, 60); });

  /* ---------- Trois cassettes rangées ---------- */
  const LOT = [
    { coque: hex('26272c'), volet: hex('e0200f'), x: -.42, r: -1.7, m: '#f6f5f0' }, { coque: hex('d9dee0'), volet: hex('2492e0'), x: .35, r: 1.3, m: '#fbfbf8', claire: true }, { coque: hex('3a2c26'), volet: hex('f2b414'), x: -.3, r: -.9, m: '#f6f5f0' }
  ];
  const BOISFIN = { bois: hex('efc888'), ombre: hex('7a4a24'), fond: hex('3a200c'), papier: hex('fbf7ea') };
  let scene = null, repos = 0;
  // Les grandes toiles de la fin sont rendues dès qu'elle est passée ; en quittant le style, tout le reste aussi.
  const vide = () => { if (scene) [scene.table, ...scene.lot.flatMap(p => [p.b, p.c])].forEach(c => { c.width = c.height = 1; }); scene = null; };
  new MutationObserver(() => { if (document.body.dataset.skin !== 'cassette') { vide(); dernier = null; for (const k in pots) delete pots[k]; } }).observe(document.body, { attributes: true, attributeFilter: ['data-skin'] });
  function pose(w, h, o) {
    const cle = [w, h, o.trio.map(p => p.name).join(), !!pic.relief, regleFixe].join(); if (scene && scene.cle === cle) return scene;
    const z = Math.min(2.5, devicePixelRatio || 2), table = mk(w * z, h * z), g = table.getContext('2d'); g.scale(z, z); g.fillStyle = css(BOISFIN.bois); g.fillRect(0, 0, w, h);
    if (!pic.relief) return { cle, table, lot: [] };
    bois(g, BOISFIN, w, h); lumiere(g, BOISFIN.ombre, .5, w, h);
    const haut = o.trio.length > 3 ? Math.min(112, h * .136) : Math.min(92, h * .118), pas = (h - haut - 6) / o.trio.length, k = Math.min(w / 390, pas / 247);
    const lot = o.trio.map((p, i) => {
      const s = LOT[i % 3], c = mk(IW * k * z, IH * k * z), b = mk(IW * k * z, IH * k * z), N = o.trio.length, x = w / 2 + (N > 3 ? (i % 2 ? 1 : -1) * (w / 2 - BOX.w * k / 2 - 8) : s.x * U * k), y = haut + pas * (i + .5), f = (n, fn) => { const g = n.getContext('2d'); g.scale(k * z, k * z); fn(g); return n; };
      f(b, g => dessous(g, i === 1 ? .82 : .9, null));
      f(c, g => {
        dessus(g, { ...s, papier: BOISFIN.papier, trait: s.volet, fond: BOISFIN.fond }, s.claire);
        const r = ecrit(p.name, p.desc || '', ETI.w - PAUME - 12), F = n => `${n}px KCassette, -apple-system, system-ui, sans-serif`; g.fillStyle = BLEU; g.textBaseline = 'alphabetic'; g.font = F(r.s);
        r.lignes.forEach((l, j) => g.fillText(l, ETI.x + 10, ETI.y + 6 + (j + .84) * r.s * 1.06));
        if (p.desc) { g.font = F(r.k); g.textAlign = 'right'; g.fillText(p.desc, ETI.x + ETI.w - PAUME - 2, ETI.y + ETI.h - 7); g.textAlign = 'left'; }
        gommette(g, p.emoji, ETI.x + ETI.w - 30, ETI.y + ETI.h / 2 + 2, 24, s.r * .08);
        // La lumière de la fenêtre, à la place où la cassette va se poser.
        g.save(); g.scale(1 / k, 1 / k); g.translate((BOX.x + BOX.w / 2) * k, (BOX.y + BOX.h / 2) * k); g.rotate(-s.r * Math.PI / 180); g.translate(-x, -y); lumiere(g, BOISFIN.fond, .42, w, h); g.restore();
      });
      return { b, c, x, y, r: s.r, m: s.m };
    });
    return scene = { cle, table, lot, k };
  }
  function gommette(g, e, x, y, R, a = 0) { g.save(); g.translate(x, y); g.rotate(a); g.save(); g.shadowColor = 'rgba(40,20,0,.4)'; g.shadowBlur = 4; g.shadowOffsetY = 2; g.fillStyle = '#fffdf6'; cercle(g, 0, 0, R); g.fill(); g.restore(); g.strokeStyle = '#c8301f'; g.lineWidth = 1.800; cercle(g, 0, 0, R - 3); g.stroke(); g.fillStyle = '#000'; Emojis.trace(g, e, 0, 0, R * 1.1); g.restore(); }
  const ruban = (g, x, y, w, h) => { g.beginPath(); g.moveTo(x, y); const n = 7; g.lineTo(x + w, y); for (let i = 1; i <= n; i++) g.lineTo(x + w - (i % 2 ? 4 : 0), y + h * i / n); for (let i = n; i > 0; i--) g.lineTo(x + (i % 2 ? 4 : 0), y + h * (i - 1) / n + h / n * .5); g.closePath(); };
  const angle = (s, t, i, haut) => .3 + i + (s > 0 ? 2.4 * (1 - (1 - clamp(s / .9)) ** 3) : -haut * 3) + Math.max(0, t - 2.05) * 1.5 * clamp((t - 2.05) / .5);
  const cale = (g, p, k) => { g.save(); g.translate(p.x, p.y); g.rotate(p.r * Math.PI / 180); g.scale(k, k); g.translate(-BOX.x - BOX.w / 2, -BOX.y - BOX.h / 2); };
  function bobine(g, p, k, s, t, i) {
    const z = p.c.width / IW; cale(g, p, k); g.beginPath(); FEN.forEach(f => g.rect(...f)); g.clip();
    [p.b, null, p.c].forEach(c => c ? FEN.forEach(([x, y, w, h]) => g.drawImage(c, x * z, y * z, w * z, h * z, x, y, w, h)) : tourne(g, angle(s, t, i, 0), p.m)); g.restore();
  }
  function fin(g, w, h, t, o, { out }) {
    charge(); clearTimeout(repos); repos = setTimeout(vide, 2500); const S = pose(w, h, o), HIT = Fete.coups(o.trio.length); g.globalAlpha = 1; g.drawImage(S.table, 0, 0, w, h);
    S.lot.forEach((p, i) => {
      const s = t - HIT[i], u = clamp((s + .34) / .34); if (u <= 0) return;
      if (p.plat) { return bobine(g, p, S.k, s, t, i); }
      // Elle descend de la main vers la table, un peu tournée, touche, puis se tasse.
      const v = out(u) * .55 + (1 - (1 - u) ** 2) * .45, haut = 1 - v, choc = s > 0 ? Math.exp(-s * 13) * Math.sin(s * 46) : 0, z = (1 + haut * .34 - choc * .008) * S.k, sens = i % 2 ? -1 : 1;
      g.save(); g.translate(p.x + sens * haut * w * 1.45, p.y - haut * 90); g.rotate((p.r + sens * haut * 9 + choc * .5) * Math.PI / 180); g.scale(z, z); g.translate(-BOX.x - BOX.w / 2, -BOX.y - BOX.h / 2);
      g.drawImage(p.b, 0, 0, IW, IH); tourne(g, angle(s, t, i, haut), p.m); g.drawImage(p.c, 0, 0, IW, IH);
      const c = clamp((s - .06) / .13), glisse = c < 1 ? c * c * (3 - 2 * c) : 1 - .05 * Math.sin(clamp((s - .19) / .09) * Math.PI); languette(g, glisse); g.restore();
      // Posée et immobile : elle rejoint la table, seules ses fenêtres seront redessinées.
      if (s > .6 && S.lot.slice(0, i).every(q => q.plat)) { const T = S.table.getContext('2d'); cale(T, p, S.k); T.drawImage(p.b, 0, 0, IW, IH); T.drawImage(p.c, 0, 0, IW, IH); languette(T, 1); T.restore(); p.plat = true; }
    });
    // Le score, sur un bout de ruban collé en haut.
    const n = o.score - o.trio.length + HIT.filter(x => t >= x).length, q = clamp((t - .26) / .22); if (q <= 0) return;
    const k = Math.min(w / 390, h / 760), txt = `${n} / ${o.total}`; g.save(); g.globalAlpha = q; g.translate(22 * k, Math.max(52 * k, h * .064)); g.rotate(-.026 - (1 - out(q)) * .1); g.scale(k * (1 + .25 * (1 - out(q))), k * (1 + .25 * (1 - out(q)))); g.font = '33px KCassette, -apple-system, system-ui, sans-serif';
    const W = g.measureText(`${o.score} / ${o.total}`).width + 44; g.save(); g.shadowColor = 'rgba(60,34,0,.45)'; g.shadowBlur = 5; g.shadowOffsetY = 2; g.fillStyle = '#f8f3e2'; ruban(g, 0, 0, W, 45); g.fill(); g.restore(); const l = g.createLinearGradient(0, 0, W, 0); [[0, 'rgba(120,90,40,.14)'], [.1, 'rgba(120,90,40,0)'], [.9, 'rgba(120,90,40,0)'], [1, 'rgba(120,90,40,.16)']].forEach(a => l.addColorStop(...a)); g.fillStyle = l; ruban(g, 0, 0, W, 45); g.fill();
    g.fillStyle = BLEU; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(txt, 22, 24); g.restore();
  }

  /* ---------- La grande fête : la compilation. Une cassette au titre de la liste, une gommette par lieu sur sa fiche ---------- */
  let compil = null;
  const FICHE = { ...BOISFIN, fiche: hex('fdfaf0'), bande: hex('e0200f') };
  function grande(g, w, h, t, o, { out, semis, tombe, pose, rangs, titre, wrap }) {
    charge(); const cle = [w, h, !!pic.relief, regleFixe].join(), N = o.trio.length, z = Math.min(2.5, devicePixelRatio || 2), k = Math.min(w / 390 * .86, h * .29 / BOX.h);
    if (!compil || compil.o !== o || compil.cle !== cle) {
      const table = mk(w * z, h * z), q = table.getContext('2d'), Y = 58 + BOX.h * k / 2, y0 = Y + BOX.h * k / 2 + 20; q.scale(z, z); q.fillStyle = css(BOISFIN.bois); q.fillRect(0, 0, w, h);
      const P = compil = { o, cle, table, x: w / 2, y: Y, y0, S: semis(N, 30, y0 + 66, w - 60, h - y0 - 66 - 34, 82) }; if (!pic.relief) { g.drawImage(table, 0, 0, w, h); return; }
      bois(q, BOISFIN, w, h); q.save(); q.translate(w / 2, y0 + (h - y0) / 2); q.rotate(.008); fiche(q, FICHE, -w / 2 + 14, -(h - y0) / 2 + 4, w - 28, h - y0 - 22, 10); q.restore();
      q.fillStyle = BLEU; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; titre(q, o.sous, w / 2, y0 + 48, w - 80, 27, n => `${n}px KCassette, -apple-system, system-ui, sans-serif`); P.large = q.measureText(o.sous).width; lumiere(q, BOISFIN.ombre, .42, w, h);
      const s = LOT[0]; P.m = s.m; P.b = mk(IW * k * z, IH * k * z); P.c = mk(IW * k * z, IH * k * z); let c = P.b.getContext('2d'); c.scale(k * z, k * z); dessous(c, .5, null); c = P.c.getContext('2d'); c.scale(k * z, k * z); dessus(c, { ...s, papier: BOISFIN.papier, trait: s.volet, fond: BOISFIN.fond }, false);
      c.fillStyle = BLEU; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; let n = 38; do c.font = `${n}px KCassette, -apple-system, system-ui, sans-serif`; while (c.measureText(o.titre).width > ETI.w - 28 && --n > 12); c.fillText(o.titre, ETI.x + 12, ETI.y + 33); P.mot = c.measureText(o.titre).width;
    }
    const P = compil, S = P.S, R = S.s * .4, hit = tombe(N, S.c), end = hit[N - 1], f = t - end - .25; clearTimeout(P.bye); P.bye = setTimeout(() => { if (compil === P) { [P.table, P.b, P.c].forEach(c => { if (c) c.width = 1; }); compil = null; } }, 1500); g.globalAlpha = 1; g.drawImage(P.table, 0, 0, w, h); if (!P.c) return;
    // La musique s'échappe de derrière la cassette, sans cacher le titre.
    if (f > .3) for (let j = 0; j < 12; j++) { const s = (f - .3 - j * .24) / 1.7; if (s <= 0 || s >= 1) continue; const sens = j % 2 ? 1 : -1, x = P.x + sens * (w / 2 - 20) * [1, .45, .98, .72][(j >> 1) % 4] + Math.sin(s * 6 + j) * 7, y = P.y + 56 - s * 215, e = (.8 + (j % 3) * .25) * Math.min(1, s * 6); g.save(); g.globalAlpha = Math.min(1, (1 - s) * 2.5); g.translate(x, y); g.rotate(Math.sin(s * 5 + j) * .25); g.scale(e, e); const deux = j % 3 === 0; [['#fdfaf0', 9], [['#d8281a', '#2492e0', '#e39a08', BLEU][j % 4], 3.4]].forEach(([c, L]) => { g.strokeStyle = g.fillStyle = c; g.lineWidth = L; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(5, 12); g.lineTo(5, -14); if (deux) { g.lineTo(23, -18); g.lineTo(23, 8); } else g.quadraticCurveTo(8, -7, 15, -4); g.stroke(); const T = L > 5 ? 3 : 0; (deux ? [[0, 12], [18, 8]] : [[0, 12]]).forEach(([a, b]) => { g.beginPath(); g.ellipse(a, b, 6 + T, 4.6 + T, -.35, 0, 7); g.fill(); }); }); g.restore(); }
    // La cassette descend, ses bobines tournent, de plus en plus vite.
    const u = out(clamp((t - .15) / .5)), vite = t * 2.2 + (f > 0 ? f * f * 3 : 0), bat = f > 0 ? 1 + .018 * Math.abs(Math.sin(f * 5.2)) : 1, K = k * (1 + (1 - u) * .3) * bat; g.save(); g.globalAlpha = clamp((t - .1) / .15); g.translate(P.x, P.y - (1 - u) * 260); g.rotate(-.022 - (1 - u) * .2); g.scale(K, K); g.translate(-BOX.x - BOX.w / 2, -BOX.y - BOX.h / 2); g.drawImage(P.b, 0, 0, IW, IH); tourne(g, vite, P.m); g.drawImage(P.c, 0, 0, IW, IH); languette(g, f > 0 ? smooth2(f / .16) : 0);
    // Le feutre souligne le titre deux fois.
    if (f > .15) { g.strokeStyle = '#d8281a'; g.lineCap = 'round'; g.lineWidth = 4.2; [[0, 38.5], [.22, 43]].forEach(([d, y], j) => { const q = clamp((f - .15 - d) / .24); if (!q) return; g.beginPath(); for (let i = 0; i <= 20 * q; i++) { const x = ETI.x + 12 + (j ? 1 - i / 20 : i / 20) * P.mot; g.lineTo(x, ETI.y + y + Math.sin(i * .5 + j) * 1.1 - i * .08); } g.stroke(); }); } g.restore();
    // Les gommettes, collées une à une ; le pouce les écrase un peu.
    const colle = (c, i, x, y, r) => gommette(c, o.trio[i].emoji, x, y, r, ((i * 37) % 11 - 5) * .035), place = (c, i) => colle(c, i, ...S.at(i), R), B = rangs(g, o, w, h, S, hit, t, place), C = !B && pose(o, w, h, hit, t, .3, place);
    if (B) B.montre(g, .2, (l, s, y) => { const q = clamp((s + .12) / .12), e = (1.4 - .4 * q * q) * (s > 0 ? 1 - .05 * Math.sin(clamp(s / .2) * Math.PI) : 1); g.globalAlpha = q; g.translate(w / 2, y - (1 - q) * 26); g.scale(e, e); g.translate(-w / 2, -y); B.rangee(g, l); }, .12); // une bande de gommettes d'un coup
    if (C) g.drawImage(C.c, 0, 0, w, h);
    for (let i = B ? N : C ? C.n : 0; i < N; i++) { const s = t - hit[i]; if (s < -.12) break; const [x, y] = S.at(i), q = clamp((s + .12) / .12), e = (1.9 - .9 * q * q) * (s > 0 ? 1 - .1 * Math.sin(clamp(s / .2) * Math.PI) : 1); g.globalAlpha = q; colle(g, i, x, y - (1 - q) * 26, R * e); g.globalAlpha = 1; }
    g.globalAlpha = 1;
  }
  const smooth2 = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  /* ---------- Passages ---------- */
  // La fiche telle qu'elle est à l'écran, nombre et flèche compris, pour pouvoir la retourner d'un seul geste.
  function photo() {
    const d = document.querySelector('.cas'), f = d && d.querySelector('.cas-f'); if (!f || f.firstChild.width < 2) return null;
    const z = f.firstChild.width / f.offsetWidth, c = copie(f.firstChild), g = c.getContext('2d'), q = $('quest'), s = getComputedStyle(q), y0 = f.offsetTop; g.globalAlpha = +f.lastChild.style.opacity; g.drawImage(f.lastChild, 0, 0); g.globalAlpha = 1; g.setTransform(z, 0, 0, z, 0, 0); g.textBaseline = 'alphabetic';
    const trois = (t, x, y, S, a) => { g.save(); g.translate(x, y); g.rotate(a); g.textAlign = 'center'; [['KFeutre', '--enc', 1], ['KFeutreBord', '--bord', .5], ['KFeutreStrie', '--strie', .5]].forEach(([F, v, o]) => { g.font = `${S}px ${F}`; g.fillStyle = s.getPropertyValue(v); g.globalAlpha = o; g.fillText(t, 0, S * .387); }); g.restore(); };
    const n = $('num'), r = n.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(n).transform); trois(n.textContent, innerWidth / 2, r.top + r.height / 2 - y0, parseFloat(getComputedStyle(n).fontSize) * m.a, 0);
    const a = $('arrow'), b = a.getBoundingClientRect(); if (+getComputedStyle(a).opacity > .4) trois('A', b.left + b.width / 2, b.top + b.height / 2 - y0, b.width * 1.12, new DOMMatrix(getComputedStyle(a.firstElementChild).transform).b ? Math.atan2(new DOMMatrix(getComputedStyle(a.firstElementChild).transform).b, new DOMMatrix(getComputedStyle(a.firstElementChild).transform).a) : 0);
    const u = $('unit'), v = u.getBoundingClientRect(); g.font = `${getComputedStyle(u).fontSize} KCassette`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = s.getPropertyValue('--enc'); g.fillText(u.textContent, v.right, v.top + v.height / 2 - y0);
    const p = document.createElement('div'); p.className = 'passage'; p.style.width = f.offsetWidth + 'px'; p.style.height = f.offsetHeight + 'px'; p.style.top = y0 + 'px'; p.style.rotate = '-1.6deg'; c.className = 'cas-photo'; p.append(c); return p;
  }
  function passage(o, P) {
    const { to, from, W, H, back, big } = o, D = { fill: 'both' }, toile = n => n && n.tagName === 'CANVAS';
    if (toile(to) || toile(from)) { // la table continue sur le côté : on s'y déplace
      const m = P.slide(to, from || ($('quest').hidden ? null : $('quest')), 'X', false, 620, 'cubic-bezier(.5, .05, .15, 1)'); return m;
    }
    if (!big) { // une fiche glisse sur l'autre
      const e = P.edge(26, H, 'linear-gradient(90deg, transparent, rgba(20,20,40,.34))'), d = { duration: 380, easing: P.SOFT, ...D }, x = (v, r) => `translateX(${v}px) rotate(${r}deg)`, n = back ? from : to; if (!n) return P.slide(to, from, 'X', back, 380, P.SOFT);
      const a = [x(W * 1.06, 3), x(0, 0)], b = [x(W * 1.06 - 26, 3), x(-26, 0)]; if (back) { from.style.zIndex = 7; a.reverse(); b.reverse(); }
      return { parts: [e], list: [[n, { transform: a }, d], [e, { transform: b }, d], !back && from && [from, { transform: ['none', 'translateX(-22px)'] }, d]], end: () => { if (from) from.style.zIndex = ''; } };
    }
    // La fiche se lève par le bas, se retourne sur son bord haut : le menu est écrit au dos.
    const feuille = n => n && /page|sheet/.test(n.className), dos = feuille(to) ? to : feuille(from) ? from : null, face = dos === to ? from : to; if (!dos) return P.slide(to, from, 'X', back, 440, P.SOFT);
    const aller = dos === to, ms = 640, y = Math.round(H * .09), T = a => `perspective(1300px) rotateX(${a}deg)`, parts = [], list = [], rend = [], tient = (n, k, v) => { const old = n.style[k]; n.style[k] = v; rend.push(() => { n.style[k] = old; }); };
    let recto = null; const q = $('quest');
    if (face === q) { recto = photo(); if (recto) { parts.push(recto); q.classList.add('cas-leve'); rend.push(() => q.classList.remove('cas-leve')); } } else if (face && !feuille(face)) recto = face.querySelector('.band');
    if (recto) { tient(recto, 'transformOrigin', '50% 10px'); if (!parts.length) tient(recto, 'zIndex', 5); }
    tient(dos, 'transformOrigin', `50% ${y}px`); if (!aller) tient(dos, 'zIndex', 7);
    const temps = { duration: ms, direction: aller ? 'normal' : 'reverse', ...D };
    if (recto) list.push([recto, { transform: [T(0), T(90), T(90)], offset: [0, .42, 1], easing: ['cubic-bezier(.5, 0, .9, .6)', 'linear'] }, temps], [recto, { filter: ['brightness(1)', 'brightness(.72)', 'brightness(.72)'], opacity: [1, 1, 0], offset: [0, .419, .42] }, temps]);
    list.push([dos, { transform: [T(-90), T(-90), T(0)], opacity: [0, 1, 1], offset: [0, .42, 1], easing: ['step-end', 'cubic-bezier(.15, .6, .3, 1)'] }, temps]);
    return { parts, list, end: () => rend.forEach(f => f()) };
  }
  // Du choix à la flèche : la fiche s'agrandit sous le nombre, la cassette descend et se pose.
  function flair(back, { edge, H }) {
    const rien = [edge(1, 1, 'none'), { opacity: [0, 0] }], d = document.querySelector('.cas'), nom = $('qname').querySelector('b'), b = [...document.querySelectorAll('#bands .band')].find(x => nom && x.querySelector('.label b').textContent === nom.textContent); if (!d || !b || !G) return rien;
    const [ms, ease] = FLY, y = parseFloat(b.style.top) * H / 100, i = [...b.parentNode.children].indexOf(b), yc = boite(b), fy = i ? 0 : Math.min(48, b.offsetHeight * .15), f = d.querySelector('.cas-f'), K = d.querySelector('.cas-k'), sens = { duration: ms, direction: back ? 'reverse' : 'normal', fill: 'both' };
    f.style.transformOrigin = '50% 10px'; b.classList.add('cas-vol');
    f.animate({ transform: [`translateY(${y + fy - G.haut}px) rotate(${PENTE[i % 3] + 1.6}deg) scaleY(${((yc + 22 - fy) / G.h).toFixed(3)})`, 'none'] }, { ...sens, easing: ease }).finished.then(a => { a.cancel(); b.classList.remove('cas-vol'); }, () => b.classList.remove('cas-vol'));
    const de = y + yc - G.c, r = PENTE2[i % 3] - 1.8;
    K.animate([{ transform: `translateY(${de}px) rotate(${r}deg)`, easing: 'cubic-bezier(.3, .1, .3, 1)' }, { transform: `translateY(${de * .3 - 26}px) rotate(${r - 2.5}deg) scale(1.07)`, offset: .3, easing: 'cubic-bezier(.4, 0, .8, .7)' }, { transform: 'translateY(0) rotate(.3deg) scale(.994)', offset: .72, easing: 'ease-out' }, { transform: 'none' }], sens).finished.then(a => a.cancel(), () => {});
    return rien;
  }
  const FLY = [640, 'cubic-bezier(.35, .7, .15, 1)'];

  /* ---------- Sons : plastique, ressort, papier, feutre ; à la fin, une guitare et un synthé de film de famille ---------- */
  function kit({ osc, noise, low, koto, drum, hz }) {
    const clac = (c, o, t, p, f = 1) => { noise(c, o, t, 'bandpass', 2600 * f, 1.1, p, .016); osc(c, o, t, 'triangle', 980 * f, 620 * f, p * .55, .001, .028); osc(c, o, t, 'sine', 330 * f, 210 * f, p * .6, .001, .045); };
    const boitier = (c, o, t, p) => { drum(c, o, t, p * .7, 210); clac(c, o, t, p, .8); clac(c, o, t + .032, p * .4, 1.15); };
    const volet = (c, o, t, p) => { clac(c, o, t, p * .6, 1.5); noise(c, o, t + .01, 'bandpass', [1500, 3400], 2.5, p * .3, .06, .01); osc(c, o, t + .075, 'triangle', 2350, 2280, p * .16, .001, .09); clac(c, o, t + .08, p, 1.1); };
    const lang = (c, o, t, p) => { noise(c, o, t, 'bandpass', [2200, 3800], 3, p * .3, .045, .01); clac(c, o, t + .055, p, 1.9); };
    const papier = (c, o, t, p, d = .09) => { noise(c, o, t, 'bandpass', [2400, 5200], .8, p, d, .015); noise(c, o, t + .02, 'highpass', 6000, .7, p * .35, d * .7, .01); };
    const trait = (c, o, t, p, d = .12) => { noise(c, o, t, 'bandpass', [1300, 2100], 2.2, p, d, .02); osc(c, o, t + .02, 'sine', 1240, 1520, p * .1, .03, d * .7); };
    const nappe = (c, o, t, ns, p, d) => ns.forEach((n, i) => { const w = low(c, o, t, 1500, 700, d); osc(c, w, t, 'triangle', hz(n), hz(n) * 1.001, p, .22, d); osc(c, w, t, 'sine', hz(n) * (i % 2 ? 1.004 : .996), hz(n) * (i % 2 ? 1.004 : .996), p * .8, .3, d); });
    const chant = (c, o, t, n, p, d) => { osc(c, o, t, 'sine', hz(n), hz(n), p, .02, d); osc(c, o, t, 'triangle', hz(n) * 2, hz(n) * 2, p * .16, .015, d * .5); osc(c, o, t + .3, 'sine', hz(n), hz(n), p * .22, .02, d * .7); };
    return {
      tap: (c, o, t) => { papier(c, o, t, .1, .05); clac(c, o, t + .012, .1, 1.3); },
      pick: (c, o, t) => { trait(c, o, t, .16, .1); trait(c, o, t + .13, .13, .08); boitier(c, o, t + .46, .3); },
      back: (c, o, t) => { volet(c, o, t, .2); papier(c, o, t + .13, .12, .12); },
      arrive: (c, o, t) => { boitier(c, o, t, .24); volet(c, o, t + .12, .2); [[-2, .34], [5, .46], [10, .58]].forEach(([n, s]) => { koto(c, o, t + s, n, .2); chant(c, o, t + s, n, .06, .9); }); },
      done: (c, o, t) => { lang(c, o, t, .34); koto(c, o, t + .1, 2, .2); koto(c, o, t + .19, 10, .22); },
      stamp: (c, o, t, i) => { boitier(c, o, t, .5); lang(c, o, t + .1, .3); koto(c, o, t + .16, [-2, 2, 5][i], .15); },
      grande: (c, o, t) => { // la fin de la face A : guitare plus vive, chant à deux voix, puis la touche qui remonte
        const B = .25, A = [[-14, -7, -2, 2], [-9, -2, 3, 7], [-17, -10, -5, 2], [-12, -5, 0, 5], [-14, -7, -2, 5]]; volet(c, o, t, .16); noise(c, o, t, 'lowpass', 1400, .6, .02, 3.4, .2);
        A.forEach((a, m) => { nappe(c, o, t + .1 + m * B * 3, a.slice(1), .035, B * (m === 4 ? 5 : 3.2)); koto(c, o, t + .1 + m * B * 3, a[0], .3); if (m < 4) { [1, 2].forEach(j => koto(c, o, t + .1 + (m * 3 + j) * B, a[j + 1], .18)); [1, 3, 2].forEach((j, q) => koto(c, o, t + .1 + (m * 3 + q + .5) * B, a[j], .11)); } else a.forEach((n, j) => koto(c, o, t + .1 + (12 + j * .12) * B, n, .16)); });
        [[0, 10, 1.4], [1.5, 7, .8], [2.5, 5, .5], [3, 7, 1.6], [5, 10, .8], [6, 14, 1.4], [7.5, 12, .8], [8.5, 10, .5], [9, 12, 1.2], [10.5, 9, 1.2], [12, 10, 4]].forEach(([s, n, d]) => { chant(c, o, t + .1 + s * B, n, .1, d * B); if (s > 5) chant(c, o, t + .1 + s * B, n - (n === 9 ? 4 : 3), .045, d * B); }); lang(c, o, t + .1 + 16.2 * B, .22);
      },
      party: (c, o, t) => { // air original en sol, 100 à la noire : guitare en croches, nappe douce, petite mélodie
        const B = .3, A = [[-14, -7, -2, 2], [-17, -10, -5, 2], [-21, -9, -5, 2], [-14, -7, -2, 5]]; noise(c, o, t, 'lowpass', 1400, .6, .022, 3.2, .2);
        A.forEach((a, m) => { nappe(c, o, t + m * B * 3, a.slice(1), .035, B * (m === 3 ? 6 : 3.2)); koto(c, o, t + m * B * 3, a[0], .3); [1, 2].forEach(j => koto(c, o, t + (m * 3 + j) * B, a[j], .17)); [3, 2].forEach((j, q) => koto(c, o, t + (m * 3 + q + 1.500) * B, a[j], .12)); });
        [[0, 5, 1.4], [1.5, 2, .8], [2.5, 3, .5], [3, 2, 1.6], [5, -2, .8], [6, 3, 1.2], [7.5, 7, 1], [9, 10, 4.2]].forEach(([s, n, d]) => chant(c, o, t + s * B, n, .11, d * B)); [2, 5].forEach(n => koto(c, o, t + 9 * B + .06, n, .14)); koto(c, o, t + 9 * B + .12, 10, .16); clac(c, o, t + 13 * B, .1, 1.2);
      }
    };
  }

  Styles.add('cassette', { fonts: ['KFeutre', 'KFeutreBord', 'KFeutreStrie', 'KCassette'], long: 5, make, quest, band, cut: () => ['0 0 1 1', ''], fin, grande, passage, flair, fly: FLY, leave, kit });
})();
