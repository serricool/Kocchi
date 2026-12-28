/* © 2026 Léo Fournier. All rights reserved. */
/* Petits sons fabriqués par l'appli : aucun fichier, aucune licence, marche hors connexion. Un jeu de sons par style. */
const Son = (() => {
  let ctx = null, bus = null;
  const PENTA = [0, 2, 5, 7, 9, 12, 14, 17, 19, 21, 24], hz = n => 440 * 2 ** (n / 12);
  const env = (c, out, t, peak, a, d) => { const g = c.createGain(); g.gain.value = 0; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(out); return g; };
  const osc = (c, out, t, type, f0, f1, peak, a, d) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + a + d); o.connect(env(c, out, t, peak, a, d)); o.start(t); o.stop(t + a + d + .02); return o; };
  const low = (c, out, t, f0, f1, d, q = .7) => { const w = c.createBiquadFilter(); w.type = 'lowpass'; w.Q.value = q; w.frequency.setValueAtTime(f0, t); w.frequency.exponentialRampToValueAtTime(f1, t + d); w.connect(out); return w; };
  let hiss = null;
  // `f` peut être un trajet [départ, arrivée] : souffle, scratch, cymbale.
  const noise = (c, out, t, type, f, q, peak, d, a = .001) => {
    if (!hiss || hiss.sampleRate !== c.sampleRate) { hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); const b = hiss.getChannelData(0); let s = 9; for (let i = 0; i < b.length; i++) b[i] = ((s = s * 16807 % 2147483647) / 1073741823.5) - 1; }
    const n = c.createBufferSource(), w = c.createBiquadFilter(), [f0, f1] = Array.isArray(f) ? f : [f, f]; n.buffer = hiss; n.loop = true; w.type = type; w.frequency.setValueAtTime(f0, t); if (f1 !== f0) w.frequency.exponentialRampToValueAtTime(f1, t + a + d); w.Q.value = q; n.connect(w); w.connect(env(c, out, t, peak, a, d)); n.start(t); n.stop(t + a + d + .03);
  };
  // Corde pincée façon koto : un souffle court qui tourne en rond et s'éteint.
  const strings = {};
  const koto = (c, out, t, n, peak) => {
    const key = n + '/' + c.sampleRate, f = hz(n);
    if (!strings[key]) { const P = c.sampleRate / f, N = Math.floor(P), len = Math.floor(c.sampleRate * 1.5), buf = c.createBuffer(1, len, c.sampleRate), b = buf.getChannelData(0); let s = 77 + (n + 40) * 13; for (let i = 0; i < N; i++) b[i] = ((s = (s * 16807) % 2147483647) / 1073741823.5) - 1; const mean = b.slice(0, N).reduce((x, y) => x + y, 0) / N; for (let i = 0; i < N; i++) b[i] -= mean; for (let i = N + 1; i < len; i++) b[i] = .996 * (.62 * b[i - N] + .38 * b[i - N - 1]); strings[key] = buf; buf.tune = (N + .38) / P; }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = strings[key]; s.playbackRate.value = strings[key].tune; // la boucle a un nombre entier de points : on corrige la justesse
    g.gain.value = 0; g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(.0001, t + 1.4); s.connect(g); g.connect(out); s.start(t);
  };
  const wood = (c, o, t, f, p) => { osc(c, o, t, 'sine', f, f * .97, p, .001, .07); osc(c, o, t, 'sine', f * 2.42, f * 2.4, p * .45, .001, .035); noise(c, o, t, 'bandpass', f * 2, 1.2, p * .5, .012); };
  const bell = (c, o, t, f, p, d = 1.5) => [[1, 1], [2.76, .5], [5.4, .22], [8.9, .08]].forEach(([k, a], i) => osc(c, o, t, 'sine', f * k, f * k, p * a, .002, d / (1 + i * .8)));
  const drum = (c, o, t, p, f = 170) => { osc(c, o, t, 'sine', f, f * .34, p, .002, .32); osc(c, o, t, 'triangle', f * 1.9, f * .53, p * .35, .001, .08); noise(c, o, t, 'lowpass', 900, .6, p * .5, .05); };
  const chip = (c, o, t, n, p, d, type = 'square') => osc(c, o, t, type, hz(n), hz(n), p, .002, d);
  const soft = (c, o, t, n, p, d = .4) => { osc(c, o, t, 'sine', hz(n), hz(n), p, .003, d); osc(c, o, t, 'sine', hz(n) * 4, hz(n) * 4, p * .18, .002, d * .25); };
  const drop = (c, o, t, f0, f1, p, d = .07) => osc(c, o, t, 'sine', f0, f1, p, .003, d); // bulle
  const clap = (c, o, t, p) => [0, .012, .024].forEach((s, i) => noise(c, o, t + s, 'bandpass', 1500, 1.1, p, i === 2 ? .12 : .012));
  const brass = (c, o, t, ns, p, d) => { const w = low(c, o, t, 3800, 900, d, 2); ns.forEach(n => { osc(c, w, t, 'sawtooth', hz(n), hz(n), p, .012, d); osc(c, w, t, 'sawtooth', hz(n) * 1.006, hz(n) * 1.006, p * .7, .012, d); }); };
  const kick = (c, o, t, p) => { osc(c, o, t, 'sine', 150, 45, p, .002, .22); noise(c, o, t, 'lowpass', 1800, .7, p * .3, .012); };
  const snare = (c, o, t, p) => { osc(c, o, t, 'triangle', 240, 150, p * .6, .001, .09); noise(c, o, t, 'highpass', 1500, .6, p * .7, .13); };
  const hat = (c, o, t, p, d = .035) => noise(c, o, t, 'highpass', 7500, .8, p, d);
  const swish = (c, o, t, p, up = true, d = .13) => noise(c, o, t, 'bandpass', up ? [600, 4200] : [3600, 500], 1.4, p, d, .03);
  // 808 : une attaque sèche, puis une basse qui glisse ; un peu de saturation pour l'entendre sur un petit haut-parleur.
  const sub = (c, o, t, n, p, d) => { const f = hz(n); osc(c, o, t, 'sine', f * 3, f, p, .002, .09); osc(c, o, t + .02, 'sine', f, f * .97, p, .01, d); osc(c, o, t + .02, 'triangle', f * 2, f * 1.94, p * .5, .01, d * .8); osc(c, o, t + .02, 'sine', f * 4, f * 3.9, p * .22, .01, d * .5); };
  const air = (c, o, t, n, p, d) => { const w = low(c, o, t, 5200, 900, d, 1.2); [-1, 1].forEach(k => osc(c, w, t, 'sawtooth', hz(n) * (1 + k * .004), hz(n) * (1 + k * .004), p * .4, .012, d)); osc(c, o, t, 'sine', hz(n), hz(n), p, .008, d); osc(c, o, t + .16, 'sine', hz(n), hz(n), p * .3, .01, d * .7); };
  // Échos : le même son, de moins en moins fort.
  const echo = (f, t, gap, n = 3) => { for (let i = 0; i < n; i++) f(t + i * gap, .42 ** i); };
  const ball = (c, o, t, p) => { osc(c, o, t, 'sine', 210, 78, p, .002, .11); osc(c, o, t, 'triangle', 520, 240, p * .3, .001, .035); noise(c, o, t, 'lowpass', 2200, .7, p * .6, .025); };
// Sifflet d'arbitre : la bille fait trembler la note 45 fois par seconde, sommets ronds et creux secs. Trajet relevé sur un vrai enregistrement
  // (SpliceSound, domaine public CC0, voir FONT-LICENSES.txt), puis entièrement refabriqué ici.
  const whistle = (c, o, t, p, d) => {
    const dt = .002, n = Math.ceil(d / dt), f = new Float32Array(n), v = new Float32Array(n); let q = 7, ph = 0, per = .022;
    const r = () => (q = q * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const s = i * dt, open = Math.min(1, s / .02), deep = Math.min(1, s / .1), end = Math.min(1, (d - s) / .015);
      ph += dt / per; if (ph >= 1) { ph -= 1; per = .02 + r() * .006; }
      const top = Math.abs(Math.sin(Math.PI * ph)) ** .55;
      f[i] = 2330 + 310 * open + deep * (20 + 275 * top); v[i] = Math.max(.0001, p * Math.min(1, s / .03) * end * (.84 + .16 * top));
    }
    const g = c.createGain(); g.gain.value = 0; g.gain.setValueCurveAtTime(v, t, d); g.connect(o);
    [[1, 1], [2.05, .056], [3.06, .035]].forEach(([k, a]) => { const x = c.createOscillator(), h = c.createGain(); x.type = 'sine'; h.gain.value = a; x.frequency.setValueCurveAtTime(f.map(y => y * k), t, d); x.connect(h); h.connect(g); x.start(t); x.stop(t + d); });
    noise(c, o, t, 'bandpass', 2800, 2, p * .1, d, .02); // le souffle dans le sifflet
    [2520, 2760, 2930].forEach(y => osc(c, o, t + d - .02, 'sine', y, y * .995, p * .035, .02, .55)); noise(c, o, t + d - .02, 'bandpass', 2750, 5, p * .16, .5, .02); // l'écho du stade
  };
  // Les tambours du virage : une peau de grosse caisse (ses vraies résonances), la mailloche, plusieurs bras un peu décalés, et l'écho du stade.
  // k : 0 = petit coup, 1 = grosse caisse, 2 = tambour plus haut et plus sec.
  const tribune = (c, o, t, k, p) => {
    const f = [92, 74, 138][k], d = [.2, .5, .3][k], coup = (s, q) => {
      [[1, 1, 1], [1.59, .62, .7], [2.14, .42, .5], [2.65, .26, .36], [3.16, .16, .28]].forEach(([m, a, e]) => osc(c, o, s, 'sine', f * m * 1.22, f * m, .34 * a * q, .002, d * e));
      noise(c, o, s, 'bandpass', [k === 2 ? 1500 : 900, k === 2 ? 700 : 320], .9, .34 * q, .055); noise(c, o, s, 'lowpass', 380, .7, .22 * q, .12);
    };
    [[0, 1], [.011, .55], [.024, .4]].forEach(([s, q]) => coup(t + s, p * q)); [[.19, .13], [.36, .06]].forEach(([s, q]) => coup(t + s, p * q));
  };
  // La tribune : du souffle passé dans deux voyelles qui montent, puis retombent.
  const crowd = (c, o, t, p, d) => { [[430, 620, 2.2, 1], [850, 1250, 2.6, .7], [2300, 2700, 1.6, .25]].forEach(([a, b, q, k]) => noise(c, o, t, 'bandpass', [a, b], q, p * k, d * .75, d * .25)); };
  const KITS = {
    chiffre: { // sobre : quelques notes rondes
      tap: (c, o, t) => soft(c, o, t, 12, .1, .06),
      pick: (c, o, t) => [7, 12].forEach((n, i) => soft(c, o, t + i * .08, n, .16, .22)),
      back: (c, o, t) => [12, 7].forEach((n, i) => soft(c, o, t + i * .08, n, .13, .18)),
      arrive: (c, o, t) => [12, 16, 19].forEach((n, i) => soft(c, o, t + i * .12, n, .18, .7)),
      done: (c, o, t) => [12, 19].forEach((n, i) => soft(c, o, t + i * .11, n, .2, .6)),
      stamp: (c, o, t, i) => { drum(c, o, t, .4, 140); soft(c, o, t + .03, [7, 12, 16][i], .14, .4); },
      grande: (c, o, t) => { // une montée claire, trois accords ronds, la dernière note qui brille
        const B = .15, m = [[0, 7], [1, 12], [2, 16], [3, 19], [5, 17], [6, 16], [7, 14], [8, 16], [10, 12], [11, 14], [12, 19], [14, 17], [15, 16], [16, 24]];
        m.forEach(([s, n]) => soft(c, o, t + s * B, n, .17, s === 16 ? 1.5 : .42)); [[0, [0, 4, 7]], [4, [5, 9, 12]], [8, [-3, 0, 4]], [12, [7, 11, 14]], [16, [0, 7, 12, 16]]].forEach(([s, l]) => l.forEach(n => soft(c, o, t + s * B, n, .075, s === 16 ? 1.6 : .7)));
        [[0, -24], [4, -19], [8, -27], [12, -17], [16, -24]].forEach(([s, n]) => { osc(c, o, t + s * B, 'sine', hz(n), hz(n), .24, .01, s === 16 ? 1.2 : .5); drum(c, o, t + s * B, .22, 140); }); [17, 18, 19].forEach((s, i) => soft(c, o, t + s * B, [28, 31, 36][i], .07, 1));
      },
      party: (c, o, t) => [[0, 12], [.12, 16], [.24, 19], [.36, 24]].forEach(([s, n], i) => { soft(c, o, t + s, n, .17, i === 3 ? 1.3 : .5); if (i === 3) [0, 7, 16].forEach(k => soft(c, o, t + s, k, .1, 1.3)); })
    },
    pixel: { // console 8 bits
      tap: (c, o, t) => chip(c, o, t, 12, .126, .045),
      pick: (c, o, t) => [7, 12, 19].forEach((n, i) => chip(c, o, t + i * .06, n, .144, .08)),
      back: (c, o, t) => [12, 5].forEach((n, i) => chip(c, o, t + i * .06, n, .126, .07)),
      arrive: (c, o, t) => [12, 16, 19, 24].forEach((n, i) => chip(c, o, t + i * .08, n, .144, i === 3 ? .3 : .09)),
      done: (c, o, t) => { chip(c, o, t, 14, .162, .08); chip(c, o, t + .085, 19, .162, .34); },
      stamp: (c, o, t, i) => { osc(c, o, t, 'square', 260, 55, .3, .001, .11); noise(c, o, t, 'lowpass', 2600, .5, .32, .09); [12, 16, 19].slice(0, i + 1).forEach((n, j) => chip(c, o, t + .06 + j * .05, n, .108, .08)); },
      grande: (c, o, t) => { // niveau terminé : mélodie, basse en triangle, batterie de bruit
        const B = .1, m = [[0, 12, 2], [2, 16, 1], [3, 19, 3], [6, 17, 1], [7, 21, 3], [10, 24, 2], [12, 23, 1], [13, 19, 1], [14, 21, 1], [15, 23, 1], [16, 24, 4], [20, 19, 1], [21, 24, 1], [22, 28, 8]];
        m.forEach(([s, n, d]) => { chip(c, o, t + s * B, n, .14, d * B * .85); chip(c, o, t + s * B + .012, n - (s > 15 ? 5 : 8), .05, d * B * .7); });
        [[0, -12], [2, -5], [4, -12], [6, -7], [8, 0], [10, -7], [12, -5], [14, 2], [16, -12], [18, -5], [20, -12], [22, -12]].forEach(([s, n]) => chip(c, o, t + s * B, n, .2, s === 22 ? .7 : .15, 'triangle'));
        for (let i = 0; i < 24; i += 2) noise(c, o, t + i * B, i % 4 ? 'highpass' : 'lowpass', i % 4 ? 4500 : 700, .7, i % 4 ? .09 : .3, .05); for (let i = 0; i < 9; i++) chip(c, o, t + 2.3 + i * .06, [24, 28, 31, 36][i % 4], .05, .05);
      },
      party: (c, o, t) => { [[0, 12], [.1, 12], [.2, 12], [.3, 19], [.48, 16], [.6, 19], [.72, 24]].forEach(([s, n], i) => { chip(c, o, t + s, n, .162, i === 6 ? .55 : .11); chip(c, o, t + s, n - 12, .180, i === 6 ? .5 : .11, 'triangle'); }); }
    },
    manga: { // souffles, impacts, cœur qui bat
      tap: (c, o, t) => { noise(c, o, t, 'bandpass', [2400, 5200], 1.5, .2, .05); wood(c, o, t, 1300, .05); },
      pick: (c, o, t) => { swish(c, o, t, .34); drum(c, o, t + .13, .34, 200); },
      back: (c, o, t) => swish(c, o, t, .3, false, .16),
      arrive: (c, o, t) => { [0, .17, .55, .72].forEach((s, i) => drum(c, o, t + s, i % 2 ? .3 : .42, 105)); [24, 31, 36].forEach((n, i) => bell(c, o, t + .95 + i * .06, hz(n), .05, .7)); },
      done: (c, o, t) => { swish(c, o, t, .32, true, .1); drum(c, o, t + .13, .55, 150); koto(c, o, t + .14, -12, .26); koto(c, o, t + .14, -5, .22); koto(c, o, t + .24, 7, .24); },
      stamp: (c, o, t, i) => { drum(c, o, t, .52 + i * .06, 130 + i * 18); noise(c, o, t, 'bandpass', 1100, .8, .3, .1); if (i === 2) [31, 36, 43].forEach((n, j) => bell(c, o, t + .1 + j * .05, hz(n), .035, .6)); },
      grande: (c, o, t) => { // le titre frappe, les tambours repartent, tout s'arrête sur un dernier coup
        drum(c, o, t, .75, 105); drum(c, o, t + .02, .5, 70); noise(c, o, t, 'highpass', [9000, 3000], .7, .2, 1.1); [-24, -12, -5, 0, 7].forEach((n, i) => koto(c, o, t + i * .02, n, .2));
        [[.62, .3], [.8, .22], [.89, .26], [1.07, .4], [1.34, .3], [1.52, .22], [1.61, .26], [1.79, .42]].forEach(([s, p]) => drum(c, o, t + s, p, p > .35 ? 110 : 165)); for (let i = 0; i < 12; i++) drum(c, o, t + 2.04 + i * .055, .1 + i * .022, 150 + i * 3);
        [[.62, 0], [.8, 3], [1.07, 7], [1.34, 5], [1.52, 3], [1.79, 10], [2.06, 12], [2.24, 10], [2.42, 7]].forEach(([s, n]) => koto(c, o, t + s, n, .2)); swish(c, o, t + 2.5, .3, true, .16);
        drum(c, o, t + 2.76, .8, 100); noise(c, o, t + 2.76, 'highpass', [9500, 3500], .7, .2, 1.2); [-12, 0, 7, 12, 19].forEach((n, i) => koto(c, o, t + 2.76 + i * .02, n, .19)); [31, 36, 43].forEach((n, i) => bell(c, o, t + 3 + i * .07, hz(n), .035, .9));
      },
      party: (c, o, t) => { [0, .12, .22, .3, .37, .43, .48].forEach((s, i) => drum(c, o, t + s, .16 + i * .05, 150)); drum(c, o, t + .62, .62, 125); noise(c, o, t + .62, 'highpass', [9000, 4000], .7, .16, .9); [-12, -5, 0, 7, 12].forEach((n, i) => koto(c, o, t + .62 + i * .018, n, .17)); }
    },
    lahaut: { // trap planante, 125 à la minute : nappes, notes en écho, basse 808 qui glisse
      tap: (c, o, t) => { hat(c, o, t, .2, .02); air(c, o, t, 19, .05, .1); },
      pick: (c, o, t) => { sub(c, o, t, -29, .4, .3); echo((s, k) => air(c, o, s, 14, .1 * k, .3), t, .12); air(c, o, t + .06, 21, .08, .4); },
      back: (c, o, t) => { air(c, o, t, 21, .09, .2); echo((s, k) => air(c, o, s, 14, .09 * k, .25), t + .1, .12, 2); },
      arrive: (c, o, t) => { [-7, 2, 5, 9, 16].forEach(n => osc(c, low(c, o, t, 500, 3200, .9), t, 'sawtooth', hz(n), hz(n), .03, .5, 1.1)); sub(c, o, t + .48, -31, .5, .9); clap(c, o, t + .48, .1); echo((s, k) => air(c, o, s, 26, .1 * k, .5), t + .48, .18, 4); echo((s, k) => air(c, o, s, 21, .08 * k, .5), t + .6, .18, 3); },
      done: (c, o, t) => { sub(c, o, t, -24, .5, .22); sub(c, o, t + .24, -31, .5, .55); clap(c, o, t + .24, .2); [0, .06, .12, .16, .2].forEach((s, i) => hat(c, o, t + s, .05 + i * .02, .02)); echo((s, k) => { air(c, o, s, 14, .1 * k, .5); air(c, o, s, 21, .08 * k, .5); }, t + .24, .18); },
      stamp: (c, o, t, i) => { sub(c, o, t, [-31, -28, -24][i], .6, .36); clap(c, o, t, .16); echo((s, k) => air(c, o, s, [14, 17, 21][i], .1 * k, .3), t + .02, .12); },
      grande: (c, o, t) => { // huit temps à 125 : deux accords qui s'ouvrent, la 808, une phrase haute en écho
        const B = .48; [[0, [-7, 2, 5, 9]], [2, [-10, -3, 2, 7]], [4, [-5, 0, 7, 11]], [6, [-7, 2, 9, 14, 16]]].forEach(([b, l]) => l.forEach(n => air(c, o, t + b * B, n, .048, b === 6 ? 1.9 : 1.1)));
        [[0, -31, .5], [1.25, -31, .2], [1.5, -24, .25], [2, -34, .6], [3.5, -27, .2], [4, -29, .5], [5.25, -29, .2], [5.5, -22, .25], [6, -31, 1.5]].forEach(([b, n, d]) => sub(c, o, t + b * B, n, .5, d)); [1, 3, 5].forEach(b => clap(c, o, t + b * B, .22));
        for (let i = 0; i < 24; i++) hat(c, o, t + i * B / 4, i % 4 ? .045 : .09, .02); [3.75, 3.83, 3.91, 5.75, 5.8, 5.85, 5.9, 5.95].forEach(b => hat(c, o, t + b * B, .07, .015)); [[0, 21], [.75, 24], [1.5, 26], [2, 19], [3, 23], [3.5, 24], [4, 28], [4.75, 26], [5.5, 24], [6, 33]].forEach(([b, n]) => echo((s, k) => air(c, o, s, n, .085 * k, b === 6 ? 1 : .45), t + b * B, .18));
      },
      party: (c, o, t) => { [-7, 2, 5, 9].forEach(n => air(c, o, t, n, .05, 1.8)); [-5, 0, 7, 11].forEach(n => air(c, o, t + .96, n, .05, 1.6)); [[0, -31, .4], [.36, -31, .2], [.6, -24, .28], [.96, -29, 1]].forEach(([s, n, d]) => sub(c, o, t + s, n, .5, d)); [.48, 1.44].forEach(s => clap(c, o, t + s, .22)); for (let i = 0; i < 16; i++) hat(c, o, t + i * .12, i % 2 ? .05 : .1, .022); [.84, .87, .9].forEach(s => hat(c, o, t + s, .07, .015)); [[0, 21], [.24, 26], [.36, 24], [.72, 17], [.96, 19], [1.2, 23]].forEach(([s, n]) => echo((x, k) => air(c, o, x, n, .085 * k, .5), t + s, .18)); }
    },
    maillot: { // le terrain : frappe, filet, sifflet, tribune
      tap: (c, o, t) => ball(c, o, t, .22),
      pick: (c, o, t) => { ball(c, o, t, .5); noise(c, o, t + .13, 'bandpass', [5200, 2200], 1, .16, .14, .02); },
      back: (c, o, t) => { ball(c, o, t, .3); ball(c, o, t + .13, .18); },
      arrive: (c, o, t) => { whistle(c, o, t, .12, .16); whistle(c, o, t + .27, .13, .5); crowd(c, o, t + .35, .26, 1.4); },
      done: (c, o, t) => { ball(c, o, t, .6); noise(c, o, t + .12, 'bandpass', [6000, 1800], .9, .3, .22, .02); crowd(c, o, t + .16, .22, .7); },
      stamp: (c, o, t, i) => { ball(c, o, t, .7); noise(c, o, t + .02, 'highpass', 3000, .7, .16, .07); clap(c, o, t + .25, .14 + i * .05); if (i) clap(c, o, t + .375, .14 + i * .05); },
      grande: (c, o, t) => { // trois coups de sifflet, puis toute la tribune : tambours, mains, clameur
        whistle(c, o, t, .1, .13); whistle(c, o, t + .24, .1, .13); whistle(c, o, t + .48, .12, .62); crowd(c, o, t + .3, .2, 3.4); const B = 60 / 140, D = t + 1.02;
        [[0, 1, 1], [1, 0, .5], [1.5, 0, .5], [2, 1, 1], [2.5, 2, .7], [3, 1, 1], [4, 2, .8], [4.5, 2, .8], [5, 1, 1], [5.25, 0, .5], [5.5, 0, .6], [5.75, 0, .7], [6, 1, 1.25]].forEach(([i, k, p]) => tribune(c, o, D + i * B, k, p)); [1, 3, 4, 4.5, 6].forEach(i => { clap(c, o, D + i * B, .15); clap(c, o, D + i * B + .017, .1); }); crowd(c, o, D + 5.8 * B, .34, 1.7);
      },
      party: (c, o, t) => { // la tribune : rien que des tambours. Toum, tadoum tam toum, tadoum tam toum.
        const B = 60 / 132; crowd(c, o, t, .05, 4);
        [[0, 1, 1], [1.5, 0, .5], [2, 1, .85], [3, 2, .75], [4, 1, 1], [5.5, 0, .5], [6, 1, .85], [7, 2, .75], [8, 1, 1.15]].forEach(([i, k, p]) => tribune(c, o, t + i * B, k, p));
        crowd(c, o, t + 7.9 * B, .32, 1.4);
      }
    },
    estampe: { // bois, koto, cloche, tambour
      tap: (c, o, t) => wood(c, o, t, 980, .1),
      pick: (c, o, t) => { wood(c, o, t, 780, .16); wood(c, o, t + .09, 1040, .18); },
      back: (c, o, t) => { wood(c, o, t, 1040, .13); wood(c, o, t + .09, 780, .12); },
      arrive: (c, o, t) => { bell(c, o, t, 1318, .1, 1.6); bell(c, o, t + .16, 1760, .08, 1.8); },
      done: (c, o, t) => { koto(c, o, t, 0, .3); koto(c, o, t + .1, 7, .3); koto(c, o, t + .2, 12, .32); },
      stamp: (c, o, t, i) => { drum(c, o, t, .55); wood(c, o, t, 620 + i * 90, .16); koto(c, o, t + .05, [0, 5, 7][i], .2); },
      grande: (c, o, t) => { // la vague : une montée de koto, un air de cinq notes, tambour grave et cloche du temple
        PENTA.forEach((n, i) => koto(c, o, t + i * .05, n - 12, .1 + i * .008)); noise(c, o, t, 'lowpass', [400, 1900], .5, .09, .9, .5); drum(c, o, t + .56, .6, 120); bell(c, o, t + .56, 880, .06, 2.4);
        [[.56, 12], [.86, 9], [1.01, 7], [1.31, 5], [1.61, 7], [1.76, 9], [2.06, 14], [2.36, 12], [2.51, 9], [2.81, 12]].forEach(([s, n], i) => { koto(c, o, t + s, n, .22); if (i % 3 === 0) koto(c, o, t + s + .02, n - 12, .16); }); [[1.31, .3], [2.06, .36], [2.51, .2], [2.66, .26], [2.81, .62]].forEach(([s, p]) => drum(c, o, t + s, p, p > .5 ? 115 : 150)); [.86, 1.16, 1.61, 1.91, 2.36].forEach((s, i) => wood(c, o, t + s, 760 + (i % 2) * 180, .1));
        [-12, 0, 5].forEach((n, i) => koto(c, o, t + 2.81 + i * .03, n, .18)); bell(c, o, t + 2.84, 1760, .06, 2); noise(c, o, t + 2.7, 'lowpass', [1800, 380], .5, .08, 1.3, .3);
      },
      party: (c, o, t) => { PENTA.slice(0, 9).forEach((n, i) => koto(c, o, t + i * .055, n, .13)); drum(c, o, t + .55, .4); koto(c, o, t + .55, 12, .18); koto(c, o, t + .55, 0, .18); bell(c, o, t + .58, 1760, .07, 2); }
    }
  };
  Object.entries(Styles.each('kit')).forEach(([n, f]) => { KITS[n] = f({ PENTA, hz, env, osc, low, noise, koto, wood, bell, drum, chip, soft, drop, clap, brass, kick, snare, hat, swish, sub, air, echo, ball, crowd }); });
  const run = (c, out, kit, what, t, i) => { const g = c.createGain(); const v = (LEVEL[kit] || {})[what] || 1; g.gain.value = v[i || 0] || v; g.connect(out); KITS[kit][what](c, g, t, i); };
  // Réglage mesuré : le même geste a le même volume dans tous les styles.
  const LEVEL = {chiffre: {grande: 0.47, tap: 1.36, pick: 0.84, back: 0.89, arrive: 0.54, done: 0.71, party: 0.59, stamp: [0.67, 0.67, 0.66]}, pixel: {grande: 0.83, tap: 0.99, pick: 1.02, back: 1.04, arrive: 0.73, done: 0.92, party: 0.8, stamp: [1.14, 1.14, 1.14]}, manga: {grande: 0.36, tap: 1.36, pick: 0.38, back: 1.29, arrive: 0.5, done: 0.32, party: 0.41, stamp: [0.58, 0.48, 0.43]}, lahaut: {grande: 0.43, tap: 0.89, pick: 0.37, back: 0.95, arrive: 0.27, done: 0.4, party: 0.45, stamp: [0.53, 0.49, 0.41]}, maillot: {grande: 0.56, tap: 0.44, pick: 0.46, back: 0.59, arrive: 0.39, done: 0.58, party: 0.58, stamp: [0.66, 0.66, 0.66]}, estampe: {grande: 0.43, tap: 1.13, pick: 1.33, back: 1.48, arrive: 0.67, done: 1.07, party: 0.58, stamp: [0.48, 0.48, 0.48]}, hi8: {grande: 0.94, tap: 0.99, pick: 1.42, back: 1.34, arrive: 0.82, done: 1.48, party: 0.87, stamp: [1.26, 1.25, 1.23]}, cassette: {grande: 0.73, tap: 1.53, pick: 0.55, back: 1.48, arrive: 0.79, done: 1.22, party: 0.81, stamp: [0.72, 0.72, 0.72]}, neon: {grande: 0.5, tap: 1.37, pick: 0.89, back: 0.84, arrive: 0.86, done: 0.86, party: 0.62, stamp: [1.12, 1.12, 1.12]}, sud: {grande: 0.42, tap: 1.14, pick: 0.85, back: 1.1, arrive: 0.45, done: 0.56, party: 0.36, stamp: [0.72, 0.72, 0.72]}, piscine: {grande: 0.65, tap: 0.75, pick: 0.68, back: 0.87, arrive: 0.54, done: 0.65, party: 0.58, stamp: [0.67, 0.67, 0.67]}, compteur: {grande: 0.48, tap: 0.82, pick: 0.88, back: 1.69, arrive: 0.62, done: 0.9, party: 0.6, stamp: [1.01, 1.01, 1]}};
  function play(kit, what, wait = 0, i = 0) {
    if (!KITS[kit]) return;
    try {
      // « ambient » : la musique continue, et le bouton silencieux coupe les sons.
      if (navigator.audioSession) navigator.audioSession.type = 'ambient';
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (!bus) { bus = ctx.createGain(); bus.connect(ctx.destination); }
      const go = () => run(ctx, bus, kit, what, ctx.currentTime + .01 + wait, i);
      if (ctx.state === 'running') return go();
      // L'arrivée n'est pas un toucher : sans son prêt, on se tait plutôt que de sonner en retard.
      if (what !== 'arrive') ctx.resume().then(go, () => {});
    } catch { /* pas de son : l'appli continue */ }
  }
  const party = (kit, n = 3) => { const hits = Fete.coups(n); hits.forEach((t, i) => play(kit, 'stamp', t, n > 3 ? (i === n - 1 ? 2 : i % 2) : i)); play(kit, 'party', hits[n - 1] + .3); };
  // La grande fête : un coup par lieu ou par rangée (`hits` : leurs instants), sans jamais se marcher dessus, puis la musique du style quand la liste est au complet.
  function grande(kit, hits) { const l = hits.length - 1; let avant = -1; hits.forEach((t, i) => { if (i < l && t - avant < .15) return; avant = t; play(kit, 'stamp', t, i === l ? 2 : i % 2); }); play(kit, 'grande', hits[l] + .3); }
  // La fête est passée d'un toucher : la suite du son s'efface.
  function hush() { if (!bus) return; const b = bus; bus = null; b.gain.setValueAtTime(1, ctx.currentTime); b.gain.linearRampToValueAtTime(0, ctx.currentTime + .15); setTimeout(() => b.disconnect(), 4000); }
  return { play, party, grande, hush, run, KITS, LEVEL };
})();
