/* © 2026 Léo Fournier - serricool. All rights reserved. */
/* La boussole de la première page : la flèche cherche, et les graduations qu'elle désigne se lèvent puis redescendent derrière elle. */
const Boussole = (() => {
  const NS = 'http://www.w3.org/2000/svg', N = 72, STEP = 360 / N, TURN = 9000;
  const S = (tag, props) => { const n = document.createElementNS(NS, tag); for (const k in props) n.setAttribute(k, props[k]); return n; };
  const ease = x => x * x * x * (x * (x * 6 - 15) + 10);
  // Où regarde la flèche : [instant, angle], avec une pause à chaque direction trouvée.
  const PATH = [[0, -38], [.1, -38], [.27, 52], [.4, 52], [.53, 18], [.66, 18], [.86, -38], [1, -38]];
  const aim = t => { let i = 1; while (PATH[i][0] < t) i++; const [a, x] = PATH[i - 1], [b, y] = PATH[i]; return x + (y - x) * ease((t - a) / (b - a)); };
  const rgb = s => s.match(/[\d.]+/g).slice(0, 3).map(Number);
  function make() {
    const box = document.createElement('div'), s = S('svg', { viewBox: '-106 -106 212 212' }), ticks = [];
    box.className = 'boussole';
    for (let i = 0; i < N; i++) { const p = S('path', { transform: `rotate(${i * STEP})` }); ticks.push({ p, v: 0, was: -1 }); s.append(p); }
    const needle = S('path', { class: 'aiguille', d: 'M0 -46 38 44 0 24 -38 44Z' });
    s.append(needle);
    box.append(s);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let t0 = null, last = 0, wait = 60, base, lit;
    const frame = now => {
      // Pas encore à l'écran : on attend un peu. Plus à l'écran : c'est fini.
      if (!box.isConnected) { if (t0 === null && wait--) requestAnimationFrame(frame); return; }
      if (t0 !== null && !box.getClientRects().length) return; // cachée : inutile de tourner, l'écran en refera une
      if (t0 === null) {
        t0 = last = now;
        const css = getComputedStyle(box); base = rgb(css.color);
        const probe = document.createElement('i'); probe.style.color = 'var(--accent)'; box.append(probe); lit = rgb(getComputedStyle(probe).color); probe.remove();
      }
      const dt = Math.min(60, now - last), a = aim(((now - t0) % TURN) / TURN), first = now === t0;
      last = now;
      needle.setAttribute('transform', `rotate(${a.toFixed(2)})`);
      ticks.forEach((k, i) => {
        const off = Math.abs(((i * STEP - a + 180) % 360 + 360) % 360 - 180), goal = off < 30 ? Math.cos(off / 30 * Math.PI / 2) ** 2 : 0;
        // Un trait se lève aussitôt et redescend plus lentement, comme une herbe après le vent.
        k.v = first ? goal : k.v + (goal - k.v) * (1 - Math.exp(-dt / (goal > k.v ? 35 : 190)));
        const v = Math.round(k.v * 200) / 200;
        if (v === k.was) return;
        k.was = v;
        const c = Math.min(1, v * 2.2);
        k.p.setAttribute('d', `M0 ${-84 - v * 3}V${(-90 - v * 15).toFixed(2)}`);
        k.p.style.stroke = `rgba(${base.map((x, j) => Math.round(x + (lit[j] - x) * c)).join()},${(.42 + .58 * c).toFixed(2)})`;
        k.p.style.strokeWidth = (1.7 + v * 1.6).toFixed(2);
      });
      if (!calm) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return box;
  }
  return { make };
})();
