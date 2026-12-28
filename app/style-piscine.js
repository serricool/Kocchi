/* © 2026 Léo Fournier. All rights reserved. */
/* Piscine : le nombre est une mosaïque posée au fond de l'eau, la flèche est une bouée gonflée qui flotte dessus.
   L'eau est calculée en direct par la carte graphique (un seul programme) : elle déforme le carrelage, y promène la lumière, et porte la bouée.
   Si la carte graphique manque, un dessin plus simple prend le relais. Tous les dessins sont à nous. */
const Piscine = (() => {
  const TAU = Math.PI * 2, $ = id => document.getElementById(id), T0 = performance.now();
  const mk = (w, h, c) => { const n = document.createElement('canvas'); n.width = Math.max(1, Math.round(w)); n.height = Math.max(1, Math.round(h)); if (c) n.className = c; return n; };
  const clamp = x => Math.max(0, Math.min(1, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, x) => a + (b - a) * x;
  const lin = s => [1, 3, 5].map(i => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2), css = c => `rgb(${c.map(v => Math.round(255 * clamp(v) ** (1 / 2.2))).join(',')})`;
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const FACE = 'KPiscineChiffres', TITRE = 'KPiscineTitre, -apple-system, system-ui, sans-serif', TEXTE = 'KPiscineTexte, -apple-system, system-ui, sans-serif';

  /* ---------- Les bassins : froid au loin, sable, soleil, rouge tout près ---------- */
  // eau : teinte de l'eau, ciel : reflets, c : carreaux, n : chiffres, f : couleur de la bouée, encre : textes au bord
  const BASSIN = {
    froid: { eau: '#bdf3f6', ciel: '#e8fbff', c: ['#4fc9d8', '#6cd8e2', '#33b1c4'], n: '#0f3184', f: '#ff4a3d', encre: '#0f2c78', frise: '#123a8c', clair: 1.2 },
    sable: { eau: '#fdf8e4', ciel: '#ffffff', c: ['#f0dfb6', '#f8ebca', '#e4cd98'], n: '#133a86', f: '#ff5a3a', encre: '#0f2c78', frise: '#1a4a96', clair: 1.08 },
    tiede: { eau: '#ffe9b8', ciel: '#fff8e4', c: ['#ffb93a', '#ffc95e', '#ffa626'], n: '#a3130f', f: '#1577d1', encre: '#7c1420', frise: '#b3221f', clair: 1.12 },
    chaud: { eau: '#ffd9d2', ciel: '#fff0ea', c: ['#ee3e36', '#f85a4c', '#dc2c2c'], n: '#fffaf0', force: 1.55, f: '#1a8fd6', encre: '#7c1420', frise: '#c3182a', clair: .84 }
  };
  Object.values(BASSIN).forEach(b => ['eau', 'ciel', 'n', 'f', 'encre', 'frise'].forEach(k => { b[k] = lin(b[k]); }) || (b.c = b.c.map(lin)));
  const tons = new Map();
  function bassin(d) {
    const k = d > 700 ? 700 : d < 25 ? 25 : Math.round(d); if (tons.has(k)) return tons.get(k);
    const p = [1 - smooth(450, 680, k), 1 - smooth(215, 400, k), 1 - smooth(46, 62, k)], pn = [p[0], 1 - smooth(268, 312, k), 1 - smooth(53, 54.6, k)], S = ['froid', 'sable', 'tiede', 'chaud'].map(n => BASSIN[n]);
    const mel = (f, q = p) => [1, 2, 3].reduce((a, i) => { const b = f(S[i]); return Array.isArray(a) ? a.map((v, j) => mix(v, b[j], q[i - 1])) : mix(a, b, q[i - 1]); }, f(S[0]));
    const o = { eau: mel(s => s.eau), ciel: mel(s => s.ciel), c: [0, 1, 2].flatMap(i => mel(s => s.c[i])), n: mel(s => s.n, pn), f: mel(s => s.f, pn), encre: mel(s => s.encre, pn), frise: mel(s => s.frise, pn), clair: mel(s => s.clair), force: mel(s => s.force || .84, pn), chaud: pn[2] };
    if (tons.size > 900) tons.clear(); tons.set(k, o); return o;
  }

  /* ---------- Formes gonflées ---------- */
  const flou = (a, w, h, r) => { // trois passages de moyenne glissante
    const b = new Float32Array(a.length), pas = (s, d, n, m, i, j) => { for (let q = 0; q < m; q++) { let t = 0; const o = q * j, at = x => s[o + Math.max(0, Math.min(n - 1, x)) * i]; for (let x = -r; x <= r; x++) t += at(x); for (let x = 0; x < n; x++) { d[o + x * i] = t / (2 * r + 1); t += at(x + r + 1) - at(x - r); } } };
    for (let k = 0; k < 3; k++) { pas(a, b, w, h, 1, w); pas(b, a, h, w, w, 1); } return a;
  };
  // Vinyle vu d'en haut : lumière du soleil en haut à gauche, bord traversé par la couleur de l'eau, éclat net. Même calcul que dans le programme de l'eau.
  const L = (v => { const n = Math.hypot(...v); return v.map(x => x / n); })([-.45, -.62, .64]);
  function gonfle(w, h, z, haut, teinte, masque, eau = [.5, .9, .93]) {
    const c = mk(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, m = masque(x, y); if (m <= 0) continue;
      const X = haut[y * w + Math.max(0, x - 1)] - haut[y * w + Math.min(w - 1, x + 1)], Y = haut[Math.max(0, y - 1) * w + x] - haut[Math.min(h - 1, y + 1) * w + x], q = 1 / Math.hypot(X / 2, Y / 2, 1), nx = X / 2 * q, ny = Y / 2 * q, nz = q;
      const nl = nx * L[0] + ny * L[1] + nz * L[2], rl = 2 * nz * nl - L[2], a = .42 + .22 * nz - .1 * ny + .76 * smooth(-.05, 1, nl), b = (1 - nz) ** 2, s = smooth(.955, .985, rl) * .9 + smooth(.72, .97, rl) * .2, k = teinte(x, y);
      for (let j = 0; j < 3; j++) { const v = k[j] * a * (1 - .35 * b) + eau[j] * .32 * b * smooth(0, .8, ny) + s; d[i * 4 + j] = 255 * clamp(v * (1 + v / 7) / (1 + v * .32) * 1.14) ** (1 / 2.2); }
      d[i * 4 + 3] = 255 * clamp(m);
    }
    g.putImageData(im, 0, 0); return c;
  }
  // Une bouée ronde, son ombre sur l'eau et l'emoji au milieu. `r` en points.
  const PAIRES = ['#ff4a3d', '#ffb81f', '#f0569a', '#1f7fe0', '#19a88b'].map(lin), BLANC = [1, 1, 1], bouees = new Map();
  function anneau(r, n, tour = .3) {
    const z = Math.min(3, devicePixelRatio || 1), key = [r, n, z].join(); if (bouees.has(key)) return bouees.get(key);
    const R = r * z, w = Math.ceil(R * 2 + 4), o = w / 2, b = R * .31, H = new Float32Array(w * w), D = (x, y) => Math.hypot(x + .5 - o, y + .5 - o), an = (x, y) => Math.sin(Math.atan2(y + .5 - o, x + .5 - o) * 4 + tour * 4);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const q = D(x, y) - R + b, v = b * b - q * q; if (v > 0) H[y * w + x] = Math.sqrt(v) * (1 - .06 * Math.exp(-((an(x, y) / .07) ** 2))); }
    flou(H, w, w, Math.max(1, Math.round(z * .5)));
    const c = gonfle(w, w, z, H, (x, y) => { const k = smooth(-.1, .1, an(x, y)); return PAIRES[n].map(v => mix(v, 1, k)); }, (x, y) => clamp(b - Math.abs(D(x, y) - R + b) + .5));
    c.r = r; c.t = w / z; if (bouees.size > 24) bouees.clear(); bouees.set(key, c); return c;
  }
  const ombre = (g, x, y, r, a = .3) => { g.save(); g.strokeStyle = `rgba(4,30,60,${a * .3})`; for (const e of [.72, .56, .4]) { g.lineWidth = r * e; g.beginPath(); g.arc(x, y, r * .69, 0, TAU); g.stroke(); } g.restore(); };
  const SYS = '-apple-system, system-ui, sans-serif';
  function bouee(e, r, n) {
    const z = Math.min(3, devicePixelRatio || 1), w = r * 2.7, c = mk(w * z, w * z, 'ronde'), g = c.getContext('2d'), a = anneau(r, n); g.scale(z, z);
    ombre(g, w / 2 + r * .1, w / 2 + r * .2, r); g.drawImage(a, w / 2 - a.t / 2 - r * .08, w / 2 - a.t / 2 - r * .12, a.t, a.t);
    g.fillStyle = '#000'; Emojis.trace(g, e, w / 2 - r * .08, w / 2 - r * .12, r * .84); c.style.width = c.style.height = w + 'px'; return c;
  }
  // Une ligne d'eau : des flotteurs enfilés sur un câble, qui montent et descendent avec l'eau.
  const flotteurs = {}, PAS = 21;
  function flotteur(n) {
    const z = Math.min(3, devicePixelRatio || 1), key = n + '/' + z; if (flotteurs[key]) return flotteurs[key];
    const w = Math.round(20 * z), h = Math.round(19 * z), H = new Float32Array(w * h), R = 8.4 * z, A = 9.1 * z, d = (x, y) => { const X = Math.abs(x + .5 - w / 2) - A + 2.4 * z, Y = Math.abs(y + .5 - h / 2) - R + 2.4 * z; return Math.hypot(Math.max(X, 0), Math.max(Y, 0)) + Math.min(Math.max(X, Y), 0) - 2.4 * z; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = y + .5 - h / 2, u = Math.abs(x + .5 - w / 2) / A; H[y * w + x] = d(x, y) < 0 ? Math.sqrt(Math.max(0, R * R - v * v)) * Math.sqrt(clamp(1 - u ** 6)) : 0; }
    flou(H, w, h, Math.max(1, Math.round(z * .5))); return flotteurs[key] = gonfle(w, h, z, H, () => n < 0 ? BLANC : PAIRES[n], (x, y) => clamp(.5 - d(x, y)));
  }
  const vague = (x, t) => 1.5 * Math.sin(x / 47 + t * 1.7) + .8 * Math.sin(x / 19 - t * 2.3);
  // `ligne(x)` : hauteur de la ligne au point x. Le câble cache la couture entre deux eaux.
  function corde(g, w, ligne, t, n, a = 1) {
    const N = Math.ceil(w / PAS) + 1, y = [...Array(N + 1)].map((_, i) => ligne((i - .5) * PAS) + vague(i * PAS, t) * a), un = flotteur(-1), deux = flotteur(n);
    g.fillStyle = 'rgba(4,30,60,.10)'; for (const e of [0, 2, 4]) y.forEach((v, i) => { g.beginPath(); g.ellipse((i - .5) * PAS + 5, v + 13, 11 - e * .8, 9 - e, 0, 0, TAU); g.fill(); });
    g.beginPath(); y.forEach((v, i) => g.lineTo((i - .5) * PAS, v)); g.lineWidth = 4.6; g.strokeStyle = '#dfe6ea'; g.stroke(); g.lineWidth = 1; g.strokeStyle = 'rgba(20,50,80,.4)'; g.setLineDash([2, 2]); g.stroke(); g.setLineDash([]);
    y.forEach((v, i) => g.drawImage((i >> 1) % 2 ? deux : un, (i - .5) * PAS - 10, v - 9.5, 20, 19));
  }

  /* ---------- Les lettres et la bouée-flèche, rangées en images que la carte graphique sait lire ---------- */
  const SIGNES = '0123456789,/….', AV = { 0: .507, 1: .29, 2: .49, 3: .504, 4: .511, 5: .515, 6: .4985, 7: .485, 8: .5005, 9: .499, ',': .251, '.': .25, '/': .41, '…': .7, '\u00a0': .16, '\u202f': .16 }, CASE = 256, EM = 236, RAMPE = 14, MOTS = Object.fromEntries(['metres', 'kilometres', 'feet', 'miles'].map((k, rang) => [Langues.t(k), [Langues.t(k).toUpperCase(), 0, rang]])), PLH = 256 * 4 + 160 * 4, EMM = 104;
  let lettres = null, prete = false;
  function planche() { // chaque trait porte sa distance au bord : on en tire un contour net et un joint régulier
    const W = 1024, H = PLH, c = mk(W, H), g = c.getContext('2d', { willReadFrequently: true }), dd = mk(W, H), i = dd.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const tout = f => { [...SIGNES].forEach((s, k) => f(s, (k % 4 + .5) * CASE, ((k >> 2) + .5) * CASE + EM * .4, EM)); Object.values(MOTS).forEach(([m], k) => f(m, W / 2, CASE * 4 + 160 * k + 80 + EMM * .4, EMM)); };
    g.font = `400 100px ${FACE}`; Object.values(MOTS).forEach(m => { m[1] = g.measureText(m[0]).width / 100; }); // largeur du mot, en corps
    [g, i].forEach(q => { q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.lineJoin = 'round'; });
    const N = 28, gris = v => { const k = Math.round(v * 255); return `rgb(${k},${k},${k})`; };
    tout((s, x, y, em) => {
      const f = `400 ${em}px ${FACE}`; g.font = i.font = f; i.globalCompositeOperation = 'source-over'; i.clearRect(0, 0, W, H); i.fillStyle = '#fff'; i.fillText(s, x, y);
      for (let k = N; k > 0; k--) { const r = RAMPE * k / N; g.lineWidth = i.lineWidth = 2 * r; g.strokeStyle = gris(.5 - .5 * (k - .5) / N); g.strokeText(s, x, y); i.strokeStyle = gris(.5 + .5 * (k - .5) / N); i.strokeText(s, x, y); }
      i.globalCompositeOperation = 'destination-in'; i.fillText(s, x, y); g.drawImage(dd, 0, 0);
    });
    return c;
  }
  const FL = 256, PORT = 1.3; // la flèche : carré de 256 points d'image couvrant ± 1,3 fois sa taille
  const PTS = [[0, -1.06], [.8, -.06], [.8, .2], [.36, .12], [.36, .98], [-.36, .98], [-.36, .12], [-.8, .2], [-.8, -.06]];
  let gonflee = null;
  function flecheGonflee() {
    if (gonflee) return gonflee;
    const r = .15, C = [0, 0], N = PTS.length; // coins arrondis : on rentre le contour, puis on le regonfle
    const ins = PTS.map((p, i) => { const a = PTS[(i + N - 1) % N], b = PTS[(i + 1) % N], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), n1 = [-u[1] / lu, u[0] / lu], n2 = [-v[1] / lv, v[0] / lv], k = r / (1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k]; });
    const sd = new Float32Array(FL * FL), z = new Float32Array(FL * FL), pas = 2 * PORT / FL, R = .28;
    for (let j = 0; j < FL; j++) for (let i = 0; i < FL; i++) {
      const x = (i + .5) * pas - PORT, y = (j + .5) * pas - PORT; let m = 9, on = false;
      for (let k = 0, q = N - 1; k < N; q = k++) { const [ax, ay] = ins[q], [bx, by] = ins[k], ux = bx - ax, uy = by - ay, t = clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy)); m = Math.min(m, Math.hypot(x - ax - ux * t, y - ay - uy * t)); if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) on = !on; }
      sd[j * FL + i] = r + (on ? m : -m);
    }
    flou(sd, FL, FL, 2);
    for (let k = 0; k < z.length; k++) { const t = clamp(sd[k] / R), y = ((k / FL | 0) + .5) * pas - PORT, x = (k % FL + .5) * pas - PORT; z[k] = Math.sqrt(1 - (1 - t) ** 2) * R / pas * (1 - .1 * Math.exp(-(((y - .13) / .018) ** 2)) * (Math.abs(x) < .4 ? 1 : 0)); }
    flou(z, FL, FL, 2); return gonflee = { sd, z };
  }
  function carteFleche() {
    const { sd, z } = flecheGonflee(), o = new Uint8Array(FL * FL * 4);
    for (let j = 0; j < FL; j++) for (let i = 0; i < FL; i++) { const k = j * FL + i, X = (z[j * FL + Math.max(0, i - 1)] - z[j * FL + Math.min(FL - 1, i + 1)]) / 2, Y = (z[Math.max(0, j - 1) * FL + i] - z[Math.min(FL - 1, j + 1) * FL + i]) / 2, n = 1 / Math.hypot(X, Y, 1); o[k * 4] = 127.5 + 127.5 * X * n; o[k * 4 + 1] = 127.5 + 127.5 * Y * n; o[k * 4 + 2] = 255 * clamp(.5 + sd[k] / .8); o[k * 4 + 3] = 255; }
    return o;
  }
  function carteVagues(n = 128) { // la pente de l'eau, qui se répète sans couture
    let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647, X = new Float32Array(n * n), Y = new Float32Array(n * n), o = new Uint8Array(n * n * 4);
    for (let q = 0; q < 26; q++) { const l = 1.4 + 4.2 * r() ** 1.6, an = r() * TAU, a = Math.round(l * Math.cos(an)), b = Math.round(l * Math.sin(an)), k = Math.hypot(a, b); if (!k) continue; const p = r() * TAU, f = 1 / k ** .7; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = f * Math.cos(TAU * (a * i + b * j) / n + p); X[j * n + i] += v * a / k; Y[j * n + i] += v * b / k; } }
    let e = 0; for (let i = 0; i < n * n; i++) e += X[i] ** 2 + Y[i] ** 2; e = Math.sqrt(e / n / n / 2);
    for (let i = 0; i < n * n; i++) { o[i * 4] = 127.5 + 40 * X[i] / e; o[i * 4 + 1] = 127.5 + 40 * Y[i] / e; o[i * 4 + 3] = 255; } return o;
  }

  /* ---------- Le programme de l'eau ---------- */
  const COIN = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const EAU = `precision highp float;
uniform vec2 uE;uniform float uZ,uT,uHb,uW,uEm;
uniform vec3 uEau,uCiel,uC0,uC1,uC2,uN,uFr,uB;uniform float uClair;
uniform vec4 uG[7];uniform vec4 uNum;uniform vec4 uMot;uniform vec4 uMotUv;
uniform vec4 uF;uniform vec4 uO[4];uniform vec4 uK[3];
uniform sampler2D sL,sV,sM,sF;
float ha(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y*3.7);}
vec2 on(vec2 p,vec4 o){vec2 v=p-o.xy;float d=length(v)+.001,f=d-o.z*150.;return v/d*cos(f*.21)*exp(-f*f/1100.)*o.w*smoothstep(2.,26.,d);}
vec2 pente(vec2 p){vec2 s=texture2D(sV,p/310.+vec2(uT*.021,uT*.013)).xy+texture2D(sV,vec2(p.y,-p.x)/236.+vec2(-uT*.017,uT*.024)).xy-1.;
 vec2 r=vec2(0.);for(int i=0;i<4;i++)if(uO[i].w>.004)r+=on(p,uO[i]);return s*2.2+r;}
float web(vec2 q){float a=texture2D(sL,q/372.+vec2(uT*.012,-uT*.009)).r,b=texture2D(sL,vec2(-q.y,q.x)/436.+vec2(uT*.010,uT*.013)).r;a*=a;b*=b;return min(a,b)*3.1+max(a,b)*.62;}
float bande(float x,float a,float b){return smoothstep(a,b,x);}
void main(){
 vec2 p=vec2(gl_FragCoord.x/uZ,uE.x+uE.y-gl_FragCoord.y/uZ);
 float px=1./uZ;vec3 im;
 if(p.y<uHb+.5){
  vec2 g=pente(p);
  float pres=smoothstep(22.,-8.,max(abs(p.x-uNum.x)-uNum.z,abs(p.y-uNum.y)-uNum.w)),mo=smoothstep(12.,-6.,max(abs(p.x-uMot.x)-uMot.z,abs(p.y-uMot.y)-uMot.w));
  float k=0.;for(int i=0;i<3;i++){vec4 r=uK[i];vec2 v=abs(p-r.xy)-r.zw;k=max(k,smoothstep(30.,-16.,max(v.x,v.y)));}
  vec2 q=p+g*mix(mix(6.2,3.4,pres),1.8,max(mo,k*.7));
  // carreaux
  vec2 c=q/11.5,id=floor(c),f=c-id;float h=ha(id+3.),h2=ha(id+71.),h3=ha(id+137.);
  float li=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*11.5;
  vec3 col=h<.5?mix(uC0,uC1,h*1.3):mix(uC0,uC2,(h-.5)*1.5);
  // nombre et unité : la distance au bord donne le contour et son joint
  float s=0.,du=-9.;
  if(pres>0.)for(int i=0;i<7;i++){vec4 l=uG[i];if(l.z>0.&&abs(q.x-l.x)<l.y*.5+3.){vec2 v=(q-vec2(l.x,uNum.y))*EM/uEm;if(abs(v.x)<127.&&abs(v.y)<127.)s=max(s,texture2D(sM,(v+vec2(l.z-1.,l.w)*256.+128.)/PL).r);}}
  if(s>.004)du=(s-.5)*RP*uEm/EM;
  if(mo>0.&&uMot.z>0.){vec2 v=(q-uMot.xy)*EMM/uMotUv.x;if(abs(v.y)<78.&&abs(v.x)<500.){float k2=texture2D(sM,(v+vec2(512.,uMotUv.y))/PL).r*uMotUv.z;if(k2>.004){s=max(s,k2);du=max(du,(k2-.5)*RP*uMotUv.x/EMM);}}}
  float nb=smoothstep(-px*.7,px*.7,du);
  vec3 cn=uN*(.88+.24*h2);col=mix(col,cn,nb);
  float jo=max(1.-smoothstep(.35,1.15,li),0.)*mix(1.,.55,nb);jo=max(jo,(1.-smoothstep(.35,1.1,abs(du)))*step(.01,s));
  col*=.94+.12*h3+(h2-.5)*(f.x-.5)*.16+(h-.5)*(f.y-.5)*.16;
  col=mix(col,uC0*.5+.34,jo*.6);
  // ombre de la bouée, puis lumière qui danse
  float o=0.;vec2 b=vec2(0.);float ca=cos(uF.w),sa=sin(uF.w);
  if(uF.z>1.){b=q-uF.xy-vec2(.17,.28)*uF.z;vec2 l=vec2(b.x*ca+b.y*sa,-b.x*sa+b.y*ca)/uF.z;if(max(abs(l.x),abs(l.y))<1.28)o=smoothstep(.34,.62,texture2D(sF,l/2.6+.5).b);}
  float w=web(q);w=mix(w,.78,.5*max(nb,mo*.6)+k*.62);
  float lum=.58+.58*pow(min(w,3.),.95);lum=mix(lum,1.08*uClair,k*.55);
  im=col*lum*(1.-.55*o);
  im*=uEau/max(uEau.r,max(uEau.g,uEau.b));im=im*.95+uEau*.05;
  // reflets du ciel
  float re=g.x*.55-g.y*.83,cl=1.-.75*max(max(nb,mo),k);
  im+=smoothstep(.55,2.4,re)*.10*cl*uCiel;
  // la bouée
  if(uF.z>1.){vec2 v=p-uF.xy;vec2 l=vec2(v.x*ca+v.y*sa,-v.x*sa+v.y*ca)/uF.z;
   if(max(abs(l.x),abs(l.y))<1.28){vec4 t=texture2D(sF,l/2.6+.5);float sd=(t.b-.5)*.8*uF.z,a=smoothstep(-px*.6,px*.6,sd);
    float ec2=smoothstep(-9.,0.,sd)*(1.-a);im*=1.-.22*ec2;im+=smoothstep(-3.4,-1.6,sd)*smoothstep(0.,-1.4,sd)*.16;
    if(a>0.){vec2 n0=t.xy*2.-1.;vec3 n=vec3(n0.x*ca-n0.y*sa,n0.x*sa+n0.y*ca,0.);n.xy+=pente(uF.xy)*.022;n.z=sqrt(max(.02,1.-dot(n.xy,n.xy)));
     float y=l.y,e=px/uF.z;vec3 co=mix(uB,vec3(1.),min(smoothstep(-.44-e,-.44+e,y),1.-smoothstep(.40-e,.40+e,y)*(1.-smoothstep(.70-e,.70+e,y))));
     vec3 S=normalize(vec3(-.45,-.62,.64));float nl=dot(n,S),rl=2.*n.z*nl-S.z,am=.42+.22*n.z-.10*n.y+.76*smoothstep(-.05,1.,nl),bo=(1.-n.z)*(1.-n.z);
     vec3 v2=co*am*(1.-.35*bo)+uEau*.32*bo*smoothstep(0.,.8,n.y)+smoothstep(.955,.985,rl)*.9+smoothstep(.72,.97,rl)*.2;
     v2+=web(p*1.3+n.xy*60.)*.05*smoothstep(.1,.9,n.y+bo);im=mix(im,v2,a);}}}
  // le bord jette son ombre dans l'eau, la frise du bassin
  float kb=p.y-uHb;im*=1.-.42*exp(min(kb,0.)/9.);
  if(kb>-9.){vec3 fr=mix(vec3(1.),uFr,smoothstep(-px,px,abs(mod(p.x-uW*.5,18.)-9.)-4.5));im=mix(im,fr*.66,smoothstep(-9.-px*.5,-9.+px*.5,kb));}
 }
 if(p.y>uHb-.5){float kb=p.y-uHb,d=abs(mod(p.x-uW*.5+49.,98.)-49.);vec3 m=vec3(1.,.886,.735)*(.985+.05*(texture2D(sV,p/9.).x-.5)+.05*(texture2D(sV,p/140.).y-.5));
  m*=1.-.32*exp(-d*d/.5)*step(kb,40.);m*=1.-.38*exp(-(kb-40.)*(kb-40.)/.6);m*=1.-.30*exp(-max(kb-1.,0.)/2.2)+.10*exp(-(kb-6.)*(kb-6.)/6.);im=mix(im,m,smoothstep(-.5,.5,kb*uZ));}
 im=im*(1.+im/7.)/(1.+im*.32)*1.14;gl_FragColor=vec4(pow(clamp(im,0.,1.),vec3(1./2.2)),1.);}`
    .replace(/\bEMM\b/g, EMM.toFixed(1)).replace(/\bEM\b/g, EM.toFixed(1)).replace(/\bRP\b/g, (2 * RAMPE).toFixed(1)).replace(/\bPL\b/g, `vec2(1024.,${PLH.toFixed(1)})`);
  const NOMS = ['uE', 'uZ', 'uT', 'uHb', 'uW', 'uEau', 'uCiel', 'uC0', 'uC1', 'uC2', 'uN', 'uFr', 'uB', 'uClair', 'uEm', 'uG', 'uNum', 'uMot', 'uMotUv', 'uF', 'uO', 'uK', 'sL', 'sV', 'sM', 'sF'];

  let G = null, essai = false, Q = 2, lumiere = null;
  const attente = new Promise(r => { const i = new Image(); i.onload = () => { lumiere = i; r(); }; i.onerror = r; i.src = 'app/piscine-lumiere.webp'; });
  const polices = () => document.fonts ? Promise.all([`400 40px ${FACE}`, '400 20px KPiscineTitre', '400 20px KPiscineTexte'].map(f => document.fonts.load(f, 'Uu' + Langues.signs()).catch(() => {}))) : Promise.resolve();
  let demarre = null;
  // Tout se prépare au premier usage du style, jamais avant : les autres styles n'en paient rien.
  const charge = () => demarre = demarre || Promise.all([attente, polices()]).then(() => { lettres = planche(); carte(); prete = true; reveille(); redessine(); });
  function carte() {
    if (essai) return; essai = true;
    try {
      const c = mk(4, 4), gl = c.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl || !lumiere) return;
      const f = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram();
      gl.attachShader(p, f(gl.VERTEX_SHADER, COIN)); gl.attachShader(p, f(gl.FRAGMENT_SHADER, EAU)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      const U = {}; NOMS.forEach(n => { U[n] = gl.getUniformLocation(p, n); });
      const tex = (k, src, w, mode) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, w, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); [[gl.TEXTURE_WRAP_S, mode], [gl.TEXTURE_WRAP_T, mode], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([x, y]) => gl.texParameteri(gl.TEXTURE_2D, x, y)); };
      tex(0, lumiere, 0, gl.REPEAT); tex(1, carteVagues(), 128, gl.REPEAT); tex(2, lettres, 0, gl.CLAMP_TO_EDGE); tex(3, carteFleche(), FL, gl.CLAMP_TO_EDGE); ['sL', 'sV', 'sM', 'sF'].forEach((n, i) => gl.uniform1i(U[n], i));
      // iOS peut reprendre la carte graphique quand l'appli dort : on la redemande au retour.
      c.addEventListener('webglcontextlost', () => { G = null; essai = false; clearTimeout(c.t); c.t = setTimeout(() => { carte(); redessine(); }, 400); });
      G = { c, gl, U }; mesure();
    } catch (e) { G = null; console.warn('Piscine : dessin simple.', e.message); }
  }
  // La finesse s'adapte au téléphone : quelques images calculées pour de vrai, chronomètre en main.
  function mesure() {
    const { gl } = G, o = { w: innerWidth, h: innerHeight, y0: 0, ton: bassin(900), num: null, fl: { x: innerWidth / 2, y: innerHeight * .62, t: 90, a: .5 }, hb: 9999 }, px = new Uint8Array(4);
    for (const q of [2, 1.6, 1.3, 1]) { Q = Math.min(q, devicePixelRatio || 1); peint(o); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(); for (let i = 0; i < 3; i++) { peint(o); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } if ((performance.now() - t) / 3 < 9) break; }
  }
  const temps = () => calme.matches ? 40 : (performance.now() - T0) / 1000 + 40;

  /* ---------- Ronds dans l'eau ---------- */
  let ondes = [];
  const remous = (x, y, force = 1) => { if (!calme.matches) { ondes.push({ x, y, t: performance.now(), force }); if (ondes.length > 4) ondes.shift(); } };
  const vives = l => l.filter(o => performance.now() - o.t < 2600).map(o => { const s = (performance.now() - o.t) / 1000; return [o.x, o.y, s, o.force * 2.6 * Math.exp(-s * 1.5) * smooth(0, .08, s)]; });
  addEventListener('pointerdown', e => { if (Skin.name === 'piscine' && e.target.closest && e.target.closest('#choose, #quest')) { ondes = vives(ondes).length ? ondes : []; remous(e.clientX, e.clientY - decale()); reveille(); } }, { passive: true, capture: true });
  const decale = () => { const l = $('quest').hidden ? $('choose') : $('quest'); return l.offsetTop; };

  /* ---------- Un tableau d'eau ---------- */
  // Place chaque signe : { x: centre, y: milieu, em, t: texte }
  const large = t => [...t].reduce((a, c) => a + (AV[c] || .5), 0);
  function signes(n) { let x = n.x - large(n.t) * n.em / 2; return [...n.t].slice(0, 7).map(c => { const l = (AV[c] || .5) * n.em, k = SIGNES.indexOf(c), r = [x + l / 2, l, k < 0 ? 0 : k % 4 + 1, k >> 2]; x += l; return r; }); }
  const plat3 = (l, n) => { const o = new Float32Array(n * 4); l.slice(0, n).forEach((v, i) => o.set(v, i * 4)); return o; };
  // o : w, h, y0 (haut du tableau dans l'écran), ton, num, mot, fl (flèche : x, y, t, a), hb (bord du bassin), calme (zones de texte), ondes
  function peint(o) {
    const { c, gl, U } = G, W = Math.round(Math.max(innerWidth, o.w) * Q), H = Math.round(Math.max(innerHeight, screen.height, o.h) * Q), w = Math.round(o.w * Q), h = Math.round(o.h * Q); if (c.width !== W || c.height < h) { c.width = W; c.height = Math.max(H, h); }
    gl.viewport(0, 0, w, h); const T = o.ton, n = o.num, m = o.mot, f = o.fl;
    gl.uniform2f(U.uE, o.y0, o.h); gl.uniform1f(U.uZ, Q); gl.uniform1f(U.uT, o.temps || temps()); gl.uniform1f(U.uHb, o.hb === undefined ? 9999 : o.hb); gl.uniform1f(U.uW, o.w);
    gl.uniform3fv(U.uEau, T.eau); gl.uniform3fv(U.uCiel, T.ciel); gl.uniform3f(U.uC0, ...T.c.slice(0, 3)); gl.uniform3f(U.uC1, ...T.c.slice(3, 6)); gl.uniform3f(U.uC2, ...T.c.slice(6)); gl.uniform3fv(U.uN, T.n.map(v => v * T.force)); gl.uniform3fv(U.uFr, T.frise); gl.uniform3fv(U.uB, T.f); gl.uniform1f(U.uClair, T.clair);
    gl.uniform4fv(U.uG, plat3(n ? signes(n) : [], 7)); gl.uniform1f(U.uEm, n ? n.em : 1); gl.uniform4f(U.uNum, n ? n.x : 0, n ? n.y : 0, n ? large(n.t) * n.em / 2 : -999, n ? n.em * .4 : -999);
    const M = m && MOTS[m.t]; gl.uniform4f(U.uMot, M ? m.x : 0, M ? m.y : 0, M ? M[1] * m.em / 2 : -999, M ? m.em * .4 : -999); gl.uniform4f(U.uMotUv, M ? m.em : 1, CASE * 4 + 80 + (M ? 160 * M[2] : 0), m && m.a !== undefined ? m.a : 1, 0);
    gl.uniform4f(U.uF, f ? f.x : 0, f ? f.y : 0, f ? f.t : 0, f ? f.a : 0); gl.uniform4fv(U.uO, plat3(o.ondes || [], 4)); gl.uniform4fv(U.uK, plat3((o.calme || []).map(([a, b, x, y]) => [(a + x) / 2, (b + y) / 2, (x - a) / 2, (y - b) / 2]).concat([[-9999, 0, 0, 0], [-9999, 0, 0, 0], [-9999, 0, 0, 0]]), 3));
    gl.drawArrays(gl.TRIANGLES, 0, 3); return [c, 0, c.height - h, w, h];
  }
  // Sans carte graphique : le même bassin, dessiné à plat, avec une nappe de lumière qui glisse.
  const motifs = {};
  function simple(g, o) {
    const T = o.ton, { w, h, y0 } = o, t = o.temps || temps(), N = 23, key = T.c.map(v => v.toFixed(2)).join(); let p = motifs[key];
    if (!p) { if (Object.keys(motifs).length > 12) for (const k in motifs) delete motifs[k]; const z = 2, c = mk(N * 8 * z / 2, N * 8 * z / 2), q = c.getContext('2d'); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; q.scale(z, z); q.fillStyle = css(T.c.slice(0, 3).map(v => v * .5 + .4)); q.fillRect(0, 0, 200, 200); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const a = r(), i = a < .5 ? 3 : 6; q.fillStyle = css([0, 1, 2].map(j => mix(T.c[j], T.c[i + j], r()) * T.eau[j])); q.fillRect(x * 11.5 + .5, y * 11.5 + .5, 10.5, 10.5); } p = motifs[key] = c; }
    g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.translate(0, -y0); const m = g.createPattern(p, 'repeat'); m.setTransform(new DOMMatrix([.5, 0, 0, .5, 0, 0])); g.fillStyle = m; g.fillRect(0, y0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = css(T.n);
    if (o.num) { g.font = `400 ${o.num.em}px ${FACE}`; let x = o.num.x - large(o.num.t) * o.num.em / 2; [...o.num.t].forEach(c => { const l = (AV[c] || .5) * o.num.em; g.fillText(c, x + l / 2, o.num.y + o.num.em * .4); x += l; }); }
    if (o.mot && MOTS[o.mot.t]) { g.font = `400 ${o.mot.em}px ${FACE}`; g.globalAlpha = o.mot.a === undefined ? 1 : o.mot.a; g.fillText(MOTS[o.mot.t][0], o.mot.x, o.mot.y + o.mot.em * .4); g.globalAlpha = 1; }
    if (lumiere) { g.globalCompositeOperation = 'screen'; g.globalAlpha = .34; const l = g.createPattern(lumiere, 'repeat'); [[.7, 5, -4], [.86, -4, 6]].forEach(([k, a, b]) => { l.setTransform(new DOMMatrix([k, 0, 0, k, t * a, t * b])); g.fillStyle = l; g.fillRect(0, y0, w, h); }); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (o.fl && o.fl.t > 1) { const f = o.fl, i = flecheSimple(T.f), r = f.t * PORT; g.save(); g.translate(f.x + f.t * .16, f.y + f.t * .26); g.rotate(f.a); g.globalAlpha = .25; g.drawImage(i.noir, -r, -r, 2 * r, 2 * r); g.restore(); g.save(); g.translate(f.x, f.y); g.rotate(f.a); g.drawImage(i.c, -r, -r, 2 * r, 2 * r); g.restore(); }
    if (o.hb < y0 + h) { g.fillStyle = '#fff'; g.fillRect(0, o.hb - 9, w, 9); g.fillStyle = css(T.frise); for (let x = -9; x < w; x += 18) g.fillRect(x, o.hb - 9, 9, 9); g.fillStyle = '#fff1dd'; g.fillRect(0, o.hb, w, 999); g.fillStyle = 'rgba(120,90,50,.3)'; g.fillRect(0, o.hb + 40, w, 1); for (let x = w / 2 % 98; x < w; x += 98) g.fillRect(x, o.hb, 1, 40); }
    g.restore();
  }
  const plates = {};
  function flecheSimple(f) { const k = css(f); if (plates[k]) return plates[k]; const { sd, z } = flecheGonflee(), pas = 2 * PORT / FL, m = (x, y) => clamp(sd[y * FL + x] / pas + .5), c = gonfle(FL, FL, 1, z, (x, y) => { const v = (y + .5) * pas - PORT; return v < -.44 || v > .4 && v < .7 ? f : BLANC; }, m), noir = mk(FL, FL), g = noir.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#04203c'; g.fillRect(0, 0, FL, FL); return plates[k] = { c, noir }; }
  function tableau(c, o) { // dessine dans un canevas ordinaire de la page
    if (!prete) return; const z = G ? Q : Math.min(2, devicePixelRatio || 1), w = Math.round(o.w * z), h = Math.round(o.h * z); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.g = c.g || c.getContext('2d', { alpha: false }); g.setTransform(1, 0, 0, 1, 0, 0);
    if (G) { const [i, x, y, W, H] = peint(o); g.drawImage(i, x, y, W, H, 0, 0, w, h); } else { g.scale(z, z); simple(g, o); }
  }

  /* ---------- L'écran de la flèche ---------- */
  let boite = null;
  function make() {
    charge(); const d = document.createElement('div'); d.className = 'piscine'; const c = mk(1, 1, 'eau'), b = document.createElement('span'); b.className = 'cible'; d.append(c, b); Object.assign(d, { eau: c, cible: b, d: 3000, deg: null, taille: 0, sale: true }); boite = d; reveille(); return d;
  }
  // Mesures : le nombre, l'unité, la flèche et le bord du bassin se partagent l'écran.
  function plan(box) {
    const q = $('quest'), W = q.clientWidth, H = q.clientHeight, S = getComputedStyle(document.body); if (box.cote === W + '/' + H + S.getPropertyValue('--note') && box.P) return box.P;
    const haut = $('more').offsetTop, bas = $('back').offsetTop + 42; if (!H) return null;
    const hb = Math.round(bas - (H < 740 ? 122 : 158)), y0 = haut + (H < 740 ? 34 : 50), z = hb - y0; box.cote = W + '/' + H + S.getPropertyValue('--note');
    q.style.setProperty('--hb', hb + 'px'); return box.P = { W, H, hb, y0, z, max: z * .41 };
  }
  const corps = (t, P) => Math.min((P.W - 44) / large(t), P.max / (t.includes(',') ? .96 : .8)); // la virgule descend sous la ligne
  function quest(box, { d, e, deg, here, q }) {
    box.d = d; box.sale = true; const t = $('num').textContent;
    if (box.e !== e) { box.e = e; box.cible.replaceChildren(bouee(e, 46, 0), Object.assign(document.createElement('i'), {})); }
    const T = bassin(d), en = css(T.encre); if (box.en !== en) { box.en = en; q.style.setProperty('--encre', en); q.style.setProperty('--frise', css(T.frise)); }
    if (box.here === false && here) { const P = plan(box); if (P) remous(P.W / 2, P.y0 + P.z * .8, 1.4); } box.here = !!here; if (box.t === undefined) box.t = t; turn(box, deg); reveille();
  }
  function turn(box, deg) { const off = deg === null; if (off !== box.off) { box.off = off; box.classList.toggle('sans', off); box.sale = true; } if (!off && (box.deg === null || Math.abs(deg - box.deg) > .05)) { box.deg = deg; box.vif = performance.now(); } }
  function dessineQuete(box, dt) {
    const P = plan(box); if (!P) return; const q = $('quest'), vol = q.classList.contains('flying'), t = $('num').textContent, u = $('unit').textContent, B = vol && document.querySelector('.band.open'), T = temps();
    let p = 1; if (vol) { const a = B && B.getAnimations().find(a => a.effect && a.effect.target === B && !a.effect.pseudoElement); p = a ? a.effect.getComputedTiming().progress ?? 1 : 0; }
    const em = corps(t, P), but = { x: P.W / 2, y: P.y0 + P.max * .5 + (P.max - em * .8) * (t.includes(',') ? -.3 : .12), em }, k = calme.matches || !box.n || box.vol !== vol ? 1 : 1 - Math.exp(-dt / 90);
    // Le conseil prend la place du bas : la flèche se serre un peu au-dessus.
    const hint = $('hint'), ch = hint.textContent && !vol ? hint.offsetHeight + 12 : 0, um = Math.min(P.z * .098, 52), yu = P.y0 + P.max + um * .62, y1 = yu + um * .5, y2 = P.hb - 12 - ch, r = Math.min(98, (y2 - y1) / 2.32), fl = { y: (y1 + y2) / 2 + 1, t: box.off ? 0 : r };
    const N = box.n = box.n || { ...but }; for (const c of ['x', 'y', 'em']) N[c] += (but[c] - N[c]) * k; const F = box.f = box.f || { ...fl, t: 0 }; F.y += (fl.y - F.y) * k; F.t += (fl.t - F.t) * k; box.vol = vol;
    const n = { ...N, t }, D = B && B.nombre; if (vol && D) { const y = parseFloat(B.dataset.y0); n.x = mix(D.x, but.x, p); n.y = mix(D.y + y, but.y, p); n.em = mix(D.em, but.em, p); }
    const o = { w: P.W, h: P.H, y0: 0, ton: bassin(box.d), num: n, mot: u && (!vol || p > .7) ? { t: u, x: P.W / 2, y: yu, em: um, a: vol ? smooth(.7, 1, p) : 1 } : null, hb: vol ? mix(P.H + 12, P.hb, 1 - (1 - p) ** 1.9) : P.hb, ondes: vives(ondes), calme: B && B.zones && p < 1 ? B.zones.map(([a, b, x, y]) => { const s = parseFloat(B.dataset.y0); return [a, b + s, mix(x, a, p), mix(y + s, b + s, p)]; }) : [] };
    if (F.t > 1 && !(vol && p < .35)) o.fl = { x: P.W / 2 + (vol ? (1 - p) * P.W * .9 : 0), y: F.y + (calme.matches ? 0 : 2.2 * Math.sin(T * 1.7) + 1.1 * Math.sin(T * 2.63)), t: F.t * (1 + (calme.matches ? 0 : .008 * Math.sin(T * 1.7 + 1))), a: box.deg * Math.PI / 180 };
    tableau(box.eau, o); box.sale = false; box.bouge = Math.abs(but.em - N.em) > .4 || Math.abs(fl.y - F.y) > .4 || Math.abs(fl.t - F.t) > .4;
    const m = box.off ? `${P.W / 2}px,${P.y0 + P.max + um + (y2 - y1) / 2}px,${Math.min(1.7, (y2 - y1) / 132).toFixed(2)}` : `${P.W - 46}px,${y2 - 32}px,.62`; if (m !== box.m) { box.m = m; const [x, y, s] = m.split(','); box.cible.style.transform = `translate(${x}, ${y}) scale(${s})`; }
  }

  /* ---------- Le choix : trois bassins, séparés par des lignes d'eau ---------- */
  function mesureBande(b) {
    const r = b.getBoundingClientRect(), g = b.querySelector('.big'), a = g.getBoundingClientRect(), em = parseFloat(getComputedStyle(g).fontSize), l = b.querySelector('.label').getBoundingClientRect(), s = b.querySelector('.dir').getBoundingClientRect(), t = g.textContent;
    if (!r.width || !a.height) return false; b.dataset.y0 = b.offsetTop; const w = large(t) * em; b.nombre = { x: a.left - r.left + w / 2, y: a.top - r.top + a.height / 2, em, t };
    const fin = Math.max(...[...b.querySelectorAll('.label > *')].map(n => { const q = document.createRange(); q.selectNodeContents(n); return q.getBoundingClientRect().right; })); b.zones = [[-40, l.top - r.top, fin - r.left, l.bottom - r.top], [s.left - r.left, s.top - r.top, r.width + 40, s.bottom - r.top]]; b.mes = t + '/' + r.height + '/' + b.querySelector('.dir').textContent; return true;
  }
  function band(b, { d, i }) {
    charge(); b.d = d; const T = bassin(d); b.style.setProperty('--encre', T.chaud > .5 ? '#fff' : css(T.encre));
    const e = b.querySelector('.emo'); if (e && !e.dataset.px) { e.dataset.px = e.textContent; e.replaceChildren(bouee(e.textContent, 27, i % 3)); }
    if (!b.eau) { b.eau = mk(1, 1, 'bassin'); b.prepend(b.eau); if (i) { b.fil = mk(1, 1); b.querySelector('.cut').append(b.fil); } const n = b.querySelector('.label b'); for (let z = innerHeight < 740 ? 18 : 20; z >= 13 && (n.style.fontSize = z + 'px') && n.offsetHeight > z * 2.6; z--); dessineBande(b); }
    reveille();
  }
  function dessineBande(b) {
    if (!prete || !b.isConnected) return; const t = b.querySelector('.big').textContent; if (!t) return; if (b.mes !== t + '/' + b.offsetHeight + '/' + b.querySelector('.dir').textContent && !mesureBande(b)) return;
    const h = b.offsetHeight, y0 = +b.dataset.y0, w = b.offsetWidth, n = b.nombre, T = temps();
    tableau(b.eau, { w, h, y0, ton: bassin(b.d), num: { t, x: n.x, y: n.y + y0, em: n.em }, calme: b.zones.map(([a, c, x, y]) => [a, c + y0, x, y + y0]), ondes: vives(ondes) });
    if (b.fil) { const z = Math.min(2, devicePixelRatio || 1), W = w * z, H = 44 * z, i = [...b.parentNode.children].indexOf(b); if (b.fil.width !== W) { b.fil.width = W; b.fil.height = H; } const g = b.fil.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.scale(z, z); corde(g, w, () => 12, T + i * 9, i === 1 ? 3 : 0); }
  }

  /* ---------- La boucle : 30 images par seconde au repos, davantage quand quelque chose bouge ---------- */
  let tourne = 0, avant = 0;
  function reveille() { if (!tourne) tourne = requestAnimationFrame(boucle); }
  function redessine() { if (boite) boite.sale = true; document.querySelectorAll('#bands .band').forEach(b => { b.mes = ''; }); reveille(); }
  function boucle(now) {
    tourne = 0; if (Skin.name !== 'piscine' || !boite || !boite.isConnected || document.hidden) return;
    const q = !$('quest').hidden, c = !$('choose').hidden, vol = document.body.classList.contains('pane'), vif = vol || boite.bouge || now - (boite.vif || 0) < 250 || ondes.some(o => now - o.t < 1400), dt = now - avant;
    if (!q && !c) { tourne = 0; clearTimeout(boite.dort); boite.dort = setTimeout(reveille, 250); return; } // un menu est ouvert : l'eau se repose
    if (!calme.matches || boite.sale || vif) if (dt > (vif ? 14 : 30)) { avant = now; if (q) dessineQuete(boite, Math.min(100, dt)); if (c && !vol) document.querySelectorAll('#bands .band').forEach(b => { const r = b.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) dessineBande(b); }); } // une bande hors de l'écran ne se redessine pas
    reveille();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && boite) redessine(); });
  addEventListener('resize', () => { if (boite) { boite.P = null; redessine(); } });

  /* ---------- La fin : trois bouées tombent à l'eau ---------- */
  function fin(g, w, h, t, o, { out, wrap, dice, emoji }) {
    const HIT = Fete.coups(o.trio.length), petit = h < 740, sur = (petit ? 76 : 92) + o.plus, r = petit ? 56 : 66, N = o.trio.length, n = HIT.filter(x => t >= x).length, s = `${o.score - o.trio.length + n}/${o.total}`, em = Math.min((w - 56) / large(s), petit ? 104 : 128), H = (h - sur - em * .8 - (petit ? 112 : 150)) / N, y = i => sur + em * .8 + 22 + H * (i + .5), x = i => i % 2 ? w - r - 26 : r + 26, T = temps();
    const chocs = HIT.map((a, i) => [x(i), y(i), t - a, t > a && t - a < 2.4 ? 3.4 * Math.exp(-(t - a) * 1.4) * smooth(0, .06, t - a) : 0]), pas = n ? t - HIT[n - 1] : 1, B = BASSIN.froid;
    const noms = o.trio.map((p, i) => { const a = i % 2 ? 24 : 2 * r + 46, m = w - 2 * r - 70; let z = petit ? 20 : 22, l; do { g.font = `400 ${z}px ${TITRE}`; l = wrap(g, p.name, m); } while ((l.length > 2 || l.some(k => g.measureText(k).width > m)) && --z > 11); return { p, a, z, l, m: Math.max(...l.map(k => g.measureText(k).width)) }; });
    if (prete) { const e = { w, h, y0: 0, temps: T, ton: bassin(900), num: { t: s, x: w / 2, y: sur + em * .4, em: em * (1 + .07 * Math.max(0, 1 - pas / .22)) }, ondes: chocs, calme: noms.map((q, i) => [i % 2 ? -40 : q.a - 6, y(i) - 30, i % 2 ? q.a + q.m + 6 : w + 40, y(i) + 30]) }; if (G) { const [c, a, b, W, K] = peint(e); g.drawImage(c, a, b, W, K, 0, 0, w, h); } else simple(g, e); } else { g.fillStyle = css(B.c[0]); g.fillRect(0, 0, w, h); }
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    noms.forEach(({ p, a, z, l }, i) => {
      const k = t - HIT[i], haut = y(i) - (l.length * z * 1.16 + (p.desc ? 21 : 0)) / 2; g.fillStyle = css(B.encre); g.globalAlpha = out((t - .2 - i * .06) / .3); g.font = `400 ${z}px ${TITRE}`; l.forEach((v, j) => g.fillText(v, a, haut + (j + .84) * z * 1.16)); if (p.desc) { g.font = `400 19px ${TEXTE}`; g.fillText(p.desc, a, haut + l.length * z * 1.16 + 18); } g.globalAlpha = 1;
      if (k < -.26) return; const q = clamp((k + .26) / .26), c = anneau(r, i, i * .7), chute = 1 - q * q, vit = k > 0 ? Math.exp(-k * 2.6) * Math.sin(k * 11) * .09 : 0, X = x(i) + (k > 0 ? Math.sin(T * .8 + i * 2) * 2.5 : 0), Y = y(i) - chute * 150 + (k > 0 ? Math.sin(T * 1.5 + i) * 2.4 : 0), z2 = (1 + chute * .7) * (1 - vit);
      ombre(g, x(i) + r * (.12 + chute * .7), y(i) + r * (.22 + chute * 1.3), r * (1 + chute * .2), .32 * (1 - chute * .6)); g.save(); g.globalAlpha = clamp(q * 4); g.translate(X, Y); g.scale(z2, z2); g.save(); g.drawImage(c, -c.t / 2, -c.t / 2, c.t, c.t); g.restore(); emoji(g, p.emoji, 0, 0, r * .82, clamp(q * 4)); g.restore();
      if (k > 0 && k < .75) { const j = dice(31 + i * 7); for (let e = 0; e < 26; e++) { const an = j() * TAU, v = 70 + j() * 130, R = r * .9 + v * k * (1.4 - k), y2 = -190 * k * (.4 + j()) + 420 * k * k, f = (1 - k / .75), d = (1.6 + j() * 3.4) * f; const u = x(i) + Math.cos(an) * R, m = y(i) + Math.sin(an) * R * .8 + y2 * .5; g.fillStyle = 'rgba(8,80,120,.22)'; g.beginPath(); g.arc(u + 1.5, m + 2.5, d, 0, TAU); g.fill(); g.fillStyle = e % 3 ? '#fff' : '#c9f6fb'; g.beginPath(); g.arc(u, m, d, 0, TAU); g.fill(); } }
    });
    const a = out((t - HIT[N - 1] - .4) / .4); if (a > 0) { g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = css(B.encre); g.font = `400 ${petit ? 24 : 28}px ${TITRE}`; Langues.fit(g, Langues.t('endDay'), w - 40); g.fillText(Langues.t('endDay'), w / 2, h - (petit ? 44 : 66) + (1 - a) * 14); g.globalAlpha = 1; }
  }

  /* ---------- La grande fête : une bouée par lieu tombe à l'eau, puis une longue vague les soulève toutes ---------- */
  let bain = null;
  function grande(g, w, h, t, o, { out, semis, tombe, rangs, titre, dice, emoji }) {
    charge(); const N = o.trio.length, court = h < 740, bas = court ? 96 : 122, em = court ? 92 : 118, S = semis(N, 14, 160, w - 28, h - 160 - bas - (N > 40 && court ? 26 : 12), 104), HIT = tombe(N, S.c), end = HIT[N - 1], f = t - end - .2, n = HIT.filter(x => t >= x).length, r = Math.max(5, Math.round(S.s * .45)), B = BASSIN.froid, T = temps(), pas = n ? t - HIT[n - 1] : 1, z = Math.min(3, devicePixelRatio || 1);
    if (!bain || bain.o !== o || bain.r !== r) bain = { o, r, pots: new Map() };
    const moi = bain; clearTimeout(moi.bye); moi.bye = setTimeout(() => { if (bain === moi) bain = null; }, 1500);
    // Chaque bouée et son emoji, dessinés une fois.
    const ronde = i => { const e = o.trio[i].emoji, key = e + i % 5; if (!moi.pots.has(key)) { const a = anneau(r, i % 5), W = a.t, c = mk(W * z, W * z), q = c.getContext('2d'); q.scale(z, z); q.drawImage(a, 0, 0, W, W); emoji(q, e, W / 2, W / 2, r * .86); c.t = W; moi.pots.set(key, c); } return moi.pots.get(key); };
    const chocs = (N > 40 ? HIT.map((a, i) => i % S.c === S.c >> 1 ? a : 99) : HIT).map((a, i) => [...S.at(i), t - a, t > a && t - a < 1.6 ? 2.6 * Math.exp(-(t - a) * 1.8) * smooth(0, .06, t - a) : 0]).filter(c => c[3] > .05).slice(-3); if (f > 0 && f < 2.6) chocs.push([w / 2, h - bas / 2, f, 6 * Math.exp(-f * 1.2) * smooth(0, .08, f)]);
    const nb = `${o.total - N + n}/${o.total}`, taille = Math.min(em, (w - 90) / large(nb));
    if (prete) { const e = { w, h, y0: 0, temps: T, ton: bassin(900), num: { t: nb, x: w / 2, y: h - bas / 2 - 14, em: taille * (1 + .07 * Math.max(0, 1 - pas / .22)) }, ondes: chocs, calme: [[-40, 62, w + 40, 150]] }; if (G) { const [c, a, b, W, H] = peint(e); g.drawImage(c, a, b, W, H, 0, 0, w, h); } else simple(g, e); } else { g.fillStyle = css(B.c[0]); g.fillRect(0, 0, w, h); }
    const a = out((t - .25) / .4); g.globalAlpha = a; g.fillStyle = css(B.encre); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; titre(g, o.titre, w / 2, 110, w - 40, 31, n => `400 ${n}px ${TITRE}`); titre(g, o.sous, w / 2, 138, w - 40, 20, n => `400 ${n}px ${TEXTE}`); g.globalAlpha = 1;
    const Q = rangs(g, o, w, h, S, HIT, t, (c, i) => { const [x, y] = S.at(i), b = ronde(i), W = b.t; ombre(c, x + r * .12, y + r * .22, r, .32); c.save(); c.translate(x, y); c.rotate(Math.sin(i * 1.7) * .06); c.drawImage(b, -W / 2, -W / 2, W, W); c.restore(); });
    if (Q) { // une longue liste : une ligne d'eau de bouées par plongeon, qui flotte d'un bloc
      Q.chacune(g, (l, y) => {
        const k = Q.quand(l); if (k < -.24) return; const q = clamp((k + .24) / .24), chute = 1 - q * q, u = f > 0 ? Math.exp(-(((f * 330 - (h - y)) / 95) ** 2)) + Math.exp(-(((f * 330 - 560 - (h - y)) / 95) ** 2)) * .7 : 0, e = 1 + chute * .3 + u * .03;
        g.globalAlpha = clamp(q * 4); g.translate(w / 2 + (k > 0 ? Math.sin(T * .8 + l * 1.3) * r * .09 : 0), y - chute * Math.min(60, S.dy * 1.3) + (k > 0 ? Math.sin(T * 1.5 + l * .8) * r * .06 : 0) - u * r * .45); g.scale(e, e); g.translate(-w / 2, -y); Q.rangee(g, l);
      });
      for (let l = 0; l < Q.l; l++) { const k = Q.quand(l), y = Q.milieu(l); if (k <= 0 || k >= .6) continue; const j = dice(31 + l * 7), a = new Path2D(), b = new Path2D(); for (let e = 0; e < 36; e++) { const x = 10 + j() * (w - 20), v = 60 + j() * 120, d = (1 + j() * 2.2) * (1 - k / .6), Y = y - v * k + 260 * k * k; const p = e % 3 ? a : b; p.moveTo(x + d, Y); p.arc(x, Y, d, 0, TAU); } g.fillStyle = '#fff'; g.fill(a); g.fillStyle = '#c9f6fb'; g.fill(b); }
    } else o.trio.forEach((_, i) => {
      const k = t - HIT[i]; if (k < -.24) return; const [x, y] = S.at(i), q = clamp((k + .24) / .24), chute = 1 - q * q, vit = k > 0 ? Math.exp(-k * 2.8) * Math.sin(k * 12) * .1 : 0, u = f > 0 ? Math.exp(-(((f * 330 - (h - y)) / 95) ** 2)) + Math.exp(-(((f * 330 - 560 - (h - y)) / 95) ** 2)) * .7 : 0; // deux houles remontent le bassin
      const X = x + (k > 0 ? Math.sin(T * .8 + i * 2) * r * .035 : 0), Y = y - chute * 120 + (k > 0 ? Math.sin(T * 1.5 + i) * r * .035 : 0) - u * r * .3, L = (1 + chute * .7 + u * .13) * (1 - vit), c = ronde(i), W = c.t * L;
      ombre(g, x + r * (.12 + chute * .7 + u * .2), y + r * (.22 + chute * 1.3 + u * .3), r * (1 + chute * .2), .32 * (1 - chute * .6)); g.save(); g.globalAlpha = clamp(q * 4); g.translate(X, Y); g.rotate(Math.sin(T * .9 + i * 1.7) * .06 + u * .22); g.drawImage(c, -W / 2, -W / 2, W, W); g.restore();
      if (k > 0 && k < .6) { const j = dice(31 + i * 7), m = r / 60; for (let e = 0; e < (r > 26 ? 20 : 8); e++) { const an = j() * TAU, v = (70 + j() * 130) * m, R = r * .9 + v * k * (1.4 - k), y2 = (-190 * k * (.4 + j()) + 420 * k * k) * m, d = Math.max(.7, (1.6 + j() * 3.4) * m) * (1 - k / .6); g.fillStyle = e % 3 ? '#fff' : '#c9f6fb'; g.beginPath(); g.arc(x + Math.cos(an) * R, y + Math.sin(an) * R * .8 + y2 * .5, d, 0, TAU); g.fill(); } }
    });
    // Le grand plongeon : des gerbes d'eau montent du bord.
    if (f > 0 && f < 1.5) { const j = dice(77); for (let e = 0; e < 120; e++) { const x = j() * w, v = 330 + j() * 420, D = j() * .22, q = f - D, d = 1.6 + j() * 4.6; if (q < 0) continue; const y = h + 10 - v * q * 1.5 + 620 * q * q; if (y > h + 10) continue; g.globalAlpha = .9; g.fillStyle = 'rgba(8,80,120,.25)'; g.beginPath(); g.arc(x + 1.5, y + 2.5, d, 0, TAU); g.fill(); g.fillStyle = e % 4 ? '#fff' : '#c9f6fb'; g.beginPath(); g.arc(x + (j() - .5) * 60 * q, y, d, 0, TAU); g.fill(); } }
    g.globalAlpha = 1;
  }
  /* ---------- Passages : une ligne d'eau traverse l'écran, la page suivante se découvre derrière elle ---------- */
  function passage({ to, W, H, back, big }, P) {
    const A = big ? 13 : 7, long = big ? W : H, loin = big ? H : W, ep = 100, z = Math.min(2, devicePixelRatio || 1), fil = v => A * Math.sin(v / 58) + A * .4 * Math.sin(v / 27 + 1), c = mk((long + 84) * z, ep * z), g = c.getContext('2d'); g.scale(z, z); g.translate(42, 0);
    corde(g, long + 42, v => ep / 2 + fil(v), 0, big ? 0 : 3, 0); c.style.cssText = `display:block;position:absolute;width:${long + 84}px;height:${ep}px;left:-42px;top:0`;
    const e = P.edge(long, ep, c), o = { duration: big ? 640 : 420, easing: big ? 'cubic-bezier(.45, .1, .25, 1)' : P.SOFT, fill: 'both' }, a = back ? -ep / 2 : loin + ep / 2, b = back ? loin + ep / 2 : -ep / 2, far = back ? -2 * loin : 3 * loin, pts = v => { const l = []; for (let i = -1; i <= Math.ceil(long / 12) + 1; i++) l.push([i * 12, v + fil(i * 12)]); l.push([long + 40, far], [-40, far]); return `polygon(${l.map(([x, y]) => big ? `${x.toFixed(1)}px ${y.toFixed(1)}px` : `${y.toFixed(1)}px ${x.toFixed(1)}px`).join(', ')})`; };
    e.style.transformOrigin = '0 0'; const at = v => big ? `translateY(${v - ep / 2}px)` : `translateX(${v - ep / 2}px) matrix(0, 1, 1, 0, 0, 0)`;
    return { parts: [e], list: [[to, { clipPath: [pts(a), pts(b)] }, o], [e, { transform: [at(a), at(b)] }, o]] };
  }

  /* ---------- Les sons : gouttes, clapotis, plouf, et une mélodie d'été au tambour d'acier ---------- */
  function kit({ hz, osc, low, noise, env }) {
    const goutte = (c, o, t, f, p, d = .07) => { osc(c, o, t, 'sine', f, f * 2.1, p, .004, d); osc(c, o, t + .012, 'sine', f * 1.6, f * 2.9, p * .35, .004, d * .7); };
    const clapot = (c, o, t, p, d = .35) => { noise(c, o, t, 'bandpass', [900, 420], 1.1, p, d, .06); [0, .07, .16].forEach((s, i) => goutte(c, o, t + s, 420 + i * 130, p * .5, .05)); };
    const plouf = (c, o, t, p) => { osc(c, o, t, 'sine', 210, 62, p, .003, .2); noise(c, o, t, 'lowpass', [2600, 420], .7, p * .75, .3, .004); noise(c, o, t + .05, 'bandpass', [3200, 1500], .8, p * .22, .45, .04); [[.11, 520], [.17, 760], [.25, 610], [.34, 930]].forEach(([s, f]) => goutte(c, o, t + s, f, p * .26, .06)); };
    const acier = (c, o, t, n, p, d = .5) => { const f = hz(n); [[1, 1, 1], [2.005, .5, .6], [3.01, .2, .35], [4.16, .07, .2]].forEach(([k, a, e]) => osc(c, o, t, 'sine', f * k * 1.008, f * k, p * a, .004, d * e)); osc(c, o, t, 'sine', f * 1.004, f * 1.004, p * .45, .02, d * .9); noise(c, o, t, 'bandpass', 2600, 1.4, p * .16, .012); };
    const basse = (c, o, t, n, p, d) => { osc(c, o, t, 'sine', hz(n), hz(n), p, .008, d); osc(c, o, t, 'triangle', hz(n) * 2, hz(n) * 2, p * .3, .006, d * .6); };
    const maraca = (c, o, t, p) => noise(c, o, t, 'highpass', 5600, .8, p, .03, .008);
    return {
      tap: (c, o, t) => goutte(c, o, t, 620, .2, .05),
      pick: (c, o, t) => { goutte(c, o, t, 520, .2); clapot(c, o, t + .05, .16, .4); acier(c, o, t + .1, 7, .11, .4); acier(c, o, t + .2, 12, .12, .5); },
      back: (c, o, t) => { goutte(c, o, t, 760, .17); clapot(c, o, t + .04, .12, .26); acier(c, o, t + .08, 7, .09, .3); },
      arrive: (c, o, t) => { goutte(c, o, t, 640, .14); [[0, 4], [.12, 7], [.24, 12], [.42, 9], [.54, 16]].forEach(([s, n], i) => acier(c, o, t + .06 + s, n, .13, i === 4 ? 1.1 : .4)); clapot(c, o, t + .7, .07, .5); },
      done: (c, o, t) => { plouf(c, o, t, .36); acier(c, o, t + .14, 7, .12, .4); acier(c, o, t + .24, 16, .13, .7); },
      stamp: (c, o, t, i) => { plouf(c, o, t, .42); acier(c, o, t + .06, [4, 7, 12][i], .15, .5); },
      // Une petite ritournelle à nous, balancée, sur trois accords.
      grande: (c, o, t) => { // un grand plongeon, puis la ritournelle au tambour d'acier, plus longue
        plouf(c, o, t, .6); noise(c, o, t + .05, 'bandpass', [2800, 700], .6, .2, .9, .05); const B = .14, D = t + .3;
        [[0, 12], [2, 16], [3, 19], [5, 17], [6, 16], [8, 14], [10, 17], [11, 21], [13, 19], [14, 17], [16, 16], [17, 19], [18, 24], [20, 23], [22, 24]].forEach(([s, n], i, l) => { const f = i === l.length - 1; acier(c, o, D + s * B, n, .15, f ? 1.4 : .42); if (i % 2 === 0) acier(c, o, D + s * B, n - (f ? 5 : 3), .065, f ? 1.3 : .34); });
        [[0, -21], [3, -14], [6, -21], [8, -16], [11, -9], [14, -14], [16, -21], [18, -14], [20, -14], [22, -21]].forEach(([s, n]) => basse(c, o, D + s * B, n, .2, s === 22 ? 1 : .3)); for (let i = 0; i < 22; i++) maraca(c, o, D + i * B, i % 4 === 2 ? .06 : .026); clapot(c, o, D + 22.5 * B, .08, .6);
      },
      party: (c, o, t) => {
        const B = .148; [[0, 12], [1.5, 16], [3, 14], [4, 9], [6, 11], [7, 14], [8, 12], [9.5, 7], [11, 9], [12, 16], [13, 14], [14, 11], [16, 12]].forEach(([s, n], i, l) => { const f = i === l.length - 1; acier(c, o, t + s * B, n, .15, f ? 1.3 : .42); if (i % 2 === 0 || f) acier(c, o, t + s * B, n - (f ? 5 : 3), .06, f ? 1.2 : .34); });
        [[0, -21], [3, -14], [4, -16], [7, -9], [8, -21], [11, -14], [12, -14], [14, -17], [16, -21]].forEach(([s, n]) => basse(c, o, t + s * B, n, .2, s === 16 ? .9 : .3));
        for (let i = 0; i < 16; i++) maraca(c, o, t + i * B, i % 4 === 2 ? .06 : .026); noise(c, o, t, 'bandpass', [500, 700], .7, .02, 2.2, .5); clapot(c, o, t + 16.4 * B, .06, .6);
      }
    };
  }
  return { make, quest, turn, band, fin, grande, passage, kit };
})();
Styles.add('piscine', {
  fonts: ['KPiscineChiffres', 'KPiscineTitre', 'KPiscineTexte'], long: 5, pane: true,
  make: Piscine.make, quest: Piscine.quest, turn: Piscine.turn, band: Piscine.band, fin: Piscine.fin, grande: Piscine.grande, passage: Piscine.passage, kit: Piscine.kit,
  fly: [720, 'cubic-bezier(.4, .2, .15, 1)'],
});
