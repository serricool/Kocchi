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
    const s = getComputedStyle(document.body), ink = s.getPropertyValue('--menuink').trim(), HIT = Fete.coups(o.trio.length), short = h < 740, top = (short ? 138 : 196) + o.plus, H = (h - top - (short ? 10 : 30)) / o.trio.length, big = short ? 58 : 84;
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
      const u = a[a.length - L + i] || '', v = b[b.length - L + i] || '', x = 26 + i * cell, put = (c, y) => c && g.fillText(c, x + (cell - g.measureText(c).width) / 2, y);
      if (u === v || f < .001) put(u, base); else { put(u, base - f * big); put(v, base + (1 - f) * big); }
    }
    g.restore();
    g.globalAlpha = come; g.font = `600 ${short ? 18 : 21}px ${SYS}`; g.fillStyle = ink; g.fillText(`/ ${o.total}`, 26 + L * cell + 10, base);
    o.trio.forEach((p, i) => {
      const y = top + H * i, q = t - HIT[i], see = out((t - .28 - i * .06) / .3), m = y + H / 2;
      g.globalAlpha = see; g.fillStyle = ink; g.fillRect(28, y, (w - 56) * out((t - .3 - i * .08) / .5), 1);
      let size = 26, lines;
      do { g.font = `800 ${size}px ${SYS}`; lines = wrap(g, p.name, w - 176); } while ((lines.length > 2 || lines.some(l => g.measureText(l).width > w - 176)) && --size > 13);
      const tall = 46 + lines.length * size * 1.12 + (p.desc ? 22 : 0), y0 = m - tall / 2;
      emoji(g, p.emoji, 46, y0 + 18, 36, see);
      g.globalAlpha = see; g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `800 ${size}px ${SYS}`;
      lines.forEach((l, j) => g.fillText(l, 28, y0 + 46 + (j + .82) * size * 1.12));
      if (p.desc) { g.font = `400 17px ${SYS}`; g.fillText(p.desc, 28, y0 + 46 + lines.length * size * 1.12 + 17); }
      const cx = w - 76, R = short ? 38 : 46;
      g.save(); g.translate(cx, m); g.lineCap = g.lineJoin = 'round';
      // En attente : un cercle gradué, le même que celui de la flèche.
      g.globalAlpha = see * .38 * (1 - clamp(q / .2)); g.strokeStyle = ink; g.lineWidth = 1.6;
      for (let j = 0; j < 60; j++) { const r = j * TAU / 60; g.beginPath(); g.moveTo(Math.sin(r) * (R - 4), Math.cos(r) * (R - 4)); g.lineTo(Math.sin(r) * R, Math.cos(r) * R); g.stroke(); }
      if (q > -.1) {
        const k = clamp((q + .1) / .26), z = k < 1 ? 1 - Math.pow(2, -8 * k) * Math.cos(k * 7) : 1;
        g.globalAlpha = 1; g.fillStyle = '#d61208'; g.beginPath(); g.arc(0, 0, R * z, 0, TAU); g.fill();
        const e = clamp(q / .5); if (e > 0 && e < 1) { g.globalAlpha = 1 - e; g.strokeStyle = '#d61208'; g.lineWidth = 3 * (1 - e) + .5; g.beginPath(); g.arc(0, 0, R + 22 * out(e), 0, TAU); g.stroke(); }
        const c = out((q - .02) / .3), P = [[-20, 2], [-6, 16], [21, -15]].map(v => v.map(x => x * R / 50)), l1 = 19.8, l2 = 41.1, d = c * (l1 + l2);
        if (c > 0) {
          g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = R * .23; g.beginPath(); g.moveTo(...P[0]);
          const u = clamp(d / l1), v = clamp((d - l1) / l2);
          g.lineTo(mix(P[0][0], P[1][0], u), mix(P[0][1], P[1][1], u)); if (v > 0) g.lineTo(mix(P[1][0], P[2][0], v), mix(P[1][1], P[2][1], v)); g.stroke();
        }
      }
      g.restore();
    });
    g.globalAlpha = 1;
  }
  return { make, turn, fin };
})();
