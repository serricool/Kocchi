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
    estampe: (g, i) => Estampe.sceau(g, i, ICE, NAVY) // le Fuji, la vague, le portique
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
  // La grande fête : une place par lieu, dans des cases aussi grandes que possible. `zig` fait avancer une ligne sur deux à l'envers.
  function semis(n, x, y, w, h, max, zig) {
    let c = 1, s = 0, e = 0;
    for (let k = 1; k <= n; k++) { const l = Math.ceil(n / k), v = Math.min(w / k, h / l, max), d = Math.abs(w / k - h / l) + (k * l - n) * 4; if (v > s + .01 || (v > s - .01 && d < e)) { s = v; c = k; e = d; } } // à taille égale, la grille la mieux remplie
    const l = Math.ceil(n / c), dy = Math.min(h / l, s * 1.35), dx = Math.min(w / c, s * 1.35);
    return { s, c, l, dy, at: i => { const r = i / c | 0, m = Math.min(c, n - r * c), q = i % c; return [x + w / 2 + ((zig && r % 2 ? m - 1 - q : q) - (m - 1) / 2) * dx, y + h / 2 + (r - (l - 1) / 2) * dy]; } };
  }
  // Les lieux arrivent de plus en plus vite ; toute la liste tient en trois secondes, quel que soit son nombre.
  // Au-delà de quarante, ils arrivent par rangées entières (`c` : lieux par rangée), le dernier au même instant.
  const SERRE = 40;
  let derniers = [];
  const tombe = (n, c = 1) => { const D = Math.min(3, .5 + n * .16), k = n > SERRE ? c : 1; return derniers = Array.from({ length: n }, (_, i) => .9 + D * (1 - (1 - Math.min(n - 1, (i / k | 0) * k + k - 1) / Math.max(1, n - 1)) ** 1.35)); };
  // Les lieux déjà posés ne bougent plus : gardés sur un calque, cent lieux coûtent autant que dix. `vivant` : tout redessiner.
  let calque = null;
  function pose(o, w, h, hit, t, delai, dessine, vivant) {
    if (vivant === true) return null;
    if (!calque || calque.o !== o || calque.w !== w || calque.h !== h || calque.attend) { const z = Math.min(3, devicePixelRatio || 1), c = calque ? calque.c : document.createElement('canvas'); c.width = w * z; c.height = h * z; calque = { o, w, h, z, c, g: c.getContext('2d'), n: 0, attend: vivant === 'attend' }; calque.g.scale(z, z); }
    while (calque.n < hit.length && t - hit[calque.n] > delai) { calque.g.globalAlpha = 1; dessine(calque.g, calque.n++); }
    return calque;
  }
  // Une longue liste : la page finie est dessinée d'avance sur le calque, quelques lieux par image, puis dévoilée rangée par rangée.
  // Chaque image ne coûte alors qu'un grand rectangle, plus un par rangée qui bouge. `bord(l)` : le haut et la hauteur d'une rangée.
  function rangs(g, o, w, h, S, hit, t, dessine, { z = Math.min(3, devicePixelRatio || 1), bord = l => [S.at(l * S.c)[1] - S.dy / 2, S.dy], attend = false } = {}) {
    const N = hit.length; if (N <= SERRE) return null;
    if (!calque || calque.o !== o || calque.w !== w || calque.h !== h || calque.z !== z || calque.attend && !attend) { const c = calque ? calque.c : document.createElement('canvas'); c.width = Math.round(w * z); c.height = Math.round(h * z); calque = { o, w, h, z, c, g: c.getContext('2d'), n: 0, attend }; calque.g.scale(z, z); }
    const K = calque, bande = (g, a, b, y0 = 0) => { const y = Math.max(0, Math.round(a * z)), H = Math.min(K.c.height, Math.round(b * z)) - y; if (H > 0) g.drawImage(K.c, 0, y, K.c.width, H, 0, y / z + y0, w, H / z); };
// Un peu à chaque image, toujours en avance sur l'arrivée : la page ne s'arrête jamais pour tout préparer.
    const avant = K.n, but = (t - .1) * N / 2.6; for (; K.n < N && (K.n < but && K.n - avant < 4 || t > hit[K.n] - .1); K.n++) { K.g.globalAlpha = 1; dessine(K.g, K.n); }
    if (K.n > avant) g.drawImage(K.c, 0, 0, 1, 1, 0, 0, 1 / z, 1 / z); // un coin vide : Safari dessine ce lot tout de suite au lieu de tout garder pour l'arrivée
    // La première et la dernière rangée débordent un peu : rien n'y est coupé.
    const limite = l => { const [y, H] = bord(l); return [l ? y : y - Math.max(24 * w / 390, H * .4), l < S.l - 1 ? y + H : y + H * 1.5]; }, milieu = l => { const [y, H] = bord(l); return y + H / 2; }, quand = l => t - hit[Math.min(N - 1, l * S.c)];
    const rangee = (g, l, y0 = 0) => bande(g, ...limite(l), y0);
    return { c: K.c, z, rangee, milieu, quand, l: S.l, bloc: g => bande(g, limite(0)[0], limite(S.l - 1)[1]),
      // Les rangées posées, d'un seul tenant ; puis `vol(l, s, y)` pour chacune de celles qui arrivent, dès `avance` secondes avant.
      montre(g, delai, vol, avance = 0) { let l = 0; while (l < S.l && quand(l) > delai) l++; g.globalAlpha = 1; if (l) bande(g, limite(0)[0], limite(l - 1)[1]); for (; l < S.l && quand(l) >= -avance; l++) { g.save(); vol(l, quand(l), milieu(l)); g.restore(); } g.globalAlpha = 1; },
      // Toutes les rangées, chacune à sa façon : le salut de la fin.
      chacune(g, f) { for (let l = 0; l < S.l; l++) { g.save(); f(l, milieu(l)); g.restore(); } } };
  }
  // Une ligne de texte, à la plus grande taille qui tient.
  function titre(g, texte, x, y, large, px, police) { do g.font = police(px); while (g.measureText(texte).width > large && --px > 9); g.fillText(texte, x, y); }
  const GRAND = { chiffre: (...a) => Chiffre.grande(...a), manga: (...a) => Manga.grande(...a), maillot: (...a) => Maillot.grande(...a), estampe: (...a) => Estampe.grande(...a), pixel: (...a) => DecorPixel.grande(...a), lahaut: (...a) => Lahaut.grande(...a), ...Styles.each('grande') };
  const LONG = { maillot: 5.6, ...Styles.each('long') };
  // Un style à part peut dessiner toute sa page de fin : fin(g, w, h, t, o, outils).
  const FIN = { chiffre: (...a) => Chiffre.fin(...a), pixel: DecorPixel.end, manga: (...a) => Manga.fin(...a), lahaut: (...a) => Lahaut.fin(...a), maillot: (...a) => Maillot.fin(...a), ...Styles.each('fin') }, TOOLS = { clamp, out, inn, mix, emoji, wrap, milieu, semis, tombe, pose, rangs, titre, dice, SYS };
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
    // Le dessin suit la taille de l'écran : si une barre de Safari apparaît ou disparaît en pleine fête, rien ne s'étire.
    let w = 0, h = 0;
    const taille = () => {
      const W = c.clientWidth, H = c.clientHeight, z = Math.min(3, devicePixelRatio);
      if (!W || !H || W === w && H === h) return;
      w = W; h = H; c.width = w * z; c.height = h * z; g.scale(z, z);
    };
    taille();
    return new Promise(done => {
      let hits = o.grande ? tombe(o.trio.length) : coups(o.trio.length); const N = hits.length, k = !o.grande && N > 3 && GRANDE.includes(style) ? (N > 4 ? .72 : .84) : 1;
      // `plus` et `ech` gardent au score sa place sous l'heure et sa taille.
      Object.assign(o, { plus: 75 / k - 75, ech: 1 / k });
      let start = null, vus = 0, fin = o.grande ? hits[N - 1] + 4.2 : (LONG[style] || 3.4) + hits[N - 1] - 1.75, end = fin, ready = false;
      // Un toucher trop tôt n'est pas perdu : on sort dès que l'écran suivant est prêt.
      // La grande fête ne se coupe pas dans sa première seconde : un double appui sur « Terminé » la ferait sauter.
      const depuis = () => start === null ? 0 : (performance.now() - start) / 1000;
      const skip = () => { if (o.grande && depuis() < 1.2) return; if (end === fin) { end = Math.min(end, Math.max(.72, depuis())); if (o.skip) o.skip(); } };
      // Tant que la page se découvre, le doigt peut tomber à côté : on écoute tout l'écran, et rien dessous ne réagit.
      const hold = e => { e.stopPropagation(); if (e.type === 'pointerdown') skip(); else e.preventDefault(); };
      ['pointerdown', 'click'].forEach(n => addEventListener(n, hold, true));
      // L'appli quittée en pleine fête : le son s'arrête, il ne reprend pas sur l'écran suivant.
      const quitte = () => { if (document.hidden && o.skip) o.skip(); };
      document.addEventListener('visibilitychange', quitte);
      const step = now => {
        if (start === null) start = now;
        const t = (now - start) / 1000;
        if (!ready && t > .7) { ready = true; under(); }
        taille();
        g.clearRect(0, 0, w, h);
        g.save();
        g.scale(k, k);
        // Un dessin qui échoue ne bloque pas l'appli : on passe à la suite.
        try { (o.grande && GRAND[style] || FIN[style] || stamps)(g, Math.round(w / k), Math.round(h / k), t, o, TOOLS); } catch (e) { console.error(e); if (ready) end = 0; }
        g.restore();
        // Le style a choisi ses rangées : le son tombe avec elles.
        if (o.grande && !t) { hits = [...new Set(derniers)]; if (o.son) o.son(hits); }
        if (t > (vus ? hits[vus - 1] + .45 : .3)) { vus++; try { releve(c); } catch { haut = null; } } // au début, puis après chaque lieu
        if (t < end) return requestAnimationFrame(step);
        haut = null;
        // Sortie : les trois lieux suivants arrivent par-dessus, avec le geste du style.
        Passage.run(style, { to: o.screen(), from: c, over: 9 }).then(() => { ['pointerdown', 'click'].forEach(n => removeEventListener(n, hold, true)); document.removeEventListener('visibilitychange', quitte); c.remove(); if (calque) calque.c.width = 0; calque = null; if (style === 'manga') Manga.free(); done(); });
      };
      requestAnimationFrame(step);
    });
  }
  return { run, coups, tombe, haut: () => haut, grande: () => !!GRAND[document.body.dataset.skin] };
})();
