/* © 2026 Léo Fournier. All rights reserved. */
/* Passages d'un écran à l'autre : un geste par style. L'écran d'arrivée se découvre, celui de départ s'en va, tous les deux restent entiers. */
const Passage = (() => {
  const NS = 'http://www.w3.org/2000/svg', INK = '#14101a', NAVY = '#07263f';
  const svg = (w, h, inner) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('width', w); s.setAttribute('height', h); s.innerHTML = inner; return s; };
  const dice = q => () => (q = q * 16807 % 2147483647) / 2147483647;
  const SOFT = 'cubic-bezier(.3, .7, .1, 1)', EVEN = 'cubic-bezier(.45, .05, .2, 1)';
  let stop = null;

  // Ce qui voyage sur la couture entre les deux écrans.
  function edge(w, h, fill) {
    const d = document.createElement('div');
    d.className = 'passage'; d.setAttribute('aria-hidden', 'true');
    d.style.width = w + 'px'; d.style.height = h + 'px';
    if (typeof fill === 'string') d.style.background = fill; else d.append(fill);
    return d;
  }
  // Bord penché qui traverse l'écran ; `to` se découvre derrière lui.
  function slash({ to, W, H, back }, lean, w, fill, ms, ease, more) {
    const s = lean / 2, out = W + s + w / 2, in_ = -s - w / 2, [a, b] = back ? [in_, out] : [out, in_], far = back ? -3 * W : 4 * W;
    const poly = x => `polygon(${x + s}px 0px, ${far}px 0px, ${far}px ${H}px, ${x - s}px ${H}px)`, e = edge(w, H, fill), at = x => `translateX(${x - w / 2}px) skewX(${-Math.atan(lean / H)}rad)`;
    const o = { duration: ms, easing: ease, fill: 'both' };
    const list = [[to, { clipPath: [poly(a), poly(b)] }, o], [e, { transform: [at(a), at(b)] }, o]], parts = [e];
    if (more) { const m = more(), p = x => `translate(${x - 60}px, ${H * .46 - 60}px)`; parts.push(m); list.push([m, { transform: [p(a), p(b)] }, o]); }
    return { parts, list };
  }
  const slide = (to, from, axis, back, ms, ease, drag = 100) => {
    const T = v => `translate${axis}(${v}%)`, s = back ? -1 : 1, o = { duration: ms, easing: ease, fill: 'both' };
    return { parts: [], list: [[to, { transform: [T(s * 100), 'none'] }, o], from && [from, { transform: ['none', T(-s * drag)] }, o]] };
  };

  const puffs = (n, W, seed, y, r, c) => { const q = dice(seed); let t = ''; for (let i = 0; i < n; i++) t += `<circle cx="${((i + q() * .7) / (n - 1) * (W + 60) - 30).toFixed(0)}" cy="${(y + q() * 30 - 15).toFixed(0)}" r="${(r * (.7 + q() * .6)).toFixed(0)}" fill="${c}"/>`; return t; };
  function clouds(W) { // un banc de nuages, clair au milieu, rose et lavande sur ses bords
    const b = Lahaut.bank(W); if (b) return b;
    return svg(W, 300, puffs(9, W, 5, 96, 44, '#c9b7ff') + puffs(9, W, 11, 206, 46, '#ffb9a0') + puffs(9, W, 17, 116, 46, '#ece4ff') + puffs(9, W, 23, 188, 46, '#ffe3d2') + `<path d="M-10 110H${W + 10}V196H-10Z" fill="#fff"/>` + puffs(10, W, 29, 128, 40, '#fff') + puffs(10, W, 31, 178, 40, '#fff'));
  }

  // Pixel : les carreaux recouvrent l'écran, puis se retirent. Rien ne glisse, tout saute d'image en image.
  function mosaic({ to, from, W, H, back, big }) {
    const c = document.createElement('canvas'), n = big ? 13 : 17, z = W / n, m = Math.ceil(H / z), s = getComputedStyle(document.body), ms = big ? 560 : 400;
    const tones = big ? [NAVY, '#123f68'] : [s.getPropertyValue('--second').trim(), s.getPropertyValue('--go').trim()];
    c.className = 'passage'; c.width = n; c.height = m; c.style.width = W + 'px'; c.style.height = m * z + 'px';
    const g = c.getContext('2d'), q = dice(77), wait = Array.from({ length: n * m }, (_, i) => { const x = i % n, y = i / n | 0, along = big ? (Math.abs(x - (n - 1) / 2) / n + Math.abs(y - (m - 1) / 2) / m) : (back ? n - x : x) / n; return along * .72 + q() * .22; });
    let done, over = false;
    if (from) from.style.zIndex = 7;
    const finished = new Promise(r => { done = r; }), t0 = performance.now();
    const step = () => {
      if (over) return;
      const t = Math.min(1, (performance.now() - t0) / ms), half = t < .5, k = Math.floor((half ? t * 2 : t * 2 - 1) * 9) / 9 * 1.08;
      if (!half && from) from.style.visibility = 'hidden';
      to.style.visibility = half ? 'hidden' : '';
      g.clearRect(0, 0, n, m);
      wait.forEach((w, i) => { if (half ? k > w : k <= w) { g.fillStyle = tones[(i % n + (i / n | 0)) % 2]; g.fillRect(i % n, i / n | 0, 1, 1); } });
      if (t < 1) requestAnimationFrame(step); else done();
    };
    return { parts: [c], list: [], start: () => step(), finished, end: () => { over = true; done(); to.style.visibility = ''; if (from) { from.style.visibility = ''; from.style.zIndex = ''; } } };
  }

  const MOVES = {
    // Le chiffre : les gestes d'un iPhone. Un écran pousse l'autre, qui recule de moins ; le menu monte du bas et y redescend.
    chiffre(o) {
      const { to, from, back, big } = o, axe = big ? 'Y' : 'X', T = v => `translate${axe}(${v}%)`, d = { duration: big ? 480 : 420, easing: 'cubic-bezier(.32, .72, 0, 1)', fill: 'both' }, loin = big ? -6 : -30;
      if (back && from) from.style.zIndex = o.over + 1;
      return { parts: [], list: [[to, back ? { transform: [T(loin), 'none'], filter: ['brightness(.8)', 'none'] } : { transform: [T(100), 'none'] }, d], from && [from, back ? { transform: ['none', T(100)] } : { transform: ['none', T(loin)], filter: ['none', 'brightness(.8)'] }, d]], end: () => { if (from) from.style.zIndex = ''; } };
    },
    pixel: mosaic,
    // Manga : un coup de lame, la case suivante apparaît sous le trait.
    manga: o => slash(o, o.big ? 190 : 90, o.big ? 104 : 56, Manga.lame(o.big ? 104 : 56, o.H), o.big ? 400 : 320, 'cubic-bezier(.5, 0, .1, 1)'),
    // Là-haut : on monte au menu à travers les nuages, on en redescend.
    lahaut(o) {
      const { W, H, to, from, back } = o;
      if (o.big) {
        const m = slide(to, from, 'Y', !back, 680, EVEN), e = edge(W, 300, clouds(W)), at = y => `translateY(${y - 150}px)`;
        e.style.zIndex = o.over + 1; document.body.append(e);
        // Le banc couvre la couture, puis prend de l'avance sans jamais s'arrêter : il sort de l'écran en se dissipant.
        const sens = back ? -1 : 1, bez = (u, p, q) => 3 * u * (1 - u) ** 2 * p + 3 * u * u * (1 - u) * q + u ** 3, pas = 40, D = 1000;
        const suit = x => { let l = 0, r = 1; for (let i = 0; i < 20; i++) { const u = (l + r) / 2; if (bez(u, .45, .2) < x) l = u; else r = u; } return bez(l, .05, 1); }; // la même courbe que EVEN
        const pos = Array.from({ length: pas + 1 }, (_, i) => { const T = i / pas * D, x = Math.max(0, (T - 420) / (D - 420)); return at((back ? H : 0) + sens * (H * suit(Math.min(1, T / 680)) + 175 * x * x * (3 - 2 * x))); });
        e.animate({ transform: pos }, { duration: D, fill: 'both' }).finished.then(() => e.remove(), () => e.remove()); e.animate({ opacity: [1, 1, 0], offset: [0, .66, 1] }, { duration: D, fill: 'both' });
        return m;
      }
      const veil = edge(W, H, 'linear-gradient(#e6dcff, #fff 45%, #ffe6d8)'), z = back ? [1, .94, 1.06] : [1, 1.06, .94], d = { duration: 420, easing: 'linear', fill: 'both' };
      return { parts: [veil], list: [[veil, { opacity: [0, 1, 1, 0], offset: [0, .42, .58, 1] }, d], [to, { opacity: [0, 0, 1, 1], offset: [0, .49, .51, 1] }, d], [to, { transform: [`scale(${z[2]})`, 'none'] }, { ...d, easing: SOFT }], from && [from, { transform: ['none', `scale(${z[1]})`] }, d]] };
    },
    // Maillot : le volet d'une retransmission, écharpe et écusson ; dans les menus, une couture.
    maillot: o => o.big ? slash(o, 150, 150, `url(app/tissu.webp) 50% 20% / cover, url(app/maille.webp) 0 0 / 12px, linear-gradient(90deg, ${NAVY} 44px, #fff 0, #fff 54px, #ffd21f 0, #ffd21f 96px, #fff 0, #fff 106px, ${NAVY} 0)`, 620, 'cubic-bezier(.45, .1, .3, 1)', () => edge(120, 120, Maillot.badge()))
      : slash(o, 0, 30, `repeating-linear-gradient(transparent 0 7px, ${NAVY} 7px 9px, transparent 9px) , linear-gradient(90deg, ${NAVY} 5px, #fff 0, #fff 12px, transparent 0, transparent 18px, #fff 0, #fff 25px, ${NAVY} 0)`, 380, EVEN),
    // Estampe : la vague recouvre et se retire ; dans les menus, une cloison de papier coulisse.
    estampe(o) {
      const { W, H, to, from, back } = o;
      if (o.big) {
        const h = 340, e = edge(W, h, Estampe.lame(W, h)), a = back ? -h / 2 : H + h / 2, b = back ? H + h / 2 : -h / 2, far = back ? -2 * H : 3 * H, poly = y => `polygon(0px ${y}px, ${W}px ${y}px, ${W}px ${far}px, 0px ${far}px)`, d = { duration: 760, easing: 'cubic-bezier(.4, .2, .3, 1)', fill: 'both' }, at = y => `translateY(${y - h / 2}px)`;
        return { parts: [e], list: [[to, { clipPath: [poly(a), poly(b)] }, d], [e, { transform: [at(a), at(b)] }, d]] };
      }
      const e = edge(16, H, 'linear-gradient(90deg, rgba(20,10,5,.22), #3b2417 5px, #6b4630 7px, #3b2417 14px)'), d = { duration: 420, easing: SOFT, fill: 'both' }, x = v => `translateX(${v}px)`;
      if (back && from) from.style.zIndex = 7;
      return { parts: [e], list: [back ? from && [from, { transform: ['none', x(W)] }, d] : [to, { transform: [x(W), 'none'] }, d], [e, { transform: back ? [x(-16), x(W)] : [x(W - 14), x(-16)] }, d]], end: () => { if (from) from.style.zIndex = ''; } };
    }
  };

  Object.entries(Styles.each('passage')).forEach(([n, f]) => { MOVES[n] = o => f(o, { svg, edge, slash, slide, puffs, dice, SOFT, EVEN }); });

  /* ---------- D'un style à l'autre : la liste ne bouge pas d'un pixel, seul l'habillage change ---------- */
  // Une couture droite, de bas en haut, avec le dessin du style sur elle.
  function couture({ to, W, H }, e, h, ms, ease = 'cubic-bezier(.45, .1, .25, 1)', sur = 0) {
    const a = H + h / 2, b = -h / 2, poly = y => `polygon(0px ${y}px, ${W}px ${y}px, ${W}px ${3 * H}px, 0px ${3 * H}px)`, at = y => `translateY(${y - h / 2 + sur}px)`, d = { duration: ms, easing: ease, fill: 'both' };
    return { parts: [e], list: [[to, { clipPath: [poly(a), poly(b)] }, d], [e, { transform: [at(a), at(b)] }, d]] };
  }
  // Chaque style arrive avec sa propre matière.
  const change = o => {
    const { W, H } = o;
    if (o.style === 'chiffre') return couture(o, edge(W, 14, '#ff8b1e'), 14, 520, SOFT);
    if (o.style === 'lahaut') return couture(o, edge(W, 300, clouds(W)), 300, 900, 'cubic-bezier(.4, .2, .4, 1)');
    if (o.style === 'cassette') return slash(o, 0, 74, 'linear-gradient(90deg, rgba(20,8,4,0), rgba(20,8,4,.35) 12px, #1c0f0a 12px, #4a2a1c 26px, #7a4c34 40px, #3a2015 56px, #1c0f0a 66px, transparent 66px)', 520, EVEN);
    return MOVES[o.style]({ ...o, change: true });
  };

  // to : écran d'arrivée ; from : écran de départ, encore en place dessous. Rend une promesse, tenue à la fin.
  function run(style, { to, from = null, back = false, big = true, over = 6, habit = false }) {
    if (stop) stop();
    const m = (habit ? change : MOVES[style])({ style, to, from, back, big, over, W: innerWidth, H: Math.max(innerHeight, to.offsetHeight) }), box = document.createDocumentFragment();
    to.style.zIndex = over;
    m.parts.forEach(p => { p.style.zIndex = over + 1; box.append(p); });
    document.body.append(box);
    const live = m.list.filter(Boolean).map(([n, { offset, ...f }, o]) => n.animate(offset ? { ...f, offset } : f, o));
    if (m.start) m.start();
    let closed = false;
    const end = () => { if (closed) return; closed = true; stop = null; live.forEach(a => a.cancel()); if (m.end) m.end(); m.parts.forEach(p => p.remove()); to.style.zIndex = ''; };
    return new Promise(r => { stop = () => { end(); r(); }; Promise.all([m.finished, ...live.map(a => a.finished)]).then(stop, () => r()); });
  }

  /* ---------- Du choix à la flèche : la durée et l'élan du vol, et ce qui passe avec lui ---------- */
  const FLY = { chiffre: [620, 'cubic-bezier(.35, .75, .15, 1)'], pixel: [600, 'steps(12, end)'], manga: [440, 'cubic-bezier(.2, .9, .1, 1)'], lahaut: [760, 'cubic-bezier(.4, .3, .1, 1)'], maillot: [560, 'cubic-bezier(.5, .1, .1, 1)'], estampe: [740, 'cubic-bezier(.35, .4, .15, 1)'], ...Styles.each('fly') };
  function flair(style, back) {
    const W = innerWidth, H = innerHeight, [ms] = FLY[style];
    let e, f;
    if (style === 'manga') { // les lignes de vitesse filent autour du nombre
      e = edge(W, H, svg(W, H, `<path transform="translate(${W / 2} ${H * .46})" d="${Manga.rayons(dice(9), 54, 200, 190, 900, 30)}" fill="${INK}"/>`)); f = { transform: back ? ['scale(1)', 'scale(1.5)'] : ['scale(1.5)', 'scale(1)'], opacity: [0, .9, .9, 0] };
    } else if (Styles.all[style] && Styles.all[style].flair) { [e, f] = Styles.all[style].flair(back, { svg, edge, W, H, dice });
    } else return;
    document.body.append(e);
    e.animate(f, { duration: ms, easing: 'ease-out', fill: 'both' }).finished.then(() => e.remove(), () => e.remove());
  }
  return { run, flair, FLY };
})();
