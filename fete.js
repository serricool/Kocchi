/* Trois lieux terminés : le carnet de tampons plein écran, puis les trois suivants. */
const Fete = (() => {
  const NAVY = '#07263f', RED = '#d61208', ICE = '#cbe9f5';
  const FONT = '-apple-system, system-ui, sans-serif', TAU = Math.PI * 2;
  const clamp = x => Math.max(0, Math.min(1, x)), out = x => 1 - (1 - clamp(x)) ** 3, inn = x => clamp(x) ** 3;
  const mix = (a, b, x) => a + (b - a) * x;
  // Hasard fixe : la fête est la même à chaque fois.
  const dice = seed => () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646;

  function emoji(g, e, x, y, size, a = 1) {
    if (size <= 0) return;
    g.globalAlpha = a;
    g.fillStyle = '#000';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `${size}px ${FONT}`;
    g.fillText(e, x, y);
    g.globalAlpha = 1;
  }

  // Carnet de tampons : 済, « fait », sur chacun des trois lieux.
  const spots = (() => { const r = dice(41); return Array.from({ length: 26 }, () => [r() * TAU, Math.sqrt(r()) * 52, .6 + r() * 1.7]); })();
  const drops = Array.from({ length: 9 }, (_, i) => [i / 9 * TAU + .3, 66 + (i * 37 % 24), 2 + i % 3]);
  function wrap(g, text, max) {
    const lines = [''];
    text.split(' ').forEach(m => { const l = lines.at(-1); if (l && g.measureText(l + ' ' + m).width > max) lines.push(m); else lines[lines.length - 1] = l ? l + ' ' + m : m; });
    return lines;
  }
  function stamps(g, w, h, t, o) {
    const hit = [.75, 1.25, 1.75];
    g.globalAlpha = out(t / .3);
    g.fillStyle = ICE;
    g.fillRect(0, 0, w, h);
    const top = 100, H = (h - top - 34) / 3;
    const n = hit.filter(x => t >= x).length;
    g.fillStyle = NAVY;
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.font = `700 19px ${FONT}`;
    g.globalAlpha = out((t - .28) / .3);
    g.fillText(`${o.score - 3 + n} / ${o.total}`, 28, 75);
    o.trio.forEach((p, i) => {
      const y = top + H * i, s = t - hit[i], shake = s > 0 ? Math.sin(s * 60) * 5 * (1 - clamp(s / .22)) : 0;
      g.globalAlpha = out((t - .28 - i * .06) / .3);
      g.fillStyle = NAVY;
      g.fillRect(0, y, w, .6);
      g.save();
      g.translate(0, y + H / 2 + shake);
      emoji(g, p.emoji, 48, -26, 38, g.globalAlpha);
      g.fillStyle = NAVY;
      g.textAlign = 'left';
      let size = 26, lines;
      do { g.font = `800 ${size}px ${FONT}`; lines = wrap(g, p.name, w - 186); } while ((lines.length > 2 || lines.some(l => g.measureText(l).width > w - 186)) && --size > 13);
      lines.forEach((l, j) => g.fillText(l, 28, 16 + j * size * 1.15));
      if (p.desc) { g.font = `400 17px ${FONT}`; g.fillText(p.desc, 28, 42 + (lines.length - 1) * size * 1.15); }
      g.restore();
      if (s < -.16) return;
      const k = inn((s + .16) / .16), z = mix(2.6, 1, k) * (s > 0 ? 1 - .06 * Math.sin(clamp(s / .18) * Math.PI) : 1);
      g.save();
      g.globalAlpha = k;
      g.translate(w - 86, y + H / 2);
      if (s > 0) {
        g.fillStyle = RED;
        g.globalAlpha = 1 - clamp((s - .1) / .5);
        drops.forEach(([q, r, d]) => { const R = 50 + (r - 40) * out(s / .3); g.beginPath(); g.arc(Math.cos(q) * R, Math.sin(q) * R, d, 0, TAU); g.fill(); });
        g.globalAlpha = 1;
      }
      g.rotate([-.21, .14, -.1][i]);
      g.scale(z, z);
      g.strokeStyle = g.fillStyle = RED;
      g.lineWidth = 6;
      g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.stroke();
      g.lineWidth = 1.6;
      g.beginPath(); g.arc(0, 0, 45, 0, TAU); g.stroke();
      g.textAlign = 'center';
      g.font = `800 58px 'Hiragino Sans', 'Hiragino Kaku Gothic ProN', ${FONT}`;
      g.fillText('済', 0, 3);
      g.fillStyle = ICE;
      spots.forEach(([q, r, d]) => { g.beginPath(); g.arc(Math.cos(q + i) * r, Math.sin(q + i) * r, d, 0, TAU); g.fill(); });
      g.restore();
    });
    g.globalAlpha = 1;
  }

  const LONG = 3.1;
  // `under` change l'écran, caché derrière les tampons ; un toucher passe la suite.
  function run(o, under) {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.className = 'fete';
    c.setAttribute('aria-hidden', 'true');
    document.body.append(c);
    const w = c.clientWidth, h = c.clientHeight, z = Math.min(3, devicePixelRatio);
    c.width = w * z;
    c.height = h * z;
    g.scale(z, z);
    return new Promise(done => {
      let start = null, end = LONG, ready = false;
      c.addEventListener('pointerdown', () => { if (ready) end = Math.min(end, (performance.now() - start) / 1000); });
      const step = now => {
        if (start === null) start = now;
        const t = (now - start) / 1000;
        if (!ready && t > .45) { ready = true; under(); }
        g.clearRect(0, 0, w, h);
        stamps(g, w, h, t, o);
        // Sortie : tout s'efface dans un blanc chaud, puis les trois lieux suivants apparaissent.
        const off = clamp((t - end) / .75);
        g.fillStyle = '#fff4e6';
        if (off) { g.globalAlpha = out(off / .45); g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
        c.style.opacity = 1 - clamp((off - .45) / .55);
        if (off < 1) return requestAnimationFrame(step);
        c.remove();
        done();
      };
      requestAnimationFrame(step);
    });
  }
  return { run };
})();
