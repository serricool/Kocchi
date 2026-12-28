/* © 2026 Léo Fournier. All rights reserved. */
/* Le chiffre : le style de base. Un cadran gradué autour de la flèche, et un score qui défile à la fin. */
const Chiffre = (() => {
  const TAU = Math.PI * 2, STEP = 6;
  const tick = (a, r0, r1) => { const s = Math.sin(a * TAU / 360), c = -Math.cos(a * TAU / 360); return `M${(s * r0).toFixed(2)} ${(c * r0).toFixed(2)}L${(s * r1).toFixed(2)} ${(c * r1).toFixed(2)}`; };
  // Les graduations restent fixes ; celles que la flèche désigne s'allongent, cran par cran, comme sur un cadran de précision.
  function make() {
    const b = document.createElement('div'), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    let ring = '', near = '';
    for (let a = 0; a < 360; a += STEP) ring += tick(a, 88, a % 90 ? 92 : 96);
    for (let i = -4; i <= 4; i++) near += `<path d="${tick(i * STEP, 88, 92 + 11 * Math.cos(i / 5 * Math.PI / 2) ** 2)}"/>`;
    s.setAttribute('viewBox', '-106 -106 212 212'); s.setAttribute('class', 'cadran');
    s.innerHTML = `<path class="gr" d="${ring}"/><g class="pr">${near}</g><path class="cap" d="M0 -84l6 9h-12z"/>`;
    b.append(s);
    return b;
  }
  let last = null, on = null;
  function turn(deco, deg) {
    const off = deg === null, k = off ? null : Math.round(deg / STEP) * STEP;
    if (k !== last || !deco.done) { last = k; deco.done = true; deco.querySelector('.pr').setAttribute('transform', `rotate(${k || 0})`); deco.firstChild.classList.toggle('off', off); }
    const face = !off && Math.abs(((deg + 180) % 360 + 360) % 360 - 180) < 9;
    if (face !== on) { on = face; deco.firstChild.classList.toggle('face', face); }
  }
  // Page de fin : le score défile d'un cran à chaque lieu, une coche se trace en face.
  function fin(g, w, h, t, o, { clamp, out, inn, mix, emoji, wrap, SYS }) {
    const s = getComputedStyle(document.body), ink = s.getPropertyValue('--menuink').trim(), rond = s.getPropertyValue('--go').trim(), trait = s.getPropertyValue('--goink').trim(), HIT = Fete.coups(o.trio.length), short = h < 740, M = 20, top = (short ? 138 : 196) + o.plus, H = (h - top - (short ? 10 : 30)) / o.trio.length, big = short ? 58 : 84;
    g.globalAlpha = 1; g.fillStyle = s.getPropertyValue('--menu').trim(); g.fillRect(0, 0, w, h);
    const come = out((t - .25) / .35), base = top - (short ? 28 : 40);
    // Le score, chiffre par chiffre, comme un compteur.
    let n = o.score - o.trio.length; HIT.forEach(x => { n += out((t - x) / .42); });
    const lo = Math.floor(n + 1e-6), f = n - lo, a = String(lo), b = String(lo + 1);
    g.fillStyle = ink; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.font = `800 ${big}px ${SYS}`;
    const cell = g.measureText('0').width * .94;
    g.save(); g.beginPath(); g.rect(0, base - big * .86, w, big * 1.0); g.clip(); g.globalAlpha = come;
    const L = f < .001 ? a.length : Math.max(a.length, b.length);
    for (let i = 0; i < L; i++) {
      const u = a[a.length - L + i] || '', v = b[b.length - L + i] || '', x = M - 2 + i * cell, put = (c, y) => c && g.fillText(c, x + (cell - g.measureText(c).width) / 2, y);
      if (u === v || f < .001) put(u, base); else { put(u, base - f * big); put(v, base + (1 - f) * big); }
    }
    g.restore();
    g.globalAlpha = come; g.font = `600 ${short ? 18 : 21}px ${SYS}`; g.fillStyle = ink; g.fillText(`/ ${o.total}`, M - 2 + L * cell + 10, base);
    o.trio.forEach((p, i) => {
      const y = top + H * i, q = t - HIT[i], see = out((t - .28 - i * .06) / .3), m = y + H / 2;
      g.globalAlpha = see; g.fillStyle = ink; g.fillRect(M, y, (w - M) * out((t - .3 - i * .08) / .5), 1);
      let size = 22, lines;
      do { g.font = `700 ${size}px ${SYS}`; lines = wrap(g, p.name, w - 150); } while ((lines.length > 2 || lines.some(l => g.measureText(l).width > w - 150)) && --size > 13);
      const tall = 46 + lines.length * size * 1.12 + (p.desc ? 22 : 0), y0 = m - tall / 2;
      emoji(g, p.emoji, M + 18, y0 + 18, 36, see);
      g.globalAlpha = see; g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `700 ${size}px ${SYS}`;
      lines.forEach((l, j) => g.fillText(l, M, y0 + 46 + (j + .82) * size * 1.12));
      if (p.desc) { g.font = `400 17px ${SYS}`; g.fillText(p.desc, M, y0 + 46 + lines.length * size * 1.12 + 17); }
      const R = short ? 30 : 36, cx = w - M - R;
      g.save(); g.translate(cx, m); g.lineCap = g.lineJoin = 'round';
      // En attente : un cercle gradué, le même que celui de la flèche.
      g.globalAlpha = see * .38 * (1 - clamp(q / .2)); g.strokeStyle = ink; g.lineWidth = 1.6;
      for (let j = 0; j < 60; j++) { const r = j * TAU / 60; g.beginPath(); g.moveTo(Math.sin(r) * (R - 4), Math.cos(r) * (R - 4)); g.lineTo(Math.sin(r) * R, Math.cos(r) * R); g.stroke(); }
      if (q > -.1) {
        const k = clamp((q + .1) / .26), z = k < 1 ? 1 - Math.pow(2, -8 * k) * Math.cos(k * 7) : 1;
        g.globalAlpha = 1; g.fillStyle = rond; g.beginPath(); g.arc(0, 0, R * z, 0, TAU); g.fill();
        const e = clamp(q / .5); if (e > 0 && e < 1) { g.globalAlpha = 1 - e; g.strokeStyle = rond; g.lineWidth = 3 * (1 - e) + .5; g.beginPath(); g.arc(0, 0, R + 22 * out(e), 0, TAU); g.stroke(); }
        const c = out((q - .02) / .3), P = [[-20, 2], [-6, 16], [21, -15]].map(v => v.map(x => x * R / 50)), l1 = 19.8, l2 = 41.1, d = c * (l1 + l2);
        if (c > 0) {
          g.globalAlpha = 1; g.strokeStyle = trait; g.lineWidth = R * .2; g.beginPath(); g.moveTo(...P[0]);
          const u = clamp(d / l1), v = clamp((d - l1) / l2);
          g.lineTo(mix(P[0][0], P[1][0], u), mix(P[0][1], P[1][1], u)); if (v > 0) g.lineTo(mix(P[1][0], P[2][0], v), mix(P[1][1], P[2][1], v)); g.stroke();
        }
      }
      g.restore();
    });
    g.globalAlpha = 1;
  }
  /* ---------- La grande fête : le cadran se referme, un cran par lieu, puis devient une grande coche ---------- */
  function grande(g, w, h, t, o, { clamp, out, mix, emoji, semis, tombe, pose, rangs, titre, SYS }) {
    const s = getComputedStyle(document.body), ink = s.getPropertyValue('--menuink').trim(), rond = s.getPropertyValue('--go').trim(), trait = s.getPropertyValue('--goink').trim(), N = o.trio.length, R = Math.min(w * .345, h * .158), cx = w / 2, cy = 62 + R, S = semis(N, 18, cy + R + 88, w - 36, h - cy - R - 118, 86), hit = tombe(N, S.c), T = hit[N - 1], come = out((t - .2) / .4), f = t - T - .25;
    g.globalAlpha = 1; g.fillStyle = s.getPropertyValue('--menu').trim(); g.fillRect(0, 0, w, h);
    let v = 0; hit.forEach(x => { v += out((t - x) / .3); });
    // Le cadran : au moins soixante crans, toujours un nombre entier par lieu.
    const M = N * Math.max(1, Math.ceil(60 / N)), plein = v / N * M; g.save(); g.translate(cx, cy); g.strokeStyle = ink; g.lineCap = 'butt'; g.lineWidth = Math.min(TAU * R / M * .5, 3);
    const crans = [new Path2D(), new Path2D()]; // éteints, allumés : deux traits en tout, quel que soit leur nombre
    for (let j = 0; j < M; j++) {
      const a = j / M * TAU, on = clamp(plein - j), vif = on * Math.max(0, 1 - Math.abs(plein - j - 1) / 5) * (f < 0 ? 1 : 0), onde = f > .15 ? Math.max(0, Math.sin((f - .15) * 5 - a)) ** 8 : 0, r0 = R * (.88 - .1 * vif), r1 = R * (.9 + .08 * on + .05 * vif + .07 * onde);
      const p = on > 0 && on < 1 ? new Path2D() : crans[on]; p.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0); p.lineTo(Math.sin(a) * r1, -Math.cos(a) * r1); if (on > 0 && on < 1) { g.globalAlpha = come * mix(.3, 1, on); g.stroke(p); }
    }
    crans.forEach((p, on) => { g.globalAlpha = come * (on || .3); g.stroke(p); });
    // Le compte défile au milieu.
    const big = R * (N > 99 ? .74 : .96), lo = Math.floor(v + 1e-6), e = v - lo, a = String(lo), b = String(Math.min(N, lo + 1)), L = Math.max(a.length, e < .001 ? 0 : b.length);
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `800 ${big}px ${SYS}`; const cell = g.measureText('0').width * .96;
    g.beginPath(); g.rect(-R * .8, -big * .5, R * 1.6, big); g.save(); g.clip(); g.globalAlpha = come;
    for (let i = 0; i < L; i++) { const p = a[a.length - L + i] || '', q = b[b.length - L + i] || '', x = (i - (L - 1) / 2) * cell, y = big * .36; if (p === q || e < .001) g.fillText(p, x, y); else { g.fillText(p, x, y - e * big); g.fillText(q, x, y + (1 - e) * big); } }
    g.restore();
    if (f > 0) { // le rond rouge couvre le nombre, la coche se trace
      const k = clamp(f / .34), z = R * .8 * (1 - 2 ** (-9 * k) * Math.cos(k * 7)) * (1 + .03 * Math.sin(clamp((f - .5) / .3) * Math.PI)); g.globalAlpha = 1; g.fillStyle = rond; g.beginPath(); g.arc(0, 0, Math.max(0, z), 0, TAU); g.fill();
      [0, .22].forEach(d => { const q = clamp((f - d) / .8); if (q > 0 && q < 1) { g.globalAlpha = (1 - q) * .7; g.strokeStyle = ink; g.lineWidth = 3 * (1 - q) + .4; g.beginPath(); g.arc(0, 0, R * (1 + .75 * out(q)), 0, TAU); g.stroke(); } });
      const c = out((f - .16) / .4), P = [[-.42, .04], [-.13, .33], [.44, -.31]].map(p => p.map(n => n * R * .8)), u = clamp(c / .34), n = clamp((c - .34) / .66);
      if (c > 0) { g.globalAlpha = 1; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = trait; g.lineWidth = R * .15; g.beginPath(); g.moveTo(...P[0]); g.lineTo(mix(P[0][0], P[1][0], u), mix(P[0][1], P[1][1], u)); if (n) g.lineTo(mix(P[1][0], P[2][0], n), mix(P[1][1], P[2][1], n)); g.stroke(); }
    }
    g.restore();
    const y = cy + R + 44; g.globalAlpha = come; g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    titre(g, o.titre, cx, y, w - 40, 34, n => `700 ${n}px ${SYS}`); titre(g, o.sous, cx, y + 28, w - 40, 17, n => `400 ${n}px ${SYS}`);
    // Les lieux : chacun arrive avec un cercle qui s'ouvre, puis ils saluent à tour de rôle.
    const E = S.s * .56, saut = i => f > .5 ? Math.max(0, Math.sin((f - .5) * 4.4 - i / N * 5)) ** 10 : 0, place = (c, i) => emoji(c, o.trio[i].emoji, ...S.at(i), E), B = rangs(g, o, w, h, S, hit, t, place);
    if (B) { // une longue liste : par rangées, qui saluent ensemble
      if (f > .5) B.chacune(g, l => B.rangee(g, l, -(Math.max(0, Math.sin((f - .5) * 4.4 - l / B.l * 5)) ** 10) * S.s * .2));
      else B.montre(g, .4, (l, s, m) => { const k = clamp(s / .36), z = 1 - .45 * 2 ** (-8 * k) * Math.cos(k * 8); g.globalAlpha = clamp(s / .1); g.translate(cx, m); g.scale(z, z); g.translate(-cx, -m); B.rangee(g, l); });
      return;
    }
    const C = pose(o, w, h, hit, t, .6, place, f > .5);
    if (C) g.drawImage(C.c, 0, 0, w, h);
    for (let i = C ? C.n : 0; i < N; i++) { const q = t - hit[i]; if (q < 0) break; const [x, m] = S.at(i), k = clamp(q / .36), z = 1 - 2 ** (-8 * k) * Math.cos(k * 8); emoji(g, o.trio[i].emoji, x, m - saut(i) * S.s * .16, E * z, 1); const r = clamp(q / .5); if (r < 1) { g.globalAlpha = 1 - r; g.strokeStyle = ink; g.lineWidth = Math.max(.8, S.s * .03); g.beginPath(); g.arc(x, m, S.s * (.3 + .24 * out(r)), 0, TAU); g.stroke(); g.globalAlpha = 1; } }
    g.globalAlpha = 1;
  }
  // Grand titre d'iPhone : il monte avec la liste, et son nom se pose dans la barre.
  document.addEventListener('scroll', e => {
    const c = e.target;
    if (document.body.dataset.skin !== 'chiffre' || !c.classList || !c.classList.contains('corps')) return;
    const t = c.previousElementSibling, y = Math.min(80, c.scrollTop);
    t.style.setProperty('--y', y + 'px'); t.style.setProperty('--vu', Math.max(0, 1 - Math.max(0, y) / 20)); t.classList.toggle('colle', y > 20);
  }, true);
  return { make, turn, fin, grande };
})();
