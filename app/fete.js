/* © 2026 Léo Fournier. All rights reserved. */
/* Trois lieux terminés, ou les derniers de la liste (un ou deux) : le carnet de tampons plein écran, puis la suite. */
const Fete = (() => {
  let NAVY = '#07263f', ICE = '#cbe9f5', style = 'chiffre';
  const SYS = '-apple-system, system-ui, sans-serif', TAU = Math.PI * 2;
  const clamp = x => Math.max(0, Math.min(1, x)), out = x => 1 - (1 - clamp(x)) ** 3, inn = x => clamp(x) ** 3;
  const mix = (a, b, x) => a + (b - a) * x;
  // Hasard fixe : la fête est la même à chaque fois.
  const dice = seed => () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646;

  function emoji(g, e, x, y, size, a = 1) {
    if (size <= 0) return;
    g.globalAlpha = a;
    g.fillStyle = '#000';
    Emojis.trace(g, e, x, y, size);
    g.globalAlpha = 1;
  }

  // Les styles sans page de fin à eux posent un tampon par lieu, dessiné autour de (0, 0) dans un cercle de 58.
  const STAMPS = {
    estampe: (g, i) => Estampe.sceau(g, i) // le Fuji, la vague, le portique
  };
  // Ce qui gicle autour du tampon au moment où il tombe.
  const SPLASH = {
    estampe: ['#f3a9bd', '#e9879f', '#c8321c']
  };
  const TILT = { estampe: [-.07, .05, -.04] };
  function splash(g, i, s) {
    const a = SPLASH[style], many = flies[i % 3], f = 1 - clamp((s - .15) / .55);
    if (f <= 0) return;
    many.forEach(([q, r, d], j) => {
      const R = 50 + (r - 40) * out(s / .34) * 1.35, x = Math.cos(q) * R, y = Math.sin(q) * R + s * s * 60;
      g.globalAlpha = f; g.fillStyle = a[j % a.length];
      if (style === 'estampe') { g.save(); g.translate(x, y); g.rotate(q + s * 3); g.beginPath(); g.ellipse(0, 0, 3 + d * 1.5, 2 + d * .7, 0, 0, TAU); g.fill(); g.restore(); }
      else { g.beginPath(); g.arc(x, y, d * 1.4, 0, TAU); g.fill(); }
    });
    g.globalAlpha = 1;
  }
  const flies = [3, 8, 12].map(q => { const r = dice(q); return Array.from({ length: 18 }, (_, i) => [i / 18 * TAU + r() * .3, 58 + r() * 46, 1.5 + r() * 3]); });
  // L'instant où chaque lieu tombe : un peu plus serré à partir de quatre, pour que la fête ne traîne pas.
  const coups = n => Array.from({ length: n }, (_, i) => .75 + i * (n > 3 ? .38 : .5));
  // Quatre ou cinq lieux : ces styles dessinent une page plus grande, posée à l'échelle de l'écran.
  const GRANDE = ['chiffre', 'manga', 'lahaut', 'maillot', 'estampe', 'piscine', 'hi8'];
  const TYPE = { estampe: ['KEstampe', 400, 1] };
  function wrap(g, text, max) {
    const lines = [''];
    text.split(' ').forEach(m => { const l = lines.at(-1); if (l && g.measureText(l + ' ' + m).width > max) lines.push(m); else lines[lines.length - 1] = l ? l + ' ' + m : m; });
    return lines;
  }
  function stamps(g, w, h, t, o) {
    const N = o.trio.length, hit = coups(N), [face, bold, zoom] = TYPE[style] || [null, 0, 1], FONT = face ? `${face}, ${SYS}` : SYS, W = n => face ? bold : n;
    g.globalAlpha = 1;
    g.fillStyle = ICE;
    g.fillRect(0, 0, w, h);
    const top = 100 + o.plus, H = (h - top - (h < 740 ? 72 : 34)) / N; // le décor du bas garde sa place sur un petit écran
    if (style === 'estampe') Estampe.page(g, w, h, ICE, o.trio.map((_, i) => top + H * i));
    const n = hit.filter(x => t >= x).length;
    g.fillStyle = NAVY;
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.font = `${W(700)} ${19 * zoom * o.ech}px ${FONT}`;
    g.globalAlpha = out((t - .28) / .3);
    g.fillText(`${o.score - o.trio.length + n} / ${o.total}`, 28, 75 + o.plus);
    o.trio.forEach((p, i) => {
      const y = top + H * i, s = t - hit[i], shake = s > 0 ? Math.sin(s * 60) * 5 * (1 - clamp(s / .22)) : 0;
      g.globalAlpha = out((t - .28 - i * .06) / .3);
      g.fillStyle = NAVY;
      if (style !== 'estampe') g.fillRect(0, y, w, .6);
      g.save();
      g.translate(0, y + H / 2 + shake);
      emoji(g, p.emoji, 48, -26, 38, g.globalAlpha);
      g.fillStyle = NAVY;
      g.textAlign = 'left';
      let size = 26, lines;
      do { g.font = `${W(800)} ${size * zoom}px ${FONT}`; lines = wrap(g, p.name, w - 186); } while ((lines.length > 2 || lines.some(l => g.measureText(l).width > w - 186)) && --size > 13);
      lines.forEach((l, j) => g.fillText(l, 28, 16 + j * size * 1.15));
      if (p.desc) { g.font = `400 ${17 * zoom}px ${FONT}`; g.fillText(p.desc, 28, 42 + (lines.length - 1) * size * 1.15); }
      g.restore();
      if (s < -.16) return;
      const k = inn((s + .16) / .16), z = mix(2.6, 1, k) * (s > 0 ? 1 - .06 * Math.sin(clamp(s / .18) * Math.PI) : 1);
      g.save();
      g.globalAlpha = k;
      g.translate(w - 86, y + H / 2);
      if (s > 0) splash(g, i, s);
      g.rotate(TILT[style][i % 3]);
      g.scale(z, z);
      g.globalAlpha = k;
      STAMPS[style](g, i % 3, s, p);
      g.restore();
    });
    g.globalAlpha = 1;
  }

  // Un texte posé au milieu de sa place : on mesure le dessin des lettres, chaque téléphone place la ligne à sa façon.
  function milieu(g, text, x, y) {
    const avant = g.textBaseline;
    g.textBaseline = 'alphabetic';
    const m = g.measureText(text);
    g.fillText(text, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    g.textBaseline = avant;
  }
  // iOS voile l'heure avec la couleur de <body> : pendant la fête, celle du haut de la page dessinée.
  let haut = null;
  const goutte = document.createElement('canvas');
  function releve(c) {
    goutte.width = goutte.height = 1;
    const k = goutte.getContext('2d', { willReadFrequently: true });
    k.drawImage(c, 0, 0, c.width, c.height * .07, 0, 0, 1, 1);
    haut = `rgb(${[...k.getImageData(0, 0, 1, 1).data].slice(0, 3).join()})`;
  }
  const LONG = { maillot: 5.6, ...Styles.each('long') };
  // Un style à part peut dessiner toute sa page de fin : fin(g, w, h, t, o, outils).
  const FIN = { chiffre: (...a) => Chiffre.fin(...a), pixel: DecorPixel.end, manga: (...a) => Manga.fin(...a), lahaut: (...a) => Lahaut.fin(...a), maillot: (...a) => Maillot.fin(...a), ...Styles.each('fin') }, TOOLS = { clamp, out, inn, mix, emoji, wrap, milieu, dice, SYS };
  // `under` change l'écran, caché derrière les tampons ; un toucher passe la suite.
  function run(o, under) {
    const s = getComputedStyle(document.body);
    ICE = s.getPropertyValue('--menu').trim(); NAVY = s.getPropertyValue('--menuink').trim(); style = STAMPS[document.body.dataset.skin] || FIN[document.body.dataset.skin] ? document.body.dataset.skin : 'chiffre';
    if (style === 'maillot') Maillot.load();
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.className = 'fete';
    c.setAttribute('aria-hidden', 'true');
    document.body.append(c);
    Passage.run(style, { to: c, over: 9 });
    const w = c.clientWidth, h = c.clientHeight, z = Math.min(3, devicePixelRatio);
    c.width = w * z;
    c.height = h * z;
    g.scale(z, z);
    return new Promise(done => {
      const N = o.trio.length, hits = coups(N), k = N > 3 && GRANDE.includes(style) ? (N > 4 ? .72 : .84) : 1;
      // `plus` et `ech` gardent au score sa place sous l'heure et sa taille.
      Object.assign(o, { plus: 75 / k - 75, ech: 1 / k });
      let start = null, vus = 0, fin = (LONG[style] || 3.4) + hits[N - 1] - 1.75, end = fin, ready = false;
      // Un toucher trop tôt n'est pas perdu : on sort dès que l'écran suivant est prêt.
      const skip = () => { if (end === fin) { end = Math.min(end, Math.max(.72, start === null ? 0 : (performance.now() - start) / 1000)); if (o.skip) o.skip(); } };
      // Tant que la page se découvre, le doigt peut tomber à côté : on écoute tout l'écran, et rien dessous ne réagit.
      const hold = e => { e.stopPropagation(); if (e.type === 'pointerdown') skip(); else e.preventDefault(); };
      ['pointerdown', 'click'].forEach(n => addEventListener(n, hold, true));
      const step = now => {
        if (start === null) start = now;
        const t = (now - start) / 1000;
        if (!ready && t > .7) { ready = true; under(); }
        g.clearRect(0, 0, w, h);
        g.save();
        g.scale(k, k);
        (FIN[style] || stamps)(g, Math.round(w / k), Math.round(h / k), t, o, TOOLS);
        g.restore();
        if (t > (vus ? hits[vus - 1] + .45 : .3)) { vus++; releve(c); } // au début, puis après chaque lieu
        if (t < end) return requestAnimationFrame(step);
        haut = null;
        // Sortie : les trois lieux suivants arrivent par-dessus, avec le geste du style.
        Passage.run(style, { to: o.screen(), from: c, over: 9 }).then(() => { ['pointerdown', 'click'].forEach(n => removeEventListener(n, hold, true)); c.remove(); if (style === 'manga') Manga.free(); done(); });
      };
      requestAnimationFrame(step);
    });
  }
  return { run, coups, haut: () => haut };
})();
