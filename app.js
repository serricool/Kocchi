const VERSION = '2.2';
const KEY = 'kocchi';
const $ = id => document.getElementById(id);
const note = $('note');

/* ---------- Mémoire du téléphone ---------- */
let state = { places: [], status: {}, current: null, test: null };
let saveFailed = false;
const SAVE_FAILED = "Ton téléphone refuse d'enregistrer (navigation privée ou stockage plein). Lieux et score disparaîtront à la fermeture.";
function load() {
  try { Object.assign(state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* première ouverture */ }
  if (state.current && !byId(state.current)) state.current = null;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch { saveFailed = true; }
}
// Pendant un essai, les quêtes d'essai remplacent les vraies sans toucher à leur score.
const pool = () => state.test ? state.test.places : state.places;
const status = () => state.test ? state.test.status : state.status;
const byId = id => pool().find(p => p.id === id);
const count = s => pool().filter(p => status()[p.id] === s).length;
const todo = () => pool().filter(p => !status()[p.id]);
load();

/* ---------- Position et boussole ---------- */
let me = null;            // { lat, lng, acc, at, course }
let geoError = null;      // 'denied' | 'unavailable'
let compass = null;       // { deg, acc, at, beta } : cap du haut de l'écran, depuis le nord vrai
let compassDenied = false;
let running = false;
let watchId = null, watchAt = 0, wake = null, wakeAt = 0;

function startWatch() {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchAt = Date.now();
  watchId = navigator.geolocation.watchPosition(pos => {
    const c = pos.coords;
    const course = c.speed > 0.7 && Number.isFinite(c.heading) ? c.heading : null;
    me = { lat: c.latitude, lng: c.longitude, acc: c.accuracy, at: Date.now(), course, speed: c.speed > 0.3 ? c.speed : 0 };
    geoError = null;
    tick();
  }, err => {
    if (err.code === 1) { geoError = 'denied'; me = null; }
    else if (!me) geoError = 'unavailable';
    tick();
  }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
}

function onOrientation(e) {
  let deg;
  if (typeof e.webkitCompassHeading === 'number') {
    if (e.webkitCompassAccuracy < 0) return;
    deg = e.webkitCompassHeading;
  } else if (e.absolute && e.alpha !== null) deg = 360 - e.alpha;
  else return;
  const angle = (screen.orientation && screen.orientation.angle) || 0;
  compass = {
    deg: (deg + angle + (me ? Geo.declination(me) : 0) + 360) % 360,
    acc: e.webkitCompassAccuracy || 0, beta: Math.abs(e.beta || 0), at: Date.now()
  };
}

async function startSensors() {
  // iOS exige que la demande de boussole parte directement du toucher : aucun « await » avant elle.
  const D = window.DeviceOrientationEvent;
  let ask = null;
  if (D && D.requestPermission) ask = D.requestPermission().catch(() => 'denied');
  if (!navigator.geolocation) geoError = 'unavailable'; else startWatch();
  running = true;
  keepAwake();
  draw();
  compassDenied = ask ? (await ask) !== 'granted' : false;
  if (!compassDenied) {
    window.addEventListener('deviceorientation', onOrientation);
    if (!ask) window.addEventListener('deviceorientationabsolute', onOrientation);
  }
  tick();
}

async function keepAwake() {
  // Écran maintenu allumé seulement pendant une quête, pour la batterie.
  if (wake && !wake.released && mode() !== 'quest') { wake.release().catch(() => {}); wake = null; return; }
  if (!running || mode() !== 'quest' || document.hidden || !navigator.wakeLock || (wake && !wake.released) || Date.now() - wakeAt < 10000) return;
  wakeAt = Date.now();
  try { wake = await navigator.wakeLock.request('screen'); } catch { /* mode économie d'énergie */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !running) return;
  // Après un trajet, l'ancienne position guiderait au mauvais endroit : on attend la nouvelle.
  if (me && Date.now() - me.at > 30000) { me = null; picks = null; }
  tick();
  keepAwake();
  startWatch(); // iOS peut couper le GPS pendant que l'appli est cachée
});

// Cap utilisable : boussole, sinon direction de marche donnée par le GPS.
function heading() {
  if (compass && Date.now() - compass.at < 3000) return compass.deg;
  if (me && me.course !== null && Date.now() - me.at < 6000) return me.course;
  return null;
}

/* ---------- Petits outils d'affichage ---------- */
// Espace insécable devant la ponctuation double, pour ne pas la renvoyer à la ligne.
const nb = t => typeof t === 'string' ? t.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : t;
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== false && v !== null) n.setAttribute(k, v);
  }
  n.append(...kids.flat().filter(k => k !== null && k !== false && k !== undefined).map(nb));
  return n;
}
const btn = (label, fn, cls = '') => el('button', { type: 'button', class: cls, onclick: fn }, label);
function chevron(fn, label = 'Retour') {
  const b = btn('', fn, 'corner');
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  p.setAttribute('d', 'M15 4.5 7.5 12 15 19.5');
  svg.append(p);
  b.append(svg);
  b.setAttribute('aria-label', label);
  return b;
}
const put = (n, text) => { text = nb(text); if (n && n.textContent !== text) n.textContent = text; };
const say = text => { $('live').textContent = text; };
const plural = (n, one, many) => n + ' ' + (n > 1 ? many : one);
const far = d => Geo.metres(d).join(' ');
const label = p => [el('b', {}, p.name), p.desc && el('span', {}, p.desc)].filter(Boolean);
const mapsUrl = p => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=${me && Geo.distance(me, p) > 2000 ? 'transit' : 'walking'}`;

/* ---------- Couleurs : glace au loin, orange en approchant, rouge tout près ---------- */
const HEAT = [[25, [214, 18, 8]], [50, [220, 44, 8]], [58, [252, 104, 22]], [120, [255, 139, 30]], [220, [255, 180, 92]], [450, [246, 226, 198]], [800, [203, 233, 245]]];
function heat(d) {
  if (d <= HEAT[0][0]) return HEAT[0][1];
  for (let i = 1; i < HEAT.length; i++) {
    const [a, from] = HEAT[i - 1], [b, to] = HEAT[i];
    if (d <= b) return from.map((x, j) => x + (to[j] - x) * (d - a) / (b - a));
  }
  return HEAT[HEAT.length - 1][1];
}
const NAVY = '#07263f', WHITE = '#ffffff';
const rgb = c => `rgb(${c.map(Math.round).join(', ')})`;
const ink = d => d < 54 ? WHITE : NAVY;

/* ---------- Décompte : le GPS avance par à-coups, le nombre défile mètre par mètre ---------- */
const counts = new Map();
// Entre deux positions GPS (une par seconde), on prolonge la marche : même allure, même direction.
function here() {
  const age = Math.min(1500, Date.now() - me.at) / 1000;
  return me.speed && me.course !== null ? Geo.move(me, me.course, me.speed * age) : me;
}
function track(p) {
  const d = Geo.distance(here(), p), c = counts.get(p.id);
  if (!c) counts.set(p.id, { goal: d, v: d, way: 0 });
  // À l'arrêt, le GPS tremble : il faut 2 m pour changer de sens. En marche, aucun seuil.
  else if (me.speed || Math.sign(d - c.goal) === c.way || Math.abs(d - c.goal) >= 2) { c.way = Math.sign(d - c.goal); c.goal = d; }
}
function roll(dt) {
  counts.forEach(c => { c.v += (c.goal - c.v) * (1 - Math.exp(-dt / 300)); if (Math.abs(c.goal - c.v) < .3) c.v = c.goal; });
}
const seen = p => counts.has(p.id) ? counts.get(p.id).v : null;
// Place prise par le nombre : 2 chiffres en grand, 3 un peu moins, 4 et plus au loin.
const width = n => n.length < 3 ? 1 : n.length === 3 ? .676 : .44;
function digits(d) {
  if (d === null) return ['…', ''];
  if (d < 999.5) return [String(Math.round(d)), 'mètres'];
  const km = d / 1000;
  return [km < 9.95 ? km.toFixed(1).replace('.', ',') : Math.round(km).toLocaleString('fr-FR'), 'kilomètres'];
}

/* ---------- État de l'écran ---------- */
let page = null;          // null, 'menu', 'list' ou 'more'
let sel = null;           // lieu ouvert dans la fiche
let picks = null, pickedFrom = null, offset = 0;
let undo = null;          // { id, before } : dernière quête terminée ou passée
let held = null;
let wantTest = 0;         // heure de la demande d'essai, 0 sinon
let arrived = false;
let inSafari = false;     // il a choisi de rester dans Safari
let tab = 'todo', query = '';
let busy = false;         // une bande s'ouvre ou se referme
let told = null;          // { text, until } : message passager
let scrolled = 0;         // place dans la liste, pour y revenir
let keep = null;          // lieu que l'on vient de quitter : il reste parmi les trois
let settle = 0;

const mode = () => sel && byId(sel) ? 'place'
  : state.current && running ? 'quest'
  : navigator.standalone === false && !inSafari && !running ? 'install'
  : !pool().length && !wantTest ? 'setup'
  : !running ? 'ready' : 'choose';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const play = (n, frames, ms, more = {}) => n.animate(frames, { duration: calm.matches ? 1 : ms, fill: 'both', easing: 'ease', ...more });

const LAYERS = ['choose', 'quest', 'sheet', 'page'];
const current = () => LAYERS.map($).find(n => !n.hidden);
// Fondu : les textes s'effacent, le fond glisse d'une couleur à l'autre, les nouveaux textes arrivent.
function ghost() {
  const from = current();
  if (!from) return null;
  const copy = from.cloneNode(true), a = [from, ...from.querySelectorAll('*')], b = [copy, ...copy.querySelectorAll('*')];
  b.forEach((n, i) => { n.removeAttribute('id'); if (a[i].id) n.dataset.was = a[i].id; if (a[i].style.cssText) n.style.cssText = a[i].style.cssText; });
  // Sans leurs identifiants, les copies perdraient leur mise en page : on fige l'image à l'écran.
  b.forEach((n, i) => { if (i && (a[i].id || a[i] instanceof SVGElement)) freeze(a[i], n); });
  freeze(from, copy);
  copy.style.lineHeight = 1.25; // sans unité, pour que chaque texte garde le sien
  copy.inert = true;
  copy.setAttribute('aria-hidden', 'true');
  copy.classList.add('ghost');
  return { copy, top: from.scrollTop };
}
const KEEP = ['position', 'top', 'left', 'right', 'bottom', 'width', 'height', 'margin', 'padding', 'display', 'flexDirection', 'justifyContent', 'alignItems', 'gap', 'background', 'color', 'fontSize', 'fontWeight', 'fontFamily', 'letterSpacing', 'lineHeight', 'fontVariantNumeric', 'textAlign', 'textIndent', 'transform', 'opacity', 'overflow', 'fill', 'stroke', 'strokeWidth', 'strokeLinecap', 'strokeLinejoin', 'whiteSpace', 'visibility'];
function freeze(from, to) {
  const s = getComputedStyle(from);
  KEEP.forEach(k => { to.style[k] = s[k]; });
}
const grounds = n => { const bands = n.querySelectorAll('.band'), bg = n.querySelector('#qbg, [data-was=qbg]'); return bands.length ? [...bands] : [bg || n]; };
const cold = n => { const [r, , b] = getComputedStyle(grounds(n)[0]).backgroundColor.match(/[\d.]+/g); return +b > +r; };
function hush() {
  document.body.classList.add('settling');
  clearTimeout(settle);
  settle = setTimeout(() => document.body.classList.remove('settling'), 500);
}
function melt(g) {
  const to = current();
  if (!g || !to) return;
  document.body.append(g.copy);
  // Un double toucher ne doit pas agir sur l'écran suivant.
  hush();
  g.copy.scrollTop = g.top;
  const texts = n => n.id === 'choose' || n.dataset.was === 'choose' ? n.querySelectorAll('.in, nav') : [...n.children].filter(k => k.id !== 'qbg' && k.dataset.was !== 'qbg');
  texts(g.copy).forEach(n => play(n, { opacity: [getComputedStyle(n).opacity, 0] }, 220));
  const inn = [...texts(to)].map(n => play(n, { opacity: [0, n.id === 'arrow' ? n.style.opacity || 1 : 1] }, 320, { delay: calm.matches ? 0 : 260, fill: 'backwards' }));
  // Du bleu à l'orange, un fondu direct donne un beige terne : on passe par un blanc chaud.
  g.copy.querySelectorAll('.go, .second').forEach(n => play(n, { background: [getComputedStyle(n).backgroundColor, '#fff4e6'] }, 160));
  to.querySelectorAll('.go, .second').forEach(n => play(n, { background: ['#fff4e6', getComputedStyle(n).backgroundColor] }, 320, { delay: calm.matches ? 0 : 260, fill: 'backwards' }));
  if (cold(g.copy) !== cold(to)) [...document.querySelectorAll('.ghost')].flatMap(grounds).forEach(n => play(n, { background: [getComputedStyle(n).backgroundColor, '#fff4e6'] }, 260));
  play(g.copy, { opacity: [1, 0] }, 600).finished.then(() => g.copy.remove(), () => g.copy.remove());
  return inn;
}

let was = '', drawing = false;
function draw(plain) {
  const m = mode(), key = page || m, g = plain === true || (was === key && key !== 'choose' && key !== 'place') ? null : ghost();
  was = key;
  if (page) {
    $('page').replaceChildren(...pages[page]());
    show('page');
  } else if (m === 'quest') {
    show('quest');
    nameIt(byId(state.current));
  } else if (m === 'choose') {
    box = '';
  } else {
    fillSheet(sheets[m]());
  }
  drawing = true;
  tick();
  paint(0);
  drawing = false;
  melt(g);
}
// Le nom tient toujours dans sa zone : deux lignes au plus, et un texte un peu plus petit s'il le faut.
function nameIt(p) {
  const zone = $('qname'), full = parseFloat(getComputedStyle(document.documentElement).fontSize);
  zone.replaceChildren(...label(p));
  put($('qemo'), p.emoji);
  zone.classList.toggle('solo', !p.desc);
  let size = full;
  [...zone.children].forEach((n, i) => {
    const fits = lines => n.scrollWidth <= zone.clientWidth && n.offsetHeight <= size * 1.25 * lines + 2;
    n.style.fontSize = size + 'px';
    while (size > 12 && !fits(i ? 1 : 2)) n.style.fontSize = (size -= .5) + 'px';
  });
}
function show(id) { LAYERS.forEach(l => { $(l).hidden = l !== id; }); }
function fillSheet(kids) {
  $('sheet').style.background = '';
  $('sheet').style.color = '';
  $('sheet').replaceChildren(...kids.filter(Boolean));
  show('sheet');
  $('sheet').scrollTop = 0;
}
function open(p) {
  page = p;
  sel = null;
  draw();
  $('page').scrollTop = 0;
}
function tell(text) { told = { text, until: Date.now() + 3000 }; tick(); setTimeout(tick, 3100); }
addEventListener('pointerdown', () => { if (told) { told = null; tick(); } }, true);

/* ---------- Écrans de départ et fiche d'un lieu ---------- */
const mid = (...kids) => el('div', { class: 'mid' }, ...kids);
const menuBtn = () => btn('Menu', () => open('menu'), 'menu');
const sheets = {
  // Dans Safari : d'abord l'icône, car elle a son propre stockage et s'ouvre en plein écran.
  install: () => [
    mid(el('h1', {}, "Mets Kocchi! sur ton écran d'accueil"),
      el('ol', {}, ...['Touche Partager (carré avec une flèche vers le haut, parfois rangé sous « … »).', "Choisis « Sur l'écran d'accueil ». Si une option pour l'ouvrir comme app web apparaît, laisse-la activée.", "Ouvre Kocchi! depuis son icône, puis importe tes lieux là-bas."].map(t => el('li', {}, t)))),
    btn('Continuer dans Safari', () => { inSafari = true; draw(); }, 'second')],

  setup: () => [
    mid(el('h1', { class: 'big word' }, 'Kocchi!'), el('p', {}, 'こっち, « par ici »')),
    btn('Importer mes lieux', () => $('file').click(), 'go'),
    btn('Essayer autour de moi', startTest, 'second')],

  ready: () => {
    const p = state.current && byId(state.current);
    return [
      menuBtn(),
      p ? mid(el('h1', {}, p.name), p.desc && el('p', {}, p.desc))
        : mid(el('p', { class: 'big' }, String(todo().length)), el('p', {}, el('b', {}, todo().length > 1 ? 'lieux à découvrir' : 'lieu à découvrir'))),
      btn(p ? 'Reprendre' : 'Démarrer', startSensors, 'go')];
  },

  place: () => {
    const p = byId(sel), done = !!status()[p.id];
    return [
      chevron(() => { open('list'); $('page').scrollTop = scrolled; }),
      mid(el('p', { class: 'big', id: 'pnum' }), el('p', { id: 'pdir' }), el('p', { class: 'label' }, ...label(p)), p.note && el('p', {}, p.note)),
      btn('Y aller', () => take(p), 'go'),
      btn(done ? 'Remettre à faire' : 'Déjà faite', () => {
        if (done) delete status()[p.id]; else status()[p.id] = 'done';
        undo = null;
        picks = null;
        sel = null;
        save();
        draw();
      }, 'second')];
  }
};

/* ---------- Menu, lieux, et suppléments d'une quête ---------- */
const fold = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const item = (text, value, fn) => el(fn ? 'button' : 'div', { class: 'item', ...(fn ? { type: 'button', onclick: fn } : {}) }, el('span', {}, text), value && el('span', { class: 'value' }, value));
const pages = {
  menu: () => [
    chevron(() => open(null)),
    el('h1', {}, 'Menu'),
    pool().length ? item(state.test ? "Quêtes d'essai" : 'Lieux', `${count('done')} / ${pool().length}`, () => open('list')) : null,
    item('Importer un fichier', '', () => $('file').click()),
    state.places.length ? item('Enregistrer une sauvegarde', '', backup) : null,
    state.test || wantTest ? item("Finir l'essai", '', endTest) : item("3 quêtes d'essai autour de moi", '', startTest),
    state.places.length ? item('Effacer mes lieux et mon score', '', askErase) : null,
    el('p', { class: 'fine' }, "Supprimer l'icône efface tout : pense à la sauvegarde."),
    el('p', { class: 'fine' }, `Version ${VERSION}. Rien ne quitte ton iPhone, sauf si tu ouvres Google Maps.`)
  ].filter(Boolean),
  list: () => {
    const rows = el('div'), tabs = el('div', { class: 'segments' });
    const fill = () => {
      tabs.replaceChildren(...[['todo', 'À faire', todo().length], ['done', 'Faites', count('done')], ['skip', 'Passées', count('skip')]].map(([k, name, n]) =>
        el('button', { type: 'button', 'aria-pressed': String(tab === k), onclick: () => { tab = k; fill(); } }, `${name} ${n}`)));
      const q = fold(query.trim());
      const list = pool().filter(p => (status()[p.id] || 'todo') === tab && fold(`${p.name} ${p.desc} ${p.emoji} ${p.note}`).includes(q));
      if (me) list.sort((a, b) => Geo.distance(me, a) - Geo.distance(me, b));
      rows.replaceChildren(...list.map(p => item(`${p.emoji} ${p.name}`, me && far(Geo.distance(me, p)), () => { page = null; sel = p.id; scrolled = $('page').scrollTop; draw(); })));
      if (!list.length) rows.append(item(q ? 'Aucun lieu trouvé' : 'Rien ici'));
    };
    fill();
    return [
      chevron(() => open('menu')),
      el('h1', {}, state.test ? 'Essai' : 'Lieux'),
      el('input', { type: 'search', placeholder: 'Rechercher', 'aria-label': 'Rechercher un lieu', value: query, oninput: e => { query = e.target.value; fill(); } }),
      tabs, rows];
  },
  more: () => {
    const p = byId(state.current);
    return [
      chevron(() => open(null)),
      el('h1', {}, p.name),
      p.desc && el('p', {}, p.desc),
      p.note && el('p', {}, p.note),
      item('Passer ce lieu', '', () => { page = null; leave('skip'); }),
      el('a', { class: 'item', href: mapsUrl(p), target: '_blank', rel: 'noopener noreferrer' }, 'Ouvrir dans Google Maps'),
      item('Menu', '', () => open('menu'))].filter(Boolean);
  }
};

/* ---------- Actions ---------- */
function reset() { arrived = false; offset = 0; picks = null; counts.clear(); }
function begin(p) {
  wantTest = 0;
  state.current = p.id;
  sel = null;
  page = null;
  undo = null;
  arrived = false;
  save();
}
function take(p) {
  begin(p);
  reset();
  if (running) draw(); else startSensors();
}
// La bande touchée s'étend et pousse les autres dehors ; au retour, le même film à l'envers.
function stretch(band, back) {
  busy = true;
  const q = $('quest'), all = [...$('bands').children], H = $('bands').getBoundingClientRect().bottom, inner = band.querySelector('.in'), n = band.querySelector('.big');
  document.body.classList.add('busy');
  // Sous le doigt, la bande est un peu réduite : on mesure à taille réelle, sinon le nombre arrive de travers.
  const pressed = getComputedStyle(inner).scale;
  inner.style.transition = 'none';
  inner.style.scale = 1;
  band.classList.remove('hit');
  $('choose').hidden = false;
  q.hidden = false;
  q.classList.add('flying');
  paint(0);
  const at = parseFloat(band.style.top), end = at + parseFloat(band.style.height), pad = parseFloat(getComputedStyle(inner).bottom);
  nameIt(byId(band.dataset.id));
  const goal = H - $('qname').getBoundingClientRect().bottom, a = n.getBoundingClientRect();
  // Taille finale du nombre, sans attendre la fin de sa propre transition.
  const z = width($('num').textContent), big = parseFloat(getComputedStyle($('num')).fontSize) * z / parseFloat(getComputedStyle(n).fontSize);
  const box = $('num').getBoundingClientRect(), dy = box.top + box.height / 2 - (a.top + a.height / 2 + H - band.getBoundingClientRect().bottom - (goal - pad));
  const dx = innerWidth / 2 - .0225 * parseFloat(getComputedStyle($('num')).fontSize) * z - (a.left + a.width / 2), // même retrait que #num, dont les chiffres sont serrés
     o = { easing: 'cubic-bezier(.35, .75, .15, 1)', direction: back ? 'reverse' : 'normal' }, ms = 620;
  const from = band.style.background, moves = all.map(b => {
    const t = parseFloat(b.style.top), h = parseFloat(b.style.height);
    return b === band ? play(b, { top: [t + '%', '0%'], height: [h + '%', '100%'], background: [from, $('qbg').style.background], zIndex: [1, 1] }, ms, o)
      : play(b, { top: [t + '%', (t < at ? t - at : t + 100 - end) + '%'] }, ms, o);
  });
  if (pressed !== 'none') moves.push(play(inner, { scale: [pressed, 1] }, 200, { easing: 'ease-out' }));
  moves.push(play(inner, { bottom: [pad + 'px', goal + 'px'] }, ms, o));
  moves.push(play(n, { transform: ['none', `translate(${dx}px, ${dy}px) scale(${big})`] }, ms, o));
  band.querySelectorAll('.side, .km').forEach(x => moves.push(play(x, { opacity: [1, 0, 0, 0] }, ms, o)));
  // Le choix est la page de gauche, la flèche celle de droite : ce qui leur est propre glisse dans ce sens.
  moves.push(play($('top'), { opacity: [1, 0, 0], transform: ['none', 'translateX(-60vw)'] }, ms, o));
  const text = band.querySelector('.label'), same = Math.abs(text.offsetHeight - $('qname').offsetHeight) < 1 && $('qname').firstChild.style.fontSize === getComputedStyle(text.firstChild).fontSize;
  if (same) $('qname').style.visibility = 'hidden';
  else moves.push(play(text, { opacity: [1, 0] }, ms, o), play($('qname'), { opacity: [0, 1], transform: [`translateY(${text.getBoundingClientRect().bottom - $('qname').getBoundingClientRect().bottom}px)`, 'none'] }, ms, o));
  [...q.children].filter(x => !['qbg', 'num', 'qname'].includes(x.id)).forEach(x => moves.push(play(x, { opacity: [0, x.id === 'arrow' ? x.style.opacity || 1 : 1], transform: ['translateX(60vw)', 'none'] }, ms, o)));
  Promise.all(moves.map(x => x.finished)).catch(() => {}).then(() => {
    q.classList.remove('flying');
    $('qname').style.visibility = '';
    show(back ? 'choose' : 'quest');
    moves.forEach(x => x.cancel());
    inner.style.scale = inner.style.transition = '';
    document.body.classList.remove('busy');
    busy = false;
    tick();
    paint(0);
  });
}
function pick(p, band) {
  if (busy) return;
  begin(p);
  was = 'quest';
  counts.forEach((c, id) => { if (id !== p.id) counts.delete(id); });
  tickQuest();
  put($('hint'), advice());
  keepAwake();
  stretch(band, false);
}
function goBack() {
  if (busy) return;
  const p = byId(state.current), g = ghost();
  state.current = null;
  arrived = false;
  // Peu de chemin fait : on retrouve les mêmes bandes. Sinon, les trois plus proches, dont le lieu quitté.
  if (picks && me && picks.some(x => x.id === p.id) && Geo.distance(pickedFrom, me) < 150) pickedFrom = { ...me };
  else { picks = null; offset = 0; }
  keep = p.id;
  save();
  keepAwake();
  draw(true);
  const band = [...$('bands').children].find(b => b.dataset.id === p.id);
  if (band && !$('choose').hidden) stretch(band, true); else melt(g);
}
$('back').addEventListener('click', goBack);
// Un glissement du doigt vers la droite ramène aussi à la page des lieux.
let touch = null;
$('quest').addEventListener('touchstart', e => { touch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
$('quest').addEventListener('touchend', e => {
  if (!touch || page) return;
  const t = e.changedTouches[0], dx = t.clientX - touch.x, dy = Math.abs(t.clientY - touch.y);
  touch = null;
  if (dx > 70 && dy < dx / 2) goBack();
}, { passive: true });
$('more').addEventListener('click', () => { if (!busy) open('more'); });
$('done').addEventListener('click', () => { if (!busy) leave('done'); });

function leave(mark) {
  const p = byId(state.current), before = status()[p.id];
  undo = { id: p.id, before };
  const book = state.test || state;
  if (mark === 'done' && before !== 'done') book.trio = [...(book.trio || []), p.id];
  if (before !== 'done') status()[p.id] = mark; // passer une quête déjà faite ne retire pas le point
  state.current = null;
  const trio = (book.trio || []).map(byId).filter(Boolean), party = trio.length >= 3 && !calm.matches;
  if (trio.length >= 3) book.trio = [];
  say(trio.length >= 3 ? 'Trois lieux découverts' : mark === 'done' ? 'Quête terminée' : 'Quête passée');
  if (!party) { save(); reset(); return draw(); }
  // Trois lieux terminés, même en plusieurs jours : la fête, puis les trois suivants dessous.
  state.current = p.id;
  busy = true;
  document.body.classList.add('busy');
  save();
  Fete.run({ trio, score: count('done'), total: pool().length }, () => {
    busy = false;
    document.body.classList.remove('busy');
    state.current = null;
    save();
    reset();
    draw(true);
  });
}
function undoLast() {
  const book = state.test || state;
  book.trio = (book.trio || []).filter(id => id !== undo.id);
  if (undo.before) status()[undo.id] = undo.before; else delete status()[undo.id];
  state.current = undo.id;
  undo = null;
  save();
  reset();
  draw();
}
function startTest() {
  if (wantTest) return open(null);
  wantTest = Date.now();
  held = state.current; // la vraie quête attend la fin de l'essai
  state.current = null;
  page = null;
  sel = null;
  undo = null;
  reset();
  if (running) draw(); else startSensors();
}
function makeTest() {
  wantTest = 0;
  undo = null;
  const start = Math.random() * 360;
  state.test = {
    held, status: {},
    places: [80, 150, 250].map((d, i) => ({
      id: 'essai-' + (i + 1), ...Geo.move(me, start + i * 120, d), emoji: '🎯', name: 'Essai ' + (i + 1),
      desc: '', note: "Point au hasard. S'il tombe dans un bâtiment ou un jardin, arrête-toi devant."
    }))
  };
  state.current = null;
  save();
}
function endTest() {
  state.current = state.test ? state.test.held : held;
  if (state.current && !state.places.some(p => p.id === state.current)) state.current = null;
  state.test = null;
  wantTest = 0;
  held = null;
  undo = null;
  page = null;
  sel = null;
  save();
  reset();
  draw();
}
// Une question, deux réponses : confirm() bloquerait la page.
function askErase(e) {
  const row = e.currentTarget;
  row.replaceWith(el('div', { class: 'ask' }, el('span', {}, 'Tout effacer ?'), el('span', {},
    btn('Non', () => open('menu')), btn('Oui, effacer', eraseAll, 'danger'))));
  hush();
}
function eraseAll() {
  state = { places: [], status: {}, current: null, test: null, trio: [] };
  wantTest = 0;
  undo = null;
  save();
  reset();
  open(null);
}
async function backup() {
  const name = `kocchi-sauvegarde-${new Date().toLocaleDateString('sv')}.json`;
  const file = new File([JSON.stringify({ kocchi: 1, places: state.places, status: state.status })], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file), a = el('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function readBackup(text) {
  const b = JSON.parse(text), str = v => typeof v === 'string' ? v : '';
  const places = b.places.filter(p => p && typeof p.id === 'string' && Number.isFinite(p.lat) && Number.isFinite(p.lng) && p.name)
    .map(p => ({ id: p.id, lat: p.lat, lng: p.lng, emoji: str(p.emoji) || '📍', name: String(p.name), desc: str(p.desc), note: str(p.note) }));
  const marks = Object.entries(b.status || {}).filter(([, v]) => v === 'done' || v === 'skip');
  return { places, ignored: 0, marks };
}
$('file').addEventListener('change', async () => {
  const input = $('file'), f = input.files[0];
  if (!f) return;
  let res = { places: [], ignored: 0 };
  try {
    const text = await f.text();
    res = text.trimStart().startsWith('{') ? readBackup(text) : Geo.parsePlaces(text);
  } catch { /* fichier illisible */ }
  input.value = '';
  page = null;
  sel = null;
  if (!res.places.length) {
    draw();
    return tell("Aucun lieu dans ce fichier. Il faut le CSV de tes lieux, ou une sauvegarde de l'appli.");
  }
  // Fusion : un petit fichier de nouveautés complète la liste, la progression est gardée.
  const merged = new Map(state.places.map(p => [p.id, p])), before = merged.size;
  // Une ligne « ❌ Nom » retire le lieu placé au même endroit.
  let gone = 0;
  res.places = res.places.filter(p => {
    if (p.emoji !== '❌') return true;
    if (merged.delete(p.id)) gone++;
    delete state.status[p.id];
    if (state.current === p.id) state.current = null;
    return false;
  });
  res.places.forEach(p => merged.set(p.id, p));
  state.places = [...merged.values()];
  (res.marks || []).forEach(([id, v]) => { if (merged.has(id) && state.status[id] !== 'done') state.status[id] = v; });
  if (state.test || wantTest) { state.current = (state.test ? state.test.held : held) || null; state.test = null; wantTest = 0; held = null; }
  undo = null;
  save();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  const said = (merged.size > before ? `${plural(merged.size - before, 'lieu ajouté', 'lieux ajoutés')}, ${merged.size} au total.` : `${plural(res.places.length, 'lieu', 'lieux')} à jour, score gardé.`) +
    (gone ? ` ${plural(gone, 'lieu retiré', 'lieux retirés')}.` : '') +
    (res.ignored ? ` ${plural(res.ignored, 'ligne sans position ignorée', 'lignes sans position ignorées')}.` : '');
  reset();
  draw();
  tell(said);
});

/* ---------- Mise à jour en direct ---------- */
function gpsText() {
  if (geoError === 'denied') return "Position refusée. Autorise-la : Réglages, Confidentialité, Service de localisation, Sites web Safari. Puis rouvre Kocchi!";
  if (geoError === 'unavailable' && !me) return "Position introuvable. Sors à ciel ouvert, je continue d'essayer.";
  if (!me) return 'Je cherche ta position…';
  const age = Math.round((Date.now() - me.at) / 1000);
  if (age > 30) return `Signal GPS perdu depuis ${age} s.`;
  if (me.acc > 1000) return "Position approximative. Active « Position exacte » dans Réglages, Service de localisation, Sites web Safari.";
  if (me.acc > 60) return `GPS précis à ${Math.round(me.acc)} m seulement.`;
  return '';
}
function whereTo(p) {
  const b = Geo.bearing(me, p), h = heading();
  return h === null ? Geo.cardinal(b) : Geo.side(Geo.turn(b - h));
}

let box = '';             // ce que montre l'écran de choix
function message(key, build) {
  if (box === key) return;
  box = key;
  fillSheet([menuBtn(), ...build()]);
}
function tickChoose() {
  if (wantTest) {
    // Points posés seulement quand la position est fiable, sinon ils tombent trop loin.
    if (me && (me.acc <= 40 || (Date.now() - wantTest > 25000 && me.acc <= 150))) { makeTest(); picks = null; return draw(); }
    message('wait', () => [mid(el('h1', {}, "J'attends une position précise"), el('p', { id: 'wait' })), btn('Annuler', endTest, 'second')]);
    return put($('wait'), me ? `${Math.round(me.acc)} m pour l'instant. Sors à ciel ouvert.` : 'Sors à ciel ouvert.');
  }
  if (!me) return message('gps', () => [mid(el('h1', {}, geoError ? 'Pas de position' : 'Je cherche ta position…'))]);
  // La liste ne change que si tu as vraiment bougé : elle ne saute pas sous ton doigt.
  const moved = picks && (Geo.distance(pickedFrom, me) > Math.max(50, me.acc) || pickedFrom.acc > me.acc * 3 + 20);
  if (!picks || moved || !['bands', 'away', 'empty'].includes(box)) {
    const before = picks && picks.map(p => p.id).join();
    if (moved) offset = 0;
    if (!picks || moved) {
      const all = todo().map(p => [Geo.distance(me, p), p]).sort((a, b) => a[0] - b[0]);
      // Seulement la région où tu es : à Tokyo, « 3 autres » ne va pas jusqu'à Kyoto.
      const region = all.filter(x => x[0] < 50000), list = (region.length ? region : all).map(x => x[1]);
      if (offset >= list.length) offset = 0;
      picks = list.slice(offset, offset + 3);
      const left = list.find(p => p.id === keep);
      if (left && !offset && !picks.includes(left)) picks[picks.length - 1] = left;
      keep = null;
      picks.total = list.length;
      pickedFrom = { ...me };
    }
    const near = picks[0] && Geo.distance(me, picks[0]);
    if (!picks.length) {
      box = '';
      message('empty', () => [mid(el('p', { class: 'big' }, String(count('done'))), el('p', {}, el('b', {}, count('done') > 1 ? 'lieux découverts' : 'lieu découvert')),
        el('p', {}, count('skip') ? 'Les quêtes passées sont dans Lieux.' : 'Tu les as tous faits.')),
        undo && btn('Annuler la dernière', undoLast, 'second'), state.test && btn("Finir l'essai", endTest, 'go')]);
    } else if (near > 50000 && !state.test) {
      box = '';
      message('away', () => [mid(el('p', { class: 'big' }, digits(near)[0]), el('p', {}, el('b', {}, 'kilomètres jusqu’à ton lieu le plus proche')), el('p', {}, 'En attendant, essaie la flèche là où tu es.')), btn("3 quêtes d'essai", startTest, 'go')]);
    } else if (box !== 'bands' || before !== picks.map(p => p.id).join()) {
      const g = drawing ? null : ghost();
      box = 'bands';
      buildBands();
      show('choose');
      if (g) paint(0);
      melt(g);
    }
  }
  if (box === 'bands') picks.forEach((p, i) => { track(p); put($('bands').children[i].querySelector('.dir'), whereTo(p)); });
}
function buildBands() {
  counts.clear();
  // La première bande est un peu plus haute : elle porte la ligne du menu.
  const n = picks.length, first = n > 1 ? (100 - 8) / n + 8 : 100, rest = (100 - first) / Math.max(1, n - 1);
  $('bands').replaceChildren(...picks.map((p, i) => {
    track(p);
    const b = el('button', { type: 'button', class: 'band', 'data-id': p.id, onclick: () => pick(p, b) },
      el('span', { class: 'in' }, el('span', { class: 'row' }, el('span', { class: 'big' }), el('span', { class: 'km' }), el('span', { class: 'side' }, el('i', { class: 'emo' }, p.emoji), el('span', { class: 'dir' }))), el('span', { class: 'label' }, ...label(p))));
    b.style.top = (i ? first + rest * (i - 1) : 0) + '%';
    b.style.height = (i ? rest : first) + '%';
    return b;
  }));
  const more = picks.total > 3 && (offset + 3 < picks.total ? '3 autres' : 'Au plus près');
  $('top').replaceChildren(...[
    el('span', { class: 'score' }, `${count('done')} / ${pool().length}`),
    undo && btn('Annuler', undoLast),
    state.test ? btn("Finir l'essai", endTest) : more && btn(more, () => { if (busy) return; const g = ghost(); offset += 3; picks = null; box = ''; tick(); paint(0); melt(g); }),
    btn('Menu', () => { if (!busy) open('menu'); })].filter(Boolean));
}

function tickQuest() {
  const p = byId(state.current);
  if (!me) return;
  track(p);
  const d = Geo.distance(me, p), reach = Math.max(20, Math.min(me.acc, 40)), before = arrived;
  arrived = me.acc <= 50 && d < (arrived ? reach * 1.6 : reach);
  if (arrived && !before) say('Tu y es');
}
// Conseil sous le nombre : seulement quand la flèche ne suffit pas.
function advice() {
  const problem = gpsText();
  if (problem) return problem;
  if (arrived) return 'Tu y es, regarde autour';
  const p = byId(state.current), live = compass && Date.now() - compass.at < 3000;
  if (heading() === null) return `${Geo.cardinal(Geo.bearing(me, p))[0].toUpperCase()}${Geo.cardinal(Geo.bearing(me, p)).slice(1)}. ` + (compassDenied ? 'Boussole refusée : rouvre l’appli pour l’accepter, ou marche.' : 'Marche quelques mètres, la flèche arrive.');
  if (live && compass.beta > 65 && compass.beta < 115) return 'Tiens ton iPhone plus à plat.';
  if (live && compass.acc > 30) return 'Boussole imprécise : dessine un 8 avec ton iPhone.';
  if (Geo.distance(me, p) > 2000) return "Prends un train, je te guide à l'arrivée.";
  return '';
}

function tick() {
  if (busy) return;
  const m = mode();
  if (running && m === 'choose' && !page) tickChoose();
  if (running && m === 'quest') { tickQuest(); put($('hint'), advice()); put($('way'), me ? whereTo(byId(state.current)) : ''); }
  if (m === 'place' && !page) {
    const p = byId(sel);
    if (me) track(p);
    put($('pdir'), me && Geo.distance(me, p) < 50000 ? whereTo(p) : '');
  }
  if (told && Date.now() > told.until) told = null;
  const t = nb(saveFailed ? SAVE_FAILED : told ? told.text : running && !page && (m === 'choose' || m === 'place') ? gpsText().replace('Je cherche ta position…', '') : '');
  $('note').hidden = !t;
  put($('note'), t);
  // Un message passager passe par-dessus ; un problème qui dure pousse l'écran, pour ne cacher aucun bouton.
  const push = t && (saveFailed || !told);
  document.body.classList.toggle('noted', !!push);
  document.documentElement.style.setProperty('--note', push ? $('note').offsetHeight + 'px' : '0px');
}
setInterval(() => {
  if (!running || document.hidden) return;
  keepAwake();
  if (Date.now() - Math.max(me ? me.at : 0, watchAt) > 30000 && geoError !== 'denied') startWatch();
  tick();
}, 500);

// À chaque image : le décompte, la couleur qui en découle, et l'unique flèche, par le chemin le plus court.
let last = 0, shown = null;
function paint(dt) {
  const m = mode();
  if (me && counts.size) counts.forEach((c, id) => { const p = byId(id); if (p) track(p); });
  roll(dt);
  if (!$('choose').hidden && box === 'bands' && picks) picks.forEach((p, i) => {
    const b = $('bands').children[i], d = seen(p);
    if (!b || d === null) return;
    const [n, u] = digits(d);
    put(b.querySelector('.big'), n);
    put(b.querySelector('.km'), u === 'mètres' ? '' : 'km');
    b.style.background = rgb(heat(d));
    b.style.color = ink(d);
    if (!i) $('top').style.color = ink(d);
  });
  if (m === 'place' && !page && $('pnum')) {
    const d = seen(byId(sel)), [n, u] = digits(d);
    if (!$('pnum').firstChild) $('pnum').append(el('span'), el('small'));
    put($('pnum').firstChild, d === null ? '' : n);
    put($('pnum').lastChild, d === null ? '' : u === 'mètres' ? 'm' : 'km');
    if (d !== null) { $('sheet').style.background = rgb(heat(d)); $('sheet').style.color = ink(d); }
  }
  if (m === 'quest' && !$('quest').hidden) {
    const p = byId(state.current), d = me ? seen(p) : null, [n, u] = digits(d), h = heading(), on = me && h !== null && !arrived;
    put($('num'), n);
    put($('unit'), u);
    $('num').style.transform = `scale(${width(n)})`;
    // Position perdue : la dernière couleur reste.
    if (d !== null || !$('qbg').style.background) { $('qbg').style.background = rgb(heat(d === null ? 800 : d)); $('quest').style.color = ink(d === null ? 800 : d); }
    $('arrow').style.opacity = on ? 1 : 0;
    if (on) {
      const goal = Geo.bearing(me, p) - h;
      shown = shown === null ? goal : shown + Geo.turn(goal - shown) * (1 - Math.exp(-dt / 120));
      $('arrow').firstElementChild.style.transform = `rotate(${shown.toFixed(1)}deg)`;
    }
  } else if (m !== 'quest') shown = null;
  // Le bas de l'écran déborde parfois sur iPhone : le fond de la page prend la couleur d'à côté.
  const low = !$('quest').hidden && !busy ? $('qbg') : !$('choose').hidden ? $('bands').lastElementChild : null;
  document.body.style.background = low ? low.style.background : '';
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(100, now - last);
  last = now;
  if (!document.hidden) paint(dt);
}

/* ---------- Retour visuel : tout bouton répond dès que le doigt se pose ---------- */
document.addEventListener('pointerdown', e => {
  const b = e.target.closest && e.target.closest('button, a');
  if (!b) return;
  const at = Date.now();
  b.classList.add('hit');
  // Un toucher très bref reste visible.
  const off = () => { removeEventListener('pointerup', off); removeEventListener('pointercancel', off); setTimeout(() => b.classList.remove('hit'), Math.max(0, 170 - (Date.now() - at))); };
  addEventListener('pointerup', off);
  addEventListener('pointercancel', off);
});

/* ---------- Démarrage ---------- */
// Page ouverte deux fois : la plus récente fait foi.
function sync() {
  if (wantTest) return; // la vraie quête est mise de côté, le téléphone ne le sait pas encore
  if (saveFailed) return; // la mémoire de la page est plus à jour que celle du téléphone
  const before = JSON.stringify(state);
  load();
  if (JSON.stringify(state) !== before) { page = null; sel = null; undo = null; reset(); draw(); }
}
window.addEventListener('storage', e => { if (e.key === KEY) sync(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
draw(true);
requestAnimationFrame(frame);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
