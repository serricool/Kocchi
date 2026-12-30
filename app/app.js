/* © 2026 Léo Fournier. All rights reserved. */
const VERSION = '3.5.6';
const KEY = 'kocchi';
const $ = id => document.getElementById(id);
const note = $('note');

/* ---------- Mémoire du téléphone ---------- */
let state = { places: [], status: {}, current: null, test: null };
let saveFailed = false;
// Des listes toujours lisibles, même si l'enregistrement ou le fichier est abîmé.
function propres(lists) {
  const vues = new Set(['vrac']);
  return (Array.isArray(lists) ? lists : []).filter(l => l && typeof l.id === 'string' && l.id && typeof l.name === 'string' && l.name.trim() && !vues.has(l.id) && vues.add(l.id)).map(l => ({ id: l.id, name: [...l.name.trim()].slice(0, 40).join('') }));
}
const pareil = (a, b) => a.normalize('NFC').toLowerCase() === b.normalize('NFC').toLowerCase(); // deux noms de liste
function load() {
  try {
    const lu = localStorage.getItem(KEY);
    if (lu === null) return; // première ouverture, ou mémoire vidée par le téléphone : on garde ce qui est à l'écran
    state = { places: [], status: {}, current: null, test: null, ...JSON.parse(lu) }; // tout est relu : ce qu'un autre onglet a effacé ne revient pas
  } catch { /* enregistrement illisible */ }
  if (!Array.isArray(state.places)) state.places = [];
  if (!state.status || typeof state.status !== 'object') state.status = {};
  if (state.lists) state.lists = propres(state.lists);
  if (state.dans && (typeof state.dans !== 'object' || Array.isArray(state.dans))) state.dans = {};
  if (state.current && !byId(state.current)) state.current = null;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch { saveFailed = true; }
}
// Pendant un essai, les quêtes d'essai remplacent les vraies sans toucher à leur score.
const pool = () => state.test ? state.test.places : state.places;
const status = () => state.test ? state.test.status : state.status;
const byId = id => pool().find(p => p.id === id);
const count = (s, l = pool()) => l.filter(p => status()[p.id] === s).length;
const todo = (l = pool()) => l.filter(p => !status()[p.id]);
// Listes facultatives, rangées à côté des lieux, qui ne changent pas : une version d'avant les ignore sans rien perdre.
// state.lists = [{ id, name }] ; state.dans = { lieu: liste } ; state.suivie = liste suivie, 'vrac' (les lieux sans liste), ou rien (tous les lieux).
const listes = () => state.test || !Array.isArray(state.lists) ? [] : state.lists;
const existe = l => l === 'vrac' && listes().length || listes().some(x => x.id === l) ? l : null;
const rang = id => existe((state.dans || {})[id]) || 'vrac';
const du = l => l ? pool().filter(p => rang(p.id) === l) : pool();
const suivie = () => { const l = existe(state.suivie); return l && du(l).length ? l : null; };
const suivis = () => du(suivie()); // ce que montrent l'écran de choix, son score et la fête
const nom = l => !l ? T('allPlaces') : l === 'vrac' ? T('loose') : listes().find(x => x.id === l).name;
const bilan = l => `${count('done', l)} / ${l.length}`;
const ensembles = () => [null, ...listes().map(l => l.id), ...(du('vrac').length ? ['vrac'] : [])];
load();
// Appli fermée pendant un essai : on rouvre sur l'écran de départ, avec la vraie quête mise de côté s'il y en avait une.
let stays = false; // simple changement de langue : l'essai continue
try { stays = !!sessionStorage.getItem('kocchi-reste'); sessionStorage.removeItem('kocchi-reste'); } catch { /* tant pis */ }
if (state.test && !stays) {
  const real = state.test.held;
  state.test = null;
  state.current = real && byId(real) ? real : null;
  save();
}
// Réglages d'apparence : à part, pour ne jamais toucher aux lieux ni au score.
const MENUS = ['kocchi', 'soleil', 'mandarine', 'flamant', 'pomme', 'lagon', 'azur', 'cobalt', 'violette', 'prune', 'foret'];
const NOMBRES = ['1', '3', '5', 'all']; // lieux proposés à la fois
let look = { style: 'chiffre', menu: 'kocchi', son: true, nombre: '3', unite: /^en-(US|LR)\b/i.test(navigator.language) ? 'mi' : 'm' }; // unité : celle du pays du téléphone, au premier lancement
const sound = (what, ...more) => { if (look.son) Son.play(Skin.name, what, ...more); };
try { Object.assign(look, JSON.parse(localStorage.getItem('kocchi-look') || '{}')); } catch { /* réglages par défaut */ }
function dress(more) { Object.assign(look, more); if (!MENUS.includes(look.menu)) look.menu = 'kocchi'; if (!NOMBRES.includes(look.nombre)) look.nombre = '3'; Geo.miles = look.unite === 'mi'; document.body.dataset.unite = Geo.miles ? 'mi' : 'm'; try { localStorage.setItem('kocchi-look', JSON.stringify(look)); } catch { /* le temps de la visite */ } document.body.dataset.menu = look.menu; Skin.set(look.style); }
dress({});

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
const nb = t => typeof t === 'string' ? t.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (?=h\b|€|¥|km\b|m\b|mi\b|ft\b|min\b)/g, '$1\u00a0') : t;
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
function chevron(fn, label = T('back')) {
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
const precision = () => Geo.miles ? { n: Geo.nombre(me.acc), u: Geo.unite(me.acc) } : { n: Math.round(me.acc), u: 'm' }; // celle du GPS
const far = d => Geo.courte(d).join(' ');
const label = p => [el('b', {}, p.name), p.desc && el('span', {}, p.desc)].filter(Boolean);
const mapsUrl = p => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=${me && Geo.distance(me, p) > 2000 ? 'transit' : 'walking'}`;

/* ---------- Couleurs : glace au loin, orange en approchant, rouge tout près ---------- */
const HEAT = [[25, [214, 18, 8]], [50, [220, 44, 8]], [55, [252, 104, 22]], [120, [255, 139, 30]], [220, [255, 180, 92]], [450, [246, 226, 198]], [600, [214, 232, 238]], [800, [203, 233, 245]]];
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
const width = n => Skin.fit(n) || (n.length < 3 ? 1 : n.length === 3 ? .676 : .44);
// Là-haut garde des chiffres toujours aussi hauts : seule leur largeur change.
const scale = (n, k = 1) => `scale(${width(n) * k}, ${(Skin.fit(n) ? 1 : width(n)) * k})`;
const MOTS = { m: 'metres', km: 'kilometres', ft: 'feet', mi: 'miles' };
function digits(d) {
  if (d === null) return ['…', '', '', ''];
  const u = Geo.unite(d);
  return [Geo.nombre(d), T(MOTS[u]), u, Geo.loin(d) ? u : '']; // le nombre, l'unité en toutes lettres, en abrégé, et en abrégé seulement au loin
}

/* ---------- État de l'écran ---------- */
let page = null;          // null, 'menu', 'list' ou 'more'
let sel = null;           // lieu ouvert dans la fiche
let picks = null, pickedFrom = null, offset = 0;
let glisse = 0;           // défilement de l'écran de choix, pour y revenir
const rythme = () => Math.min(5, combien()); // la petite fête : un, trois ou cinq lieux, comme « Lieux proposés »
const combien = () => look.nombre === 'all' ? Infinity : +look.nombre;
let undo = null;          // { id, before } : dernière quête terminée ou passée
let held = null;
let wantTest = 0;         // heure de la demande d'essai, 0 sinon
let arrived = false;
let inSafari = false;     // il a choisi de rester dans Safari (gardé le temps de la visite)
try { inSafari = !!sessionStorage.getItem('kocchi-safari'); } catch { /* tant pis */ }
// Page ouverte dans le navigateur d'une autre appli : elle ne peut pas y être installée. `appli` : null dans Safari, Chrome et depuis l'icône.
const ua = navigator.userAgent;
const appli = navigator.standalone !== false ? null
  : /Instagram/.test(ua) ? 'instagram' : /Barcelona/.test(ua) ? 'threads' : /FBAN|FBAV|FB_IAB/.test(ua) && !/Messenger/.test(ua) ? 'facebook'
  : /musical_ly|Bytedance|TikTok|Snapchat|Twitter|MicroMessenger/i.test(ua) ? 'fermee' // rien n'en sort, sauf leur propre menu
  : !/Safari\//.test(ua) || /GSA\/|Line\//.test(ua) ? 'autre' : null;
// L'adresse qui fait passer dans Safari : chaque appli n'accepte que la sienne.
const ICI = location.origin + location.pathname;
const sortie = { instagram: 'instagram://extbrowser/?url=' + encodeURIComponent(ICI), threads: 'barcelona://extbrowser/?url=' + encodeURIComponent(ICI) }[appli] || 'x-safari-' + ICI;
let tab = 'todo', query = '';
let choisis = null;       // lieux cochés dans la liste, null hors sélection
let vueListe = null;      // liste ouverte dans « Mes lieux », null pour tous les lieux
let pour = null;          // liste que l'on remplit en cochant des lieux
let rangement = null, nommer = null; // ce que rangent ou nomment les pages « ranger » et « nouvelle »
let busy = false;         // une bande s'ouvre ou se referme
let told = null;          // { text, until } : message passager
let scrolled = 0;         // place dans la liste, pour y revenir
let keep = null;          // lieu que l'on vient de quitter : il reste parmi les trois
let settle = 0;
let neuve = false, vue = false, renews = false; // une nouvelle version est prête ; déjà annoncée ; on est en train d'y passer

const mode = () => sel && byId(sel) ? 'place'
  : state.current && running ? 'quest'
  : navigator.standalone === false && !inSafari && !running ? (appli ? 'ailleurs' : 'install')
  : !pool().length && !wantTest ? 'setup'
  : !running ? 'ready' : 'choose';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const play = (n, frames, ms, more = {}) => n.animate(frames, { duration: calm.matches ? 1 : ms, fill: 'both', easing: 'ease', ...more });

const LAYERS = ['choose', 'quest', 'sheet', 'page'];
const current = () => LAYERS.map($).find(n => !n.hidden && !n.classList.contains('ghost'));
// L'écran que l'on quitte. S'il va changer de contenu, on en garde une copie ; sinon l'écran lui-même servira.
function ghost() {
  if (settled) settled();
  const from = current();
  if (!from) return null;
  if (from.id === 'quest') return { layer: from, top: 0 };
  const copy = from.cloneNode(true), a = [from, ...from.querySelectorAll('*')], b = [copy, ...copy.querySelectorAll('*')];
  b.forEach((n, i) => { n.removeAttribute('id'); if (a[i].id) n.dataset.was = a[i].id; if (a[i].style.cssText) n.style.cssText = a[i].style.cssText; });
  // Sans leurs identifiants, les copies perdraient leur mise en page : on fige l'image à l'écran.
  b.forEach((n, i) => { if (i && (a[i].id || a[i] instanceof SVGElement)) freeze(a[i], n); });
  freeze(from, copy);
  // Une copie de dessin naît vide : on y recopie l'image.
  a.forEach((n, i) => { if (n instanceof HTMLCanvasElement) { b[i].getContext('2d').drawImage(n, 0, 0); b[i].style.imageRendering = 'pixelated'; } });
  copy.style.lineHeight = 1.25; // sans unité, pour que chaque texte garde le sien
  copy.inert = true;
  copy.setAttribute('aria-hidden', 'true');
  copy.classList.add('ghost');
  return { layer: from, copy, top: from.scrollTop, in: corps(from) ? corps(from).scrollTop : 0, skin: document.body.dataset.skin, menu: document.body.dataset.menu };
}
const KEEP = ['position', 'top', 'left', 'right', 'bottom', 'width', 'height', 'margin', 'padding', 'display', 'flexDirection', 'justifyContent', 'alignItems', 'gap', 'background', 'color', 'fontSize', 'fontWeight', 'fontFamily', 'letterSpacing', 'lineHeight', 'fontVariantNumeric', 'textAlign', 'textIndent', 'transform', 'opacity', 'overflow', 'fill', 'stroke', 'strokeWidth', 'strokeLinecap', 'strokeLinejoin', 'whiteSpace', 'visibility'];
function freeze(from, to) {
  const s = getComputedStyle(from);
  KEEP.forEach(k => { to.style[k] = s[k]; });
}
let settled = null; // termine tout de suite le passage en cours
function hush(ms = 500) {
  document.body.classList.add('settling');
  clearTimeout(settle);
  settle = setTimeout(() => document.body.classList.remove('settling'), ms);
}
// Passage de l'écran quitté à l'écran courant, avec le geste du style (passage.js). `how` : { back, big }.
function melt(g, how = {}) {
  const to = current();
  if (!g || !to) return;
  if (settled) settled(); // jamais deux passages à la fois : le premier laisserait sa copie à l'écran
  const from = g.copy && g.layer === to ? g.copy : g.layer;
  if (from === to) return;
  // D'un style à l'autre, la copie garde l'habillage du style quitté : elle vit hors de la page, avec ses propres réglages.
  const hote = from === g.copy && g.skin !== document.body.dataset.skin ? el('div', { class: 'hote', 'data-skin': g.skin, 'data-menu': g.menu }) : null;
  if (hote) { hote.append(from); document.documentElement.append(hote); } else if (from === g.copy) document.body.append(from);
  const done = () => {
    if (settled !== done) return;
    settled = null;
    if (from === g.copy) return (hote || from).remove();
    from.hidden = true;
    from.classList.remove('ghost');
    from.inert = false;
  };
  settled = done;
  from.classList.add('ghost');
  from.inert = true;
  from.hidden = false;
  from.scrollTop = g.top;
  if (g.in && corps(from)) corps(from).scrollTop = g.in;
  // Rien ne doit rester de ce fondu : le même écran resservira, et il serait invisible.
  if (calm.matches) { hush(); return play(from, { opacity: [1, 0], zIndex: [7, 7] }, 1, { fill: 'none' }).finished.then(done, done); }
  // Un double toucher ne doit pas agir sur l'écran suivant.
  hush(700);
  Passage.run(Skin.name, { to, from, ...how }).then(done);
}
// À quelle profondeur est chaque écran : descendre et revenir n'ont pas le même sens.
const DEPTH = { menu: 1, more: 1, lieux: 1.5, suivre: 1, list: 2, look: 2, settings: 2, style: 3, tint: 3, offer: 3, unit: 3, place: 3, add: 2, neuf: 3, emoji: 4, ranger: 4, nouvelle: 5 };
function route(a, b) {
  const x = DEPTH[a] || 0, y = DEPTH[b] || 0;
  return { back: y < x, big: !x !== !y || (!x && a !== b) };
}

let was = '', drawing = false;
function draw(plain) {
  const m = mode(), key = page || m, g = plain === true || (was === key && key !== 'choose' && key !== 'place') ? null : ghost(), how = route(was, key);
  const was0 = was;
  was = key;
  if (!['list', 'lieux'].includes(key) || choisis) document.querySelector('.fait')?.remove(); // il couvrirait les boutons du bas
  if (page) {
    fillPage(pages[page](), was0 === page);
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
  melt(g, how);
}
// Le nom tient toujours dans sa zone : deux lignes au plus, et un texte un peu plus petit s'il le faut.
// Un conseil long passe sur le décor : il reçoit alors un fond.
function guide() { const t = advice(); put($('hint'), t); $('hint').classList.toggle('long', t.length > 46); }
function nameIt(p) {
  const zone = $('qname'), full = parseFloat(getComputedStyle(document.documentElement).fontSize);
  zone.replaceChildren(...label(p));
  Emojis.met($('qemo'), p.emoji);
  zone.classList.toggle('solo', !p.desc);
  let size = full;
  [...zone.children].forEach((n, i) => {
    const fits = lines => n.scrollWidth <= zone.clientWidth && n.offsetHeight <= parseFloat(getComputedStyle(n).lineHeight) * lines + 2;
    n.style.fontSize = size + 'px';
    while (size > 12 && !fits(i ? 1 : 2)) n.style.fontSize = (size -= .5) + 'px';
  });
}
function show(id) { if (settled) settled(); LAYERS.forEach(l => { $(l).hidden = l !== id; }); }
function fillSheet(kids) {
  $('sheet').style.background = '';
  $('sheet').style.color = '';
  $('sheet').replaceChildren(...kids.filter(Boolean));
  show('sheet');
  $('sheet').scrollTop = 0;
  fitBig();
  if (document.fonts) document.fonts.ready.then(refit);
}
// Un grand nombre (« 9 650 ») tient toujours dans la largeur, quelle que soit la police du style.
function fitBig() {
  const n = $('sheet').querySelector('.mid .big');
  if (!n || $('sheet').hidden) return;
  n.style.fontSize = '';
  const r = document.createRange(), bord = document.body.dataset.skin === 'compteur' ? 56 : 24; // le cadre du compteur dépasse
  r.selectNodeContents(n);
  // L'unité (« km ») garde sa taille : on s'approche en trois pas au plus.
  for (let i = 0; i < 3; i++) {
    const w = r.getBoundingClientRect().width, room = innerWidth - n.getBoundingClientRect().left - bord;
    if (w <= room + 1) break;
    n.style.fontSize = parseFloat(getComputedStyle(n).fontSize) * room / w + 'px';
  }
}
if (document.fonts) document.fonts.addEventListener('loadingdone', () => refit());
// Pendant un passage, l'écran est déformé : on mesure une fois qu'il est posé.
function refit() { requestAnimationFrame(() => { if (document.body.classList.contains('settling')) return setTimeout(refit, 250); fitBig(); fitTitle(); }); }
addEventListener('resize', refit);
// Le retour et le titre restent en haut ; seule la suite défile. `stay` : même page redessinée, on garde sa place.
const corps = (n = $('page')) => n.querySelector('.corps');
// Classe « droite » : dans la barre du haut. Classe « pied » : collé en bas de l'écran.
function fillPage([back, title, ...rest], stay) {
  const at = stay && corps() ? corps().scrollTop : 0;
  const a = c => rest.filter(n => n && n.classList.contains(c)), droite = a('droite'), pied = a('pied');
  $('page').replaceChildren(el('div', { class: 'tete', 'data-titre': title.textContent }, back, title, ...droite), el('div', { class: 'corps' }, ...rest.filter(n => n && !droite.includes(n) && !pied.includes(n))), ...pied);
  $('page').classList.remove('tous');
  $('page').hidden = false;
  fitTitle();
  corps().scrollTop = at;
}
// Le titre tient sur une ligne ; un nom vraiment long en prend deux, plus petites.
function fitTitle() {
  const h = $('page').querySelector('h1');
  if (!h || $('page').hidden || h.querySelector('.suivre')) return; // le nom de la liste suivie se coupe tout seul
  h.style.fontSize = '';
  h.classList.remove('long', 'plein');
  const r = document.createRange();
  r.selectNodeContents(h);
  let size = parseFloat(getComputedStyle(h).fontSize);
  // Deux rectangles à moins d'une demi-lettre l'un de l'autre sont sur la même ligne (le nom d'une liste a le sien, un peu décalé).
  const lines = () => { const y = [...r.getClientRects()].map(b => (b.top + b.bottom) / 2).sort((a, b) => a - b); return y.filter((v, i) => !i || v - y[i - 1] > size / 2).length; };
  while (size > 21 && lines() > 1) h.style.fontSize = (size -= 1) + 'px';
  h.classList.toggle('long', lines() > 1);
  h.classList.toggle('plein', r.getBoundingClientRect().right > innerWidth - 104);
}
function open(p) {
  page = p;
  choisis = pour = null;
  sel = null;
  draw();
  if (!p && indice && [...document.querySelectorAll('.suivre')].some(n => n.offsetParent)) { indice = false; tell(T('followHint')); }
}
let indice = false; // première liste créée : on dit une fois où la choisir
function tell(text) { told = { text, until: Date.now() + 3000 }; tick(); setTimeout(tick, 3100); }
// Si la bande de la nouvelle version attend derrière le message, elle laisse d'abord passer ce toucher.
addEventListener('pointerdown', () => { if (told) { told = null; if (neuve) setTimeout(tick, 350); else tick(); } }, true);

/* ---------- Écrans de départ et fiche d'un lieu ---------- */
const mid = (...kids) => el('div', { class: 'mid' }, ...kids);
// Windows n'a pas de drapeaux : il écrirait les deux lettres une seconde fois.
const drapeau = c => el('span', { class: 'flag', 'aria-hidden': 'true' }, /Win/.test(navigator.platform) ? '' : Langues.all[c].flag);
const langBtn = () => el('button', { type: 'button', class: 'menu lang', 'aria-label': T('language'), onclick: langues }, drapeau(Langues.code), Langues.code.toUpperCase());
// Le choix de la langue descend du haut de l'écran, en une bande.
function langues() {
  if (document.querySelector('.langues')) return;
  const from = document.activeElement, shut = () => { box.remove(); if (from && from.isConnected) from.focus({ preventScroll: true }); };
  const choose = c => {
    if (c === Langues.code) return shut();
    if (saveFailed && state.places.length) { shut(); return tell(T('noSave')); } // recharger perdrait les lieux
    Langues.keep(c);
    try { sessionStorage.setItem('kocchi-reste', 1); } catch { /* l'essai s'arrêtera */ }
    location.reload(); // les textes se lisent au démarrage
  };
  const box = el('div', { class: 'langues', role: 'dialog', 'aria-modal': 'true', 'aria-label': T('language') }, el('button', { type: 'button', class: 'dehors', 'aria-label': T('close'), onclick: shut }),
    el('div', { class: 'choixlangue' }, ...Object.entries(Langues.all).map(([c, t]) => el('button', { type: 'button', lang: c, 'aria-pressed': String(c === Langues.code), onclick: () => choose(c) }, drapeau(c), el('b', {}, t.name), c === Langues.code && check()))));
  document.body.append(box);
  hush(); // le panneau arrive sous le doigt : un double toucher ne choisit rien
  box.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
}
// Le score, quand il y a des listes : il dit laquelle est suivie et mène au choix.
const listeBtn = (cls = 'score') => el('button', { type: 'button', class: cls + ' suivre', 'aria-label': `${T('follow')} ${nom(suivie())}, ${bilan(suivis())}`, onclick: () => { if (!busy) open('suivre'); } }, suivie() && el('span', { class: 'nomliste' }, nom(suivie())), el('span', {}, bilan(suivis())), bas());
const menuBtn = () => btn(motMenu(), () => open('menu'), 'menu');
// Lieux ajoutés à la main et pas encore vus dans la liste : un petit chiffre guide jusqu'à eux.
let frais = []; // ceux que la liste montre en premier pendant cette visite
const nouveaux = () => state.test ? [] : (state.neufs || []).filter(byId);
const pastille = n => el('i', { class: 'pastille', role: 'img', 'aria-label': n ? T('unseen', { n }) : T('fresh') }, el('span', {}, n || ''));
const marque = texte => { const n = nouveaux().length; return n ? el('span', { class: 'marque' }, texte, pastille(n)) : texte; };
const motMenu = () => marque(T('menu'));
// Partager n'est pas rangé au même endroit selon la version de Safari : trois lignes à gauche de l'adresse (27), « ··· » à droite (26), déjà visible avant, sur iPad et dans Chrome.
const safari = +(ua.match(/Version\/(\d+)/) || [])[1] || 0;
const partager = !/iPhone/.test(ua) || safari < 26 ? 'vu' : safari === 26 ? 'points' : 'lignes';
const TRACES = { lignes: 'M4 6.5H20M4 12H20M4 17.5H14', partage: 'M8.5 9.5H6V20.5H18V9.5H15.5M12 15V3.5M8 7 12 3 16 7' };
// « {lignes} » et « {partage} » dans un texte : le petit dessin du bouton, tel qu'il est dans Safari.
const dessins = texte => texte.split(/\{(\w+)\}/).map((t, i) => {
  if (!(i % 2)) return t;
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'signe'); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', TRACES[t]); s.append(p);
  return s;
});
const rester = () => { inSafari = true; try { sessionStorage.setItem('kocchi-safari', 1); } catch { /* tant pis */ } draw(); };
async function copier(e) {
  const b = e.currentTarget;
  let ok = true;
  try { await navigator.clipboard.writeText(ICI); } catch {
    const t = el('textarea', { class: 'sr', readonly: '' });
    t.value = ICI; document.body.append(t); t.select();
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    t.remove();
  }
  b.textContent = ok ? T('copied') : ICI.replace('https://', ''); // copie refusée : l'adresse s'affiche, à recopier
  say(b.textContent);
}
const sheets = {
  // Dans Safari : d'abord l'icône, car elle a son propre stockage et s'ouvre en plein écran.
  install: () => [
    el('div', { class: 'rouge petit', 'aria-hidden': 'true' }, Boussole.make()),
    langBtn(),
    mid(el('h1', {}, T('install')),
      el('ol', {}, el('li', {}, dessins(T('stepShare')[partager])), ...T('steps').map(t => el('li', {}, t)))),
    btn(T('stay'), rester, 'second')],

  // Depuis Instagram, TikTok, YouTube… : passer d'abord dans Safari. Le menu de l'appli et la copie du lien servent de secours.
  ailleurs: () => [
    el('div', { class: 'rouge petit', 'aria-hidden': 'true' }, Boussole.make()),
    langBtn(), btn(T('stayHere'), rester, 'menu'),
    mid(el('h1', {}, T('openTitle')),
      ...(appli === 'fermee' ? [el('ol', {}, ...T('openSteps').map(t => el('li', {}, t)))] : [el('p', {}, T('openWhy')), el('p', {}, T('openElse'))])),
    // Un vrai lien, touché du doigt : ces applis ignorent une page qui s'ouvre toute seule. Facebook n'accepte qu'une nouvelle fenêtre.
    appli !== 'fermee' && el('a', { class: 'go', href: sortie, onclick: e => { if (appli === 'facebook') { e.preventDefault(); window.open(sortie, '_blank'); } } }, T('openSafari')),
    btn(T('copyLink'), copier, 'second')],

  // Première ouverture : à quoi sert l'appli, puis les deux façons de commencer.
  setup: () => {
    const choix = (label, about, fn, cls, icone) => el('button', { type: 'button', class: cls + ' choix', onclick: fn }, el('span', {}, label, el('small', {}, about)), icone);
        const chercher = () => { depuis = null; trouve = null; tape = ''; open('add'); };
    return [
      el('div', { class: 'rouge', 'aria-hidden': 'true' }, Boussole.make()), langBtn(), menuBtn(),
      mid(el('h1', { class: 'big word' }, 'Kocchi!'), el('p', {}, T('tagline'))),
      choix(T('whereTo'), T('typeName'), chercher, 'go', loupe()),
      choix(T('haveCsv'), T('csvReady'), () => $('file').click(), 'second')];
  },

  ready: () => {
    const p = state.current && byId(state.current);
    return [
      Skin.name === 'chiffre' && el('div', { class: 'fondmenu', 'aria-hidden': 'true' }, Boussole.make()),
      langBtn(),
      menuBtn(),
      p ? mid(el('h1', {}, p.name), p.desc && el('p', {}, p.desc))
        : mid(el('p', { class: 'big' }, String(todo(suivis()).length)), el('p', {}, el('b', {}, T('toFind', { n: todo(suivis()).length }))), suivie() && el('p', {}, nom(suivie()))),
      btn(T(p ? 'resume' : 'start'), startSensors, 'go')];
  },

  place: () => {
    const p = byId(sel), done = !!status()[p.id];
    return [
      chevron(() => { open('list'); corps().scrollTop = scrolled; }),
      state.test || wantTest ? null : btn(T('del'), () => demande([p.id], () => { open('list'); corps().scrollTop = scrolled; }), 'menu'),
      mid(el('p', { class: 'big', id: 'pnum' }), el('p', { id: 'pdir' }), el('p', { class: 'label' }, ...label(p)), p.note && el('p', {}, p.note),
        state.test || wantTest ? null : btn(el('span', {}, `${T('list')}${Langues.code === 'fr' ? '\u00a0' : ''}: `, el('b', {}, rang(p.id) === 'vrac' ? T('noList') : nom(rang(p.id))), ' ›'), () => { const id = p.id, fiche = () => { page = null; sel = id; draw(); }; rangement = { ids: [id], retour: fiche, apres: l => { place([id], l); fiche(); } }; open('ranger'); }, 'rangee')),
      btn(T('goThere'), () => take(p), 'go'),
      btn(T(done ? 'reopen' : 'already'), () => {
        const book = state.test || state;
        if (done) { delete status()[p.id]; book.trio = (book.trio || []).filter(id => id !== p.id); } else status()[p.id] = 'done';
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
// L'emoji d'un lieu porte un liseré clair : une tour rouge se voit aussi sur un menu rouge.
const intitule = p => [el('span', { class: 'liser' }, p.emoji), ` ${p.name}`];
const item = (text, value, fn, own) => el(fn ? 'button' : 'div', { class: 'item', ...(fn ? { type: 'button', onclick: fn } : {}), ...(own ? { 'data-own': '' } : {}) }, el('span', {}, text), value && el('span', { class: 'value' }, value));
const check = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), q = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'on'); q.setAttribute('d', 'M4 12.5 9.5 18 20 6.5'); s.append(q); return s; };
// Une ligne qui mène à une autre page (le style de base y met une petite flèche).
const va = (...a) => { const n = item(...a); n.classList.add('va'); return n; };
// Ajout d'un lieu : ce qui est tapé, trouvé, puis en cours d'ajout.
const idDe = p => p.lat.toFixed(5) + ',' + p.lng.toFixed(5);
// Demande au téléphone de ne pas effacer les lieux pour faire de la place.
const garde = () => { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); };
// Où est la personne, pour montrer d'abord ce qui est près d'elle. Demandé en touchant la barre de recherche, gardé en mémoire seulement.
let ici = null, demandee = false;
const autour = () => me || (ici && Date.now() - ici.at < 1800000 ? ici : null);
function situer(suite) {
  if (demandee || autour() || geoError === 'denied' || !navigator.geolocation) return;
  demandee = true;
  navigator.geolocation.getCurrentPosition(pos => { demandee = false; ici = { lat: pos.coords.latitude, lng: pos.coords.longitude, at: Date.now() }; suite(); },
    err => { demandee = err.code === 1; suite(); }, // refus : la recherche marche comme avant, sans redemander
    { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
}
let depuis = null, numero = 0, tape = '', trouve = null, neuf = null, minuterie = 0;
const EMOJIS = '🗼 ⛩️ ⛪ 🏛️ 🏰 🖼️ 🎨 🌅 🌳 🏖️ ⛰️ ✨ ☕ 🥐 🍽️ 🍜 🍣 🍕 🍔 🍦 🍸 🍺 🍷 🪩 🛍️ 👕 📚 🎵 🎮 🧺 🎭 🏟️ 🚉 🛏️ ❤️ 📍'.split(' ');
function loupe() {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), q = document.createElementNS(NS, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'loupe'); q.setAttribute('d', 'M10.5 3.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM15.8 15.8 21 21'); s.append(q);
  return s;
}
const bas = () => { const s = check(); s.setAttribute('class', 'bas'); s.firstChild.setAttribute('d', 'M5 9 12 16 19 9'); return s; };
const pages = {
  add: () => {
    const rows = el('div');
    const choisir = p => { const deja = state.places.find(x => x.id === idDe(p)); neuf = { ...p, ...deja, liste: deja ? rang(deja.id) : suivie() || 'vrac' }; open('neuf'); }; // déjà dans la liste : on garde ce qui est écrit
    const montre = (l, vide) => rows.replaceChildren(...l.map(p => el('button', { type: 'button', class: 'item trouve', onclick: () => choisir(p) }, el('i', {}, Emojis.pose(p.emoji)), el('b', {}, p.name, el('small', {}, [p.desc, p.ville].filter(Boolean).join(' · '))), autour() && el('span', { class: 'value' }, far(Geo.distance(autour(), p))))), ...(l.length ? [] : [el('p', { class: 'vide' }, vide)]));
    // La phrase sur la position vient en premier : plus bas, la question d'iOS la cacherait.
    const accueil = () => { montre([], T('typeHint')); if (!autour() && !demandee && geoError !== 'denied' && navigator.geolocation) rows.prepend(el('p', { class: 'vide' }, T('nearHint'))); };
    const cherche = () => {
      clearTimeout(minuterie);
      pret = false;
      const q = tape.trim(), l = Lieux.lien(q);
      if (l || q.length < 3) trouve = null;
      // Une position se montre d'abord : ouvrir la suite en pleine frappe la couperait en route.
      if (l && !l.court) return montre([{ name: l.name || T('myPlace'), lat: l.lat, lng: l.lng, emoji: '📍', desc: '', ville: `${l.lat}, ${l.lng}` }]);
      if (l && l.name) { champ.value = tape = l.name; return cherche(); } // le nom partagé avec le lien suffit à chercher
      if (l) return montre([], T('shortLink'));
      if (q.length < 3) return accueil();
      if (!trouve || !trouve.length) montre([], '…'); // sinon les résultats d'avant restent le temps de la recherche
      ++numero; // une réponse partie avant la dernière demande est ignorée
      lance = '';
      if (Lieux.enPanne()) return validee() ? lancer() : bouton();
      minuterie = setTimeout(demander, 450, Lieux.chercher, () => validee() ? lancer() : bouton());
    };
    const demander = async (ou, panne) => {
      const n = numero, q = tape.trim();
      try {
        const l = await ou(q, autour());
        if (n !== numero || q !== tape.trim()) return;
        trouve = l;
        montre(trouve, T('notFound'));
        [...rows.children].forEach((r, i) => play(r, { opacity: [0, 1], transform: ['translateY(10px)', 'none'] }, 260, { delay: i * 35 }));
      } catch { if (n === numero && q === tape.trim()) panne(); }
    };
    // Le service de secours n'accepte qu'une recherche finie : clavier fermé, ou bouton « Rechercher ».
    let lance = '', pret = false;
    const validee = () => document.activeElement !== champ;
    const bouton = () => { pret = true; rows.replaceChildren(item(T('searchIt'), '', lancer)); };
    const lancer = () => {
      const q = tape.trim();
      pret = false;
      if (q.length < 3 || lance === q) return;
      lance = q;
      ++numero;
      montre([], '…');
      demander(Lieux.secours, () => { montre([], T('searchDown')); rows.append(item(T('retry'), '', () => { lance = ''; lancer(); })); });
    };
    const champ = el('input', { type: 'search', class: 'cherche', placeholder: T('placeName'), 'aria-label': T('nameOrLink'), value: tape, enterkeyhint: 'search', onfocus: () => situer(() => { if (champ.isConnected) cherche(); }), onblur: () => { if (pret && champ.isConnected) lancer(); }, oninput: e => { tape = e.target.value; cherche(); }, onkeydown: e => { if (e.key === 'Enter') champ.blur(); } });
    if (trouve && tape) montre(trouve, T('notFound')); else cherche();
    return [chevron(() => open(depuis)), el('h1', {}, T('whereTo')),
      champ,
      rows, el('p', { class: 'fine' }, T('credit'))];
  },
  neuf: () => [
    chevron(() => open('add')), el('h1', {}, T('yourPlace')),
    el('button', { type: 'button', class: 'emo', 'aria-label': T('changeEmoji'), onclick: () => open('emoji') }, el('i', {}, Emojis.pose(neuf.emoji)), el('span', {}, T('change'))),
    el('label', { class: 'champ' }, T('nameField'), el('input', { type: 'search', value: neuf.name, oninput: e => { neuf.name = e.target.value; } })),
    el('label', { class: 'champ' }, T('about2'), el('input', { type: 'search', value: neuf.desc, placeholder: T('optional'), oninput: e => { neuf.desc = e.target.value; } })),
    el('label', { class: 'champ' }, T('noteField'), el('input', { type: 'search', value: neuf.note || '', placeholder: T('optional'), oninput: e => { neuf.note = e.target.value; } })),
    va(T('list'), neuf.liste === 'vrac' || !existe(neuf.liste) ? T('noList') : nom(neuf.liste), () => { rangement = { ids: [], ou: existe(neuf.liste) || 'vrac', retour: () => open('neuf'), apres: l => { neuf.liste = l; open('neuf'); } }; open('ranger'); }),
    btn(T('addIt'), () => { const p = { id: idDe(neuf), lat: neuf.lat, lng: neuf.lng, emoji: neuf.emoji, name: neuf.name.trim() || T('myPlace'), desc: neuf.desc.trim(), note: (neuf.note || '').trim() };
      state.places = [...state.places.filter(x => x.id !== p.id), p]; if (!state.status[p.id]) state.neufs = [...nouveaux().filter(id => id !== p.id), p.id];
      place([p.id], neuf.liste); garde(); reset(); trouve = null; tape = ''; open(null);
      const n = [...document.querySelectorAll('.pastille')].find(n => !n.closest('.ghost')); if (n) play(n, { scale: [0, 1.35, 1], offset: [0, .6, 1] }, 380, { delay: 700 }); }, 'ajouter')],
  emoji: () => [chevron(() => open('neuf')), el('h1', {}, 'Emoji'),
    el('div', { class: 'grille' }, ...EMOJIS.map(e => el('button', { type: 'button', 'aria-pressed': String(e === neuf.emoji), onclick: () => { neuf.emoji = e; open('neuf'); } }, Emojis.pose(e))))],
  // Quatre lignes : ce qui sert souvent. Le reste est rangé dans Apparence et Réglages.
  menu: () => [
    chevron(() => open(null)),
    el('h1', {}, T('menu')),
    state.test || wantTest ? item(T('endTest'), '', endTest) : null,
    pool().length ? va(marque(T(state.test ? 'tests' : 'places')), `${count('done')} / ${pool().length}`, () => {
      if (listes().length) return open('lieux');
      voir(null);
    }) : null,
    state.test || wantTest ? null : va(T('addPlace'), '', () => { depuis = 'menu'; trouve = null; tape = ''; open('add'); }),
    va(T('look'), T('styles')[look.style][0], () => open('look')),
    va(T('settings'), '', () => open('settings')),
    el('p', { class: 'fine' }, T('author'), el('br'), T('rights'), el('br'), T('version', { v: VERSION }))
  ].filter(Boolean),
  look: () => [
    chevron(() => open('menu')),
    el('h1', {}, T('look')),
    va(T('style'), T('styles')[look.style][0], () => open('style')),
    va(T('colour'), T('colours')[look.menu][0], () => open('tint')),
    item(T('sounds'), T(look.son ? 'yes' : 'no'), () => { dress({ son: !look.son }); sound('pick'); draw(true); }, 'own')].map(n => { if (n.dataset.own === '') { n.classList.add('bascule'); n.setAttribute('aria-pressed', String(look.son)); } return n; }),
  settings: () => [
    chevron(() => open('menu')),
    el('h1', {}, T('settings')),
    va(T('offer'), T('offers')[look.nombre][0], () => open('offer')),
    va(T('distances'), T('units')[look.unite === 'mi' ? 'mi' : 'm'][0], () => open('unit')),
    va(T('language'), el('span', { class: 'langue' }, drapeau(Langues.code), T('name')), langues),
    state.test || wantTest ? null : item(T('threeTests'), '', startTest),
    item(T('loadFile'), '', () => $('file').click()),
    state.places.length ? item(T('backup'), '', backup) : null,
    el('p', { class: 'fine' }, T('keepIcon'), el('br'), T('about'))
  ].filter(Boolean),
  style: () => {
    Lahaut.pret();
    return [
      chevron(() => open('look')),
      el('h1', {}, T('style')),
      ...Object.entries(T('styles')).map(([k, [name, about]]) => el('button', { type: 'button', class: 'item pick', 'aria-pressed': String(look.style === k), 'data-own': '', onclick: () => { if (k === look.style || document.body.classList.contains('settling')) return; const g = ghost(); dress({ style: k }); sound('pick'); draw(true); melt(g, { habit: true }); } },
        el('span', { class: 'chip ' + k, 'aria-hidden': 'true' }, '120'), el('b', {}, name, el('small', {}, about)), look.style === k && check()))];
  },
  offer: () => [
    chevron(() => open('settings')),
    el('h1', {}, T('offer')),
    ...NOMBRES.map(k => [k, T('offers')[k]]).map(([k, [name, about]]) => el('button', { type: 'button', class: 'item pick', 'aria-pressed': String(look.nombre === k), onclick: () => { dress({ nombre: k }); picks = null; offset = glisse = 0; draw(true); } },
      el('span', { class: 'chip ' + Skin.name, 'aria-hidden': 'true' }, k === 'all' ? String(todo(suivis()).length || '…') : k), el('b', {}, name, el('small', {}, about)), look.nombre === k && check()))],
  unit: () => [
    chevron(() => open('settings')),
    el('h1', {}, T('distances')),
    ...['m', 'mi'].map(k => [k, T('units')[k]]).map(([k, [name, about]]) => el('button', { type: 'button', class: 'item pick', 'aria-pressed': String(Geo.miles === (k === 'mi')), onclick: () => { dress({ unite: k }); draw(true); } },
      el('span', { class: 'chip mesure ' + Skin.name, 'aria-hidden': 'true' }, k === 'mi' ? '394' : '120'), el('b', {}, name, el('small', {}, about)), Geo.miles === (k === 'mi') && check()))],
  tint: () => [
    chevron(() => open('look')),
    el('h1', {}, T('colour')),
    ...MENUS.map(k => [k, T('colours')[k]]).map(([k, [name, about]]) => el('button', { type: 'button', class: 'item pick', 'aria-pressed': String(look.menu === k), onclick: () => { dress({ menu: k }); draw(true); } },
      el('span', { class: 'drop', 'data-menu': k, 'aria-hidden': 'true' }, el('i')), el('b', {}, name, el('small', {}, about)), look.menu === k && check()))],
  // Avec des listes, « Mes lieux » s'ouvre sur elles. Sans liste, il mène droit aux lieux, comme avant.
  lieux: () => [
    chevron(() => open('menu')),
    el('h1', {}, T('places')),
    ...ensembles().map(l => { const lot = du(l), n = nouveaux().filter(id => l && rang(id) === l).length; return va(n ? el('span', { class: 'marque' }, nom(l), pastille(n)) : nom(l), bilan(lot), () => voir(l)); }),
    item(T('newList'), '+', () => { nommer = { retour: 'lieux', apres: id => { vueListe = id; remplir(id); } }; open('nouvelle'); })],
  list: () => {
    const rows = el('div'), tabs = el('div', { class: 'segments' }), vue = state.test ? null : vueListe = existe(vueListe), vraie = vue && vue !== 'vrac';
    // `pour` : on choisit des lieux à mettre dans cette liste ; ceux qui y sont déjà ne sont pas montrés.
    const lot = pour ? pool().filter(p => rang(p.id) !== pour) : du(vue);
    const fill = () => {
      tabs.replaceChildren(...[['todo', T('tabTodo'), todo(lot).length], ['done', T('tabDone'), count('done', lot)], ['skip', T('tabSkip'), count('skip', lot)]].map(([k, name, n]) =>
        el('button', { type: 'button', 'aria-pressed': String(tab === k), onclick: () => { tab = k; fill(); } }, `${name} ${n}`)));
      const q = fold(query.trim());
      const list = lot.filter(p => (status()[p.id] || 'todo') === tab && fold(`${p.name} ${p.desc} ${p.emoji} ${p.note}`).includes(q));
      if (me) list.sort((a, b) => Geo.distance(me, a) - Geo.distance(me, b));
      list.sort((a, b) => frais.includes(b.id) - frais.includes(a.id)); // les nouveaux d'abord
      if (choisis) rows.replaceChildren(...list.map(p => {
        const b = el('button', { type: 'button', class: 'item coche', 'aria-pressed': String(choisis.has(p.id)), 'data-id': p.id, onclick: () => { if (document.activeElement !== b) document.activeElement?.blur(); coche(b, !choisis.has(p.id)); compte(); } },
          el('i', { class: 'cochecase' }, check()), el('span', {}, ...intitule(p), pour && rang(p.id) !== 'vrac' && el('small', {}, nom(rang(p.id)))), me && el('span', { class: 'value' }, far(Geo.distance(me, p))));
        return b;
      }));
      else rows.replaceChildren(...list.map(p => va(frais.includes(p.id) ? el('span', { class: 'marque' }, el('span', {}, ...intitule(p)), pastille()) : el('span', {}, ...intitule(p)), me && far(Geo.distance(me, p)), () => { page = null; sel = p.id; scrolled = corps().scrollTop; draw(); })));
      if (!list.length) rows.append(item(T(q ? 'noMatch' : 'nothing')));
      if (choisis) { montres = list.map(p => p.id); compte(); }
    };
    // Ce que montre l'onglet, recherche comprise, d'un seul toucher ; les lieux cochés ailleurs le restent.
    let montres = [];
    const tous = () => montres.length > 0 && montres.every(id => choisis.has(id));
    const mot = el('span'), tout = choisis && el('button', { type: 'button', class: 'item coche tout', onclick: () => { const non = tous(); montres.forEach(id => choisis[non ? 'delete' : 'add'](id)); rows.querySelectorAll('.coche').forEach(b => b.setAttribute('aria-pressed', String(!non))); compte(); } }, el('i', { class: 'cochecase' }, check()), mot);
    const coche = (b, oui) => { choisis[oui ? 'add' : 'delete'](b.dataset.id); b.setAttribute('aria-pressed', String(oui)); };
    // Les boutons du bas comptent tous les lieux cochés, ceux des autres onglets compris.
    const reste = () => { const y = corps().scrollTop; open('list'); corps().scrollTop = y; };
    const ranger = choisis && el('button', { type: 'button', class: (pour ? 'go' : 'second') + ' pied', onclick: () => { const ids = [...choisis]; if (pour) { const l = pour; vueListe = l; range(ids, l, () => open('list')); } else { rangement = { ids, retour: () => { open('list'); choisis = new Set(ids); draw(); }, apres: l => range(ids, l, () => open('list')) }; open('ranger'); } } });
    const pied = choisis && !pour && el('button', { type: 'button', class: 'go pied', onclick: () => demande([...choisis], reste) });
    const compte = () => {
      const n = choisis.size;
      tout.hidden = !montres.length;
      tout.setAttribute('aria-pressed', String(tous()));
      put(mot, T(tous() ? 'selNone' : 'selAll'));
      ranger.disabled = !n;
      put(ranger, n ? T('put', { n }) : T('putHint'));
      if (pour) return;
      ranger.hidden = !n;
      pied.disabled = !n;
      put(pied, n ? T('delMany', { n }) : T('selHint'));
    };
    if (choisis) balayer(rows, coche, compte);
    fill();
    return [
      chevron(() => { if (pour) open('list'); else open(listes().length ? 'lieux' : 'menu'); }),
      el('h1', {}, state.test ? T('test') : pour ? titre(pour) : listes().length ? titre(vue) : T('places')),
      // En haut, pour ne pas faire défiler tous les lieux.
      choisis || state.test || wantTest || !lot.length && !vraie ? null : vraie ? pool().some(p => rang(p.id) !== vue) && item(T('addTo'), '+', () => remplir(vue)) : !listes().length && item(T('newList'), '+', () => { nommer = { retour: 'list', apres: id => { vueListe = id; remplir(id); } }; open('nouvelle'); }),
      el('input', { type: 'search', placeholder: T('search'), 'aria-label': T('searchPlace'), value: query, oninput: e => { query = e.target.value; fill(); } }),
      tabs, tout, rows,
      vraie && !choisis && el('div', { class: 'gestion' },
        item(T('rename'), '', () => { nommer = { id: vue, retour: 'list', apres: () => open('list') }; open('nouvelle'); }),
        item(T('delList'), '', () => jeter(vue))),
      state.test || wantTest || !lot.length ? null : el('button', { type: 'button', class: 'droite', onclick: () => { if (pour) return open('list'); choisis = choisis ? null : new Set(); draw(true); $('page').querySelector('.droite')?.focus({ preventScroll: true }); } }, T(choisis ? 'cancel' : 'select')),
      ranger, pied];
  },
  // Dans quelle liste ranger : un lieu en cours d'ajout, celui d'une fiche, ou plusieurs lieux cochés.
  ranger: () => {
    const { ids, retour, apres } = rangement, ou = rangement.ou !== undefined ? rangement.ou : ids.every(id => rang(id) === rang(ids[0])) ? rang(ids[0]) : null;
    return [chevron(retour), el('h1', {}, T('whichList')),
      ...['vrac', ...listes().map(l => l.id)].map(l => el('button', { type: 'button', class: 'item pick', 'aria-pressed': String(ou === l), onclick: () => apres(l) },
        el('b', {}, l === 'vrac' ? T('noList') : nom(l), el('small', {}, l === 'vrac' ? T('loose') : T('placesIn', { n: du(l).length }))), ou === l && check())),
      item(T('newList'), '+', () => { nommer = { retour: 'ranger', apres }; open('nouvelle'); })];
  },
  // Créer une liste, ou changer son nom.
  nouvelle: () => {
    const { id, retour, apres } = nommer, avant = id ? nom(id) : '';
    const fini = () => {
      const name = champ.value.trim().replace(/\s+/g, ' ');
      if (!name) return;
      const meme = listes().find(l => l.id !== id && pareil(l.name, name));
      if (meme) { if (!id) return apres(meme.id); say(T('sameList')); return tell(T('sameList')); } // deux listes du même nom ne se distingueraient plus
      const l = id || 'l' + Date.now().toString(36);
      if (!listes().length) indice = true;
      state.lists = id ? listes().map(x => x.id === id ? { ...x, name } : x) : [...listes(), { id: l, name }];
      save();
      apres(l);
    };
    const champ = el('input', { type: 'search', value: avant, maxlength: 40, enterkeyhint: 'done', oninput: () => { ok.disabled = !champ.value.trim(); }, onkeydown: e => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) fini(); } });
    const ok = el('button', { type: 'button', class: 'ajouter', onclick: fini }, T(id ? 'saveName' : 'create'));
    ok.disabled = !avant;
    return [chevron(() => open(retour)), el('h1', {}, T(id ? 'rename' : 'newList')), el('label', { class: 'champ cherche' }, T('listName'), champ), ok];
  },
  suivre: () => [
    chevron(() => open(null)),
    el('h1', {}, T('follow')),
    ...ensembles().filter(l => !l || du(l).length).map(l => el('button', { type: 'button', class: 'item pick', 'aria-pressed': String(suivie() === l), onclick: () => { state.suivie = l; save(); reset(); open(null); } },
      el('b', {}, nom(l), el('small', {}, bilan(du(l)))), suivie() === l && check()))],
  more: () => {
    const p = byId(state.current);
    return [
      chevron(() => open(null)),
      el('h1', {}, p.name),
      p.desc && el('p', {}, p.desc),
      p.note && el('p', {}, p.note),
      item(T('skip'), '', () => { page = null; leave('skip'); }),
      el('a', { class: 'item', href: mapsUrl(p), target: '_blank', rel: 'noopener noreferrer' }, T('maps')),
      va(motMenu(), '', () => open('menu'))].filter(Boolean);
  }
};

/* ---------- Cocher plusieurs lieux en glissant le doigt ---------- */
// Sur les cases, le doigt coche dès qu'il glisse. Ailleurs, il reste d'abord posé un instant : un geste rapide fait défiler, comme partout.
// Tout ce qui est entre le départ et le doigt prend l'état du premier lieu touché ; en revenant en arrière, chaque lieu retrouve le sien.
function balayer(rows, coche, compte) {
  const POSE = 350, JEU = 8, LENT = 100, VITE = 520; // ms, px, puis px par seconde
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  let g = null, defile = -1e9, fin = -1e9;
  const stop = () => { if (g) { clearTimeout(g.pose); cancelAnimationFrame(g.image); } g = null; };
  const part = () => {
    document.activeElement?.blur();
    g.lignes = [...rows.querySelectorAll('.coche')];
    g.avant = g.lignes.map(b => b.getAttribute('aria-pressed') === 'true');
    g.de = g.a = g.lignes.indexOf(g.b);
    if (g.de < 0) return stop();
    g.oui = !g.avant[g.de];
    coche(g.b, g.oui); compte();
    g.haut = g.haut0 = corps().scrollTop; g.quand = performance.now();
    g.image = requestAnimationFrame(avance);
  };
  const suit = () => {
    const r = corps().getBoundingClientRect(), y = clamp(g.y, r.top, r.bottom - 1), i = g.lignes.findIndex(b => b.getBoundingClientRect().bottom > y), a = Math.max(i < 0 ? g.lignes.length - 1 : i, g.y > r.bottom && g.haut >= g.haut0 ? g.de : 0); // le bouton « Ranger » arrivé sous le doigt a pu couvrir le premier lieu
    if (a === g.a) return;
    for (let k = Math.min(g.de, g.a, a); k <= Math.max(g.de, g.a, a); k++) coche(g.lignes[k], k >= Math.min(g.de, a) && k <= Math.max(g.de, a) ? g.oui : g.avant[k]);
    g.a = a; compte();
  };
  // Près du bas ou du haut, la liste avance toute seule, de plus en plus vite vers le bord.
  const avance = t => {
    if (!g) return;
    if (!g.b.isConnected) return stop(); // la page a changé sous le doigt
    const c = corps(), r = c.getBoundingClientRect(), bord = Math.min(90, r.height / 5), bas = (g.y - r.bottom + bord) / bord, haut = (r.top + bord - g.y) / bord, dt = Math.min(50, Math.max(0, t - g.quand)) / 1000;
    const sens = bas > 0 && g.y > g.y0 + JEU ? 1 : haut > 0 && g.y < g.y0 - JEU ? -1 : 0;
    g.quand = t;
    if (sens) { g.haut = clamp(g.haut + sens * dt * (LENT + (VITE - LENT) * Math.min(1, sens > 0 ? bas : haut)), 0, c.scrollHeight - c.clientHeight); c.scrollTop = g.haut; } else g.haut = c.scrollTop;
    suit();
    g.image = requestAnimationFrame(avance);
  };
  rows.addEventListener('touchstart', e => {
    const b = e.target.closest('.coche'), t = e.touches[0];
    stop();
    fin = -1e9;
    corps().onscroll = () => { defile = performance.now(); };
    if (!b || e.touches.length > 1 || performance.now() - defile < 120) return; // un doigt qui arrête la liste lancée ne coche rien
    g = { b, x: t.clientX, y: t.clientY, y0: t.clientY, cases: t.clientX < b.firstChild.getBoundingClientRect().right + 14 };
    g.pose = setTimeout(part, POSE);
  }, { passive: true });
  rows.addEventListener('touchmove', e => {
    if (!g) return;
    const t = e.touches[0], loin = Math.hypot(t.clientX - g.x, t.clientY - g.y0) > JEU;
    if (!e.cancelable || !g.lignes && !g.cases && loin) return stop(); // la liste défile
    g.y = t.clientY;
    if (!g.lignes && !g.cases) return;
    e.preventDefault();
    g.bouge = true;
    if (!g.lignes && loin) { clearTimeout(g.pose); part(); }
  }, { passive: false });
  rows.addEventListener('touchend', e => {
    if (!g) return;
    if (!g.lignes && g.bouge) part(); // un toucher à peine tremblé sur une case
    if (g && g.lignes) { suit(); e.preventDefault(); fin = performance.now(); if (g.bouge) sound('tap'); }
    stop();
  });
  rows.addEventListener('touchcancel', stop);
  // Après un appui long sans bouger, l'iPhone envoie quand même un clic : il décocherait.
  rows.addEventListener('click', e => { if (performance.now() - fin < 700) { e.stopPropagation(); e.preventDefault(); } fin = -1e9; }, true);
}

/* ---------- Listes ---------- */
// Ouvre une liste. Les lieux ajoutés depuis la dernière fois y passent en premier, puis le chiffre s'en va.
function voir(l) {
  if (l !== vueListe) { tab = 'todo'; query = ''; } // la recherche d'une liste ne cache pas les lieux d'une autre
  vueListe = l;
  frais = nouveaux().filter(id => !l || rang(id) === l);
  if (frais.length) { tab = 'todo'; query = ''; state.neufs = nouveaux().filter(id => !frais.includes(id)); save(); }
  open('list');
}
const titre = l => el('span', { class: nom(l).length > 14 ? 'court long' : 'court' }, nom(l));
function toutVoir() { state.suivie = null; save(); reset(); draw(); }
function remplir(l) {
  sel = null;
  was = 'lieux'; // on entre dans la liste, sans repasser par l'écran principal
  tab = 'todo';
  query = '';
  pour = l;
  choisis = new Set();
  page = 'list';
  draw();
}
function place(ids, l) {
  const dans = { ...state.dans };
  ids.forEach(id => { if (l === 'vrac') delete dans[id]; else dans[id] = l; });
  if (state.dans || Object.keys(dans).length) state.dans = dans;
  save();
  picks = null;
}
// Range plusieurs lieux d'un coup, avec de quoi annuler.
function range(ids, l, apres) {
  const avant = ids.map(id => [id, rang(id)]);
  place(ids, l);
  apres();
  annonce(T('moved', { n: ids.length }), () => avant.forEach(([id, l]) => place([id], existe(l) || 'vrac')));
}
// Supprimer une liste ne supprime aucun lieu : ils reviennent en vrac.
function jeter(l) {
  const n = du(l).length;
  question(T('delListAsk', { name: nom(l) }), n ? T('delListNote', { n }) : T('delListEmpty'), T('keepList'), () => {
    const i = listes().findIndex(x => x.id === l), liste = listes()[i], ids = du(l).map(p => p.id), suivait = state.suivie === l, fetes = (state.grandes || {})[l];
    place(ids, 'vrac');
    state.lists = listes().filter(x => x.id !== l);
    if (suivait) state.suivie = null;
    if (fetes) delete state.grandes[l];
    save();
    vueListe = null;
    open(listes().length ? 'lieux' : 'list');
    annonce(T('listGone'), () => { state.lists = [...listes().slice(0, i), liste, ...listes().slice(i)]; place(ids.filter(id => rang(id) === 'vrac'), l); if (suivait && !state.suivie) state.suivie = l; if (fetes) state.grandes = { ...state.grandes, [l]: fetes }; save(); if (page === 'list') page = 'lieux'; });
  });
}

/* ---------- Suppression de lieux ---------- */
// La question monte du bas de l'écran, aux couleurs du menu et dans l'écriture du style.
function question(titre, texte, garder, faire) {
  if (document.querySelector('.confirme')) return;
  const from = document.activeElement, shut = () => { box.remove(); if (from && from.isConnected) from.focus({ preventScroll: true }); };
  const non = btn(garder, shut, 'second');
  const box = el('div', { class: 'confirme', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'delq', 'aria-describedby': 'dels', onkeydown: e => { if (e.key === 'Escape') shut(); } }, el('button', { type: 'button', class: 'dehors', 'aria-label': T('close'), onclick: shut }),
    el('div', { class: 'question' }, el('div', { class: 'mid' }, el('h1', { id: 'delq' }, titre), el('p', { id: 'dels' }, texte)), non, btn(T('del'), () => { box.remove(); faire(); }, 'go')));
  document.body.append(box);
  hush(); // le panneau arrive sous le doigt : un double toucher ne supprime rien
  non.focus({ preventScroll: true });
}
function demande(ids, apres) {
  const p = ids.length === 1 && byId(ids[0]), n = ids.length, l = suivie() && ids.every(id => rang(id) === suivie()) && du(suivie()).length > ids.length ? suivis() : pool(), fait = count('done', l), total = l.length; // le score affiché à l'écran principal
  question(p ? T('delOne', { n, name: p.name }) : T('delSome', { n }),
    n === total ? T('delEmpty') : T('delScore', { a: `${fait} / ${total}`, b: `${fait - ids.filter(id => status()[id] === 'done').length} / ${total - n}` }), T('delKeep', { n }), () => retire(ids, apres));
}
let bandeau = 0;
// Ce qui vient d'être fait, en bas de la liste, avec un bouton pour revenir en arrière.
function annonce(texte, defaire) {
  const fin = () => { clearTimeout(bandeau); document.querySelector('.fait')?.remove(); };
  fin();
  document.body.append(el('div', { class: 'fait' }, el('span', {}, texte), btn(T('undo'), () => { fin(); defaire(); save(); reset(); draw(true); })));
  bandeau = setTimeout(fin, 10000);
  say(texte);
}
function retire(ids, apres) {
  // De quoi tout remettre à sa place, sans toucher à ce qui aurait changé entre-temps.
  const avant = { places: state.places, status: { ...state.status }, dans: { ...state.dans }, trio: state.trio || [], neufs: state.neufs || [], current: state.current, grandes: state.grandes }, garde = l => l.filter(id => !ids.includes(id));
  state.places = state.places.filter(p => !ids.includes(p.id));
  ids.forEach(id => { delete state.status[id]; if (state.dans) delete state.dans[id]; });
  if (state.trio) state.trio = garde(state.trio);
  if (state.neufs) state.neufs = garde(state.neufs);
  if (ids.includes(state.current)) state.current = null;
  if (undo && ids.includes(undo.id)) undo = null;
  if (!state.places.length) delete state.grandes; // plus aucun lieu : on repart de zéro, fêtes comprises
  save();
  reset();
  apres();
  annonce(T('deleted', { n: ids.length }), () => {
    const la = new Set(state.places.map(p => p.id)), rendus = ids.filter(id => !la.has(id)), rang = new Map(avant.places.map((p, i) => [p.id, i]));
    state.places = [...state.places, ...avant.places.filter(p => rendus.includes(p.id))].sort((a, b) => (rang.get(a.id) ?? Infinity) - (rang.get(b.id) ?? Infinity));
    rendus.forEach(id => { if (avant.status[id]) state.status[id] = avant.status[id]; if (existe(avant.dans[id])) place([id], avant.dans[id]); });
    ['trio', 'neufs'].forEach(k => { const l = avant[k].filter(id => rendus.includes(id)); if (l.length) state[k] = [...(state[k] || []), ...l]; });
    if (!state.current && rendus.includes(avant.current)) state.current = avant.current;
    if (avant.grandes && !state.grandes) state.grandes = avant.grandes;
  });
}

/* ---------- Actions ---------- */
function reset() { arrived = false; offset = 0; glisse = 0; picks = null; counts.clear(); }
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
// Découpe le fond d'une bande le long de sa séparation, pour laisser voir ce qui est derrière.
function notch(band, off) {
  const old = band.querySelector('.under');
  if (old) old.remove();
  band.classList.remove('notched');
  const p = band.querySelector('.cut .p');
  const cut = band.querySelector('.cut'), nuage = !p && cut && cut.dataset.for === 'lahaut'; // un banc de nuages n'a pas de trait : le fond s'y fond
  if (off || !p && !nuage) return;
  if (!nuage) {
  const box = p.ownerSVGElement.viewBox.baseVal, kx = cut.offsetWidth / box.width, ky = cut.offsetHeight / box.height, long = p.getTotalLength(), at = [];
  for (let i = 0; i < 240; i++) { const q = p.getPointAtLength(long * i / 240); at.push(`${(q.x * kx).toFixed(1)}px ${(q.y * ky + cut.offsetTop).toFixed(1)}px`); }
  band.style.setProperty('--notch', `polygon(evenodd, 0 -9px, 100% -9px, 100% 100%, 0 100%, 0 -9px, ${at.join(', ')}, ${at[0]}, 0 -9px)`);
  }
  const under = el('span', { class: 'under' });
  under.style.background = band.style.background;
  band.prepend(under);
  band.classList.add('notched');
}
// Bandes défilées (plus de trois lieux) : pendant le vol, le défilement devient un simple décalage des bandes. Rend de quoi le rétablir.
function decale(y) {
  if (!y) return () => {};
  const c = $('choose'), all = [...$('bands').children], tops = all.map(b => b.style.top), part = y / $('bands').offsetHeight * 100;
  const hauteur = b => { if (b.dataset.y0) b.dataset.y0 = b.offsetTop; }; // Piscine y peint son nombre
  c.classList.add('fige');
  c.scrollTop = 0;
  all.forEach((b, i) => { b.style.top = parseFloat(tops[i]) - part + '%'; hauteur(b); });
  $('top').style.translate = `0 ${-y}px`;
  return () => {
    all.forEach((b, i) => { b.style.top = tops[i]; hauteur(b); });
    $('top').style.translate = '';
    c.classList.remove('fige');
    c.scrollTop = y;
  };
}
// La bande touchée s'étend et pousse les autres dehors ; au retour, le même film à l'envers.
function stretch(band, back) {
  busy = true;
  const pose = decale($('choose').scrollTop);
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
  const z = width($('num').textContent), big = parseFloat(getComputedStyle($('num')).fontSize) / parseFloat(getComputedStyle(n).fontSize);
  const box = $('num').getBoundingClientRect(), dy = box.top + box.height / 2 - (a.top + a.height / 2 + H - band.getBoundingClientRect().bottom - (goal - pad));
  const dx = innerWidth / 2 + parseFloat(getComputedStyle($('num')).textIndent) / 2 * z - (a.left + a.width / 2), // même retrait que #num, dont les chiffres sont serrés
     [ms, easing] = Passage.FLY[Skin.name], o = { easing, direction: back ? 'reverse' : 'normal' };
  if (!calm.matches) Passage.flair(Skin.name, back);
  // Un nombre penché (Manga) se déplace dans son propre repère : on redresse le trajet.
  const lean = (parseFloat(getComputedStyle(n).rotate) || 0) * Math.PI / 180, ax = dx * Math.cos(lean) + dy * Math.sin(lean), ay = dy * Math.cos(lean) - dx * Math.sin(lean);
  // Les séparations dessinées restent collées aux bords qui bougent, et ne quittent l'écran qu'avec eux.
  const edge = b => { const c = b && b.querySelector('.cut'); return c ? [c.offsetTop, c.offsetHeight] : [0, 0]; }, spot = all.indexOf(band);
  const up = spot ? Math.max(0, edge(band)[0] + edge(band)[1]) : 0, low = Math.max(0, -edge(all[spot + 1])[0]);
  // La bande touchée devient une fenêtre sur le décor de la flèche ; ses voisines passent devant, découpées par leur séparation.
  const own = Styles.all[Skin.name] || {}, pane = ['manga', 'estampe', 'maillot', 'lahaut'].includes(Skin.name) || !!own.pane, sky = $('qbg').style.background, next = all[spot + 1];
  // Sous une séparation découpée, la fenêtre continue jusqu'au trait.
  const nuages = Skin.name === 'lahaut', under = pane && next && next.querySelector('.cut .p') ? edge(next)[1] : nuages && next ? 72 : 0;
  // Cassette : la bande du dessus sort tout entière, cachée derrière la fiche qui monte.
  const [out, gap, lean2] = spot && own.leave ? own.leave(all[spot - 1], spot) : [0, 0, 0];
  if (pane) { document.body.classList.add('pane'); band.classList.add('open'); if (next) notch(next); }
  const dessus = nuages && spot ? all[spot - 1] : null; if (dessus) { notch(dessus); dessus.classList.add('dessus'); }
  const from = pane ? 'transparent' : band.style.background, moves = all.map(b => {
    const t = parseFloat(b.style.top), h = parseFloat(b.style.height);
    return b === band ? play(b, { top: [t + '%', `calc(0% - ${up}px)`], height: [`calc(${h}% + ${under}px)`, `calc(100% + ${up + low + under}px)`], background: [from, pane ? from : sky] }, ms, o)
      : play(b, { top: [t + '%', t < at ? `calc(${t - at}% - ${up + out}px)` : `calc(${t + 100 - end}% + ${low}px)`] }, ms, o);
  });
  if (pressed !== 'none') moves.push(play(inner, { scale: [pressed, 1] }, 200, { easing: 'ease-out' }));
  moves.push(play(inner, { bottom: [pad + under + 'px', goal + low + under + 'px'] }, ms, o));
  moves.push(play(n, { transform: ['none', `translate(${ax}px, ${ay}px) ${scale($('num').textContent, big)}`] }, ms, o));
  band.querySelectorAll('.side, .km').forEach(x => moves.push(play(x, { opacity: [1, 0, 0, 0] }, ms, o)));
  // Le choix est la page de gauche, la flèche celle de droite : ce qui leur est propre glisse dans ce sens.
  moves.push(play($('top'), { opacity: [1, 0, 0], transform: ['none', 'translateX(-60vw)'] }, ms, o));
  const text = band.querySelector('.label'), same = Math.abs(text.offsetHeight - $('qname').offsetHeight) < 1 && $('qname').firstChild.style.fontSize === getComputedStyle(text.firstChild).fontSize;
  if (same) $('qname').style.visibility = 'hidden';
  else moves.push(play(text, { opacity: [1, 0, 0] }, ms, o), play($('qname'), { opacity: [0, 0, 1], transform: [`translateY(${text.getBoundingClientRect().bottom - $('qname').getBoundingClientRect().bottom}px)`, 'none'] }, ms, o));
  [...q.children].filter(x => !['qbg', 'num', 'qname', 'deco'].includes(x.id)).forEach(x => moves.push(play(x, { opacity: [0, 0, x.id === 'arrow' ? x.style.opacity || 1 : 1], transform: ['translateX(60vw)', 'none'] }, ms, o)));
  if (out) { const cut = y => `polygon(-9px -40px, 110% -40px, 110% calc(100% + ${y + lean2}px), -9px calc(100% + ${y - lean2}px))`; moves.push(play(all[spot - 1], { clipPath: [cut(0), cut(gap + out)] }, ms, o)); }
  if (pane) { moves.push(play(band, { opacity: [1, 0, 0] }, ms, { ...o, pseudoElement: '::before' })); band.querySelectorAll('.ciel, .vue').forEach(x => moves.push(play(x, { opacity: [1, 0, 0] }, ms, o))); }
  // Le décor ne glisse pas comme un texte : la mer monte, la rue fonce vers toi, le tissu se tend.
  const stage = { estampe: { opacity: [0, 1, 1] }, manga: { transform: ['scale(1.7)', 'none'], opacity: [0, 1, 1, 1] }, maillot: { opacity: [0, 0, 1] } }[Skin.name];
  if (stage && $('deco')) moves.push(play($('deco'), stage, ms, o));
  // Son banc de nuages se dissipe sur place au lieu de monter avec elle.
  if (nuages && spot) moves.push(play(band.querySelector('.cut'), { opacity: [1, 0, 0], offset: [0, .3, 1] }, ms, { ...o, easing: 'linear' }));
  // Là-haut : les tours et leur mer de nuages montent du bas et y restent ; au retour, elles y redescendent.
  if (Skin.name === 'lahaut') [['.fond', '44vh'], ['.devant', '18vh'], ['.brume', '18vh'], ['.astre', '9vh']].forEach(([c, y]) => moves.push(play($('deco').querySelector(c), { translate: ['0 ' + y, '0 0'], opacity: [0, 1, 1] }, ms, o)));
  if (Skin.name === 'estampe') $('deco').querySelectorAll(':scope > :is(.es-cote, .es-bande, .barque, .es-vague, .es-fond)').forEach(x => moves.push(play(x, { translate: ['0 46vh', '0 0'] }, ms, o)));
  Promise.all(moves.map(x => x.finished)).catch(() => {}).then(() => {
    q.classList.remove('flying');
    $('qname').style.visibility = '';
    show(back ? 'choose' : 'quest');
    moves.forEach(x => x.cancel());
    pose();
    inner.style.scale = inner.style.transition = '';
    document.body.classList.remove('busy', 'pane');
    band.classList.remove('open');
    if (next) notch(next, true);
    if (dessus) { notch(dessus, true); dessus.classList.remove('dessus'); }
    busy = false;
    // Le décor entre en scène une fois le nombre posé.
    if (!back && !calm.matches) { q.classList.add('landed'); setTimeout(() => q.classList.remove('landed'), 900); }
    tick();
    paint(0);
  });
}
function pick(p, band) {
  if (busy) return;
  begin(p);
  was = 'quest';
  counts.forEach((c, id) => { if (id !== p.id) counts.delete(id); });
  tick(); // la bande de la nouvelle version s'en va avant l'envol
  keepAwake();
  stretch(band, false);
}
// Le décor plein de Pixel sort d'abord : il cacherait le nombre pendant son retour.
function goBack() {
  if (busy) return;
  if (calm.matches || Skin.name !== 'pixel') return comeBack();
  busy = true;
  document.body.classList.add('busy');
  $('quest').classList.add('leaving');
  setTimeout(() => { busy = false; document.body.classList.remove('busy'); $('quest').classList.remove('leaving'); comeBack(); }, 170);
}
function comeBack() {
  const p = byId(state.current), g = ghost();
  state.current = null;
  arrived = false;
  // Peu de chemin fait : on retrouve les mêmes bandes. Sinon, les trois plus proches, dont le lieu quitté.
  if (picks && me && picks.some(x => x.id === p.id) && Geo.distance(pickedFrom, me) < 150) pickedFrom = { ...me };
  else { picks = null; offset = 0; }
  keep = combien() > 1 ? p.id : null; // un seul lieu proposé : toujours le plus proche
  save();
  keepAwake();
  draw(true);
  const band = [...$('bands').children].find(b => b.dataset.id === p.id);
  if (band && !$('choose').hidden) stretch(band, true); else melt(g, { back: true });
}
$('back').addEventListener('click', goBack);
// Un glissement du doigt vers la droite ramène aussi à la page des lieux.
let touch = null;
$('quest').addEventListener('touchstart', e => { touch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
$('quest').addEventListener('touchend', e => {
  if (!touch || page) return;
  const t = e.changedTouches[0], dx = t.clientX - touch.x, dy = Math.abs(t.clientY - touch.y);
  touch = null;
  if (dx > 70 && dy < dx / 2) { if (!busy) sound('back'); goBack(); }
}, { passive: true });
$('more').addEventListener('click', () => { if (!busy) open('more'); });
$('done').addEventListener('click', () => { if (!busy) leave('done'); });

function leave(mark) {
  const p = byId(state.current), before = status()[p.id];
  const book = state.test || state;
  undo = { id: p.id, before, grandes: book.grandes };
  if (mark === 'done' && before !== 'done') book.trio = [...(book.trio || []), p.id];
  if (before !== 'done') status()[p.id] = mark; // passer une quête déjà faite ne retire pas le point
  state.current = null;
  // Un lieu refait plusieurs fois ne compte qu'une fois.
  // Quand la liste suivie se termine, la fête ne montre que ses lieux et son score ; les autres attendent la prochaine.
  const faits = [...new Set(book.trio || [])].map(byId).filter(q => q && status()[q.id] === 'done'), dedans = q => rang(q.id) === suivie(), finie = mark === 'done' && dedans(p) && todo().length > 0 && !todo(suivis()).length;
  const trio = finie ? faits.filter(dedans) : faits, cadre = suivie() && trio.every(dedans) ? suivis() : pool(), last = mark === 'done' && trio.length > 0 && (finie || !todo().length), full = trio.length >= rythme() || last, party = full && !calm.matches; // autant de lieux qu'à l'écran de choix, ou les derniers de la liste
  if (full) book.trio = faits.filter(q => !trio.includes(q)).map(q => q.id);
  const grand = party && last && Fete.grande() && fini(book), cle = suivie() || 'tout';
  say(full && trio.length === 3 ? T('saidThree') : full && trio.length > 1 ? `${trio.length} ${T('found', { n: trio.length })}` : T(mark === 'done' ? 'saidDone' : 'saidSkip'));
  if (!party) { if (mark === 'done') sound(full ? 'party' : 'done'); save(); reset(); return draw(); }
  if (look.son && !grand) Son.party(Skin.name, trio.length);
  // Assez de lieux terminés, même en plusieurs jours, ou la liste finie : la fête, puis la suite dessous.
  state.current = p.id;
  busy = true;
  document.body.classList.add('busy');
  save();
  Fete.run({ ...(grand ? { grande: true, son: look.son && (hits => Son.grande(Skin.name, hits)), trio: grand, titre: T('fullList'), sous: `${suivie() ? court(nom(suivie())) + ' · ' : ''}${grand.length} ${T('found', { n: grand.length })}` } : { trio }), score: grand ? grand.length : count('done', cadre), total: grand ? grand.length : cadre.length, skip: Son.hush, screen: current }, () => {
    busy = false;
    document.body.classList.remove('busy');
    state.current = null;
    save();
    reset();
    draw(true);
  }).then(() => {
    hush(); // un doigt encore posé ne touche rien sur l'écran suivant
    // Notée une fois montrée : coupée par la fermeture de l'appli, elle reviendra avec le prochain lieu fini.
    if (grand) { const b = state.test || state; b.grandes = { ...b.grandes, [cle]: grand.map(q => q.id) }; save(); }
  });
}
// La grande fête : liste suivie finie (ou tous les lieux, sans liste), cinq lieux découverts au moins, puis cinq nouveaux depuis la dernière.
// Rend les lieux à fêter, ou null. Les lieux sans liste ne forment pas une liste : la petite fête leur suffit.
const ASSEZ = 5, court = n => [...n].length > 28 ? [...n].slice(0, 27).join('').trim() + '…' : n;
function fini(book) {
  const l = suivie(), cle = l || 'tout', faits = suivis().filter(p => status()[p.id] === 'done'), vus = new Set([].concat((book.grandes || {})[cle] || []));
  if (l === 'vrac' || todo(suivis()).length || faits.length < ASSEZ || faits.filter(p => !vus.has(p.id)).length < ASSEZ) return null;
  return faits;
}
function undoLast() {
  const book = state.test || state;
  book.trio = (book.trio || []).filter(id => id !== undo.id);
  if (undo.before) status()[undo.id] = undo.before; else delete status()[undo.id];
  if (undo.grandes) book.grandes = undo.grandes; else delete book.grandes;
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
// Autant de lieux d'essai que l'écran de choix en montre, tous à quelques minutes à pied.
const ESSAI = () => rythme() > 3 ? [80, 120, 160, 200, 250] : [80, 150, 250];
function makeTest() {
  wantTest = 0;
  undo = null;
  const start = Math.random() * 360;
  state.test = {
    held, status: {},
    places: ESSAI().map((d, i, l) => ({
      id: 'essai-' + (i + 1), ...Geo.move(me, start + i * 360 / l.length, d), emoji: '🎯', name: T('testName', { n: i + 1 }),
      desc: '', note: T('testNote')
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
async function backup() {
  const name = `${T('backupFile')}-${new Date().toLocaleDateString('sv')}.json`;
  const file = new File([JSON.stringify({ kocchi: 1, places: state.places, status: state.status, ...(state.lists?.length ? { lists: state.lists, dans: state.dans } : {}) })], name, { type: 'application/json' });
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
  return { places, ignored: 0, marks, lists: propres(b.lists), dans: Object.entries(b.dans || {}) };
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
    return tell(T('badFile'));
  }
  // Fusion : un petit fichier de nouveautés complète la liste, la progression est gardée.
  const merged = new Map(state.places.map(p => [p.id, p])), before = merged.size, connus = new Set(merged.keys());
  // Une ligne « ❌ Nom » retire le lieu placé au même endroit.
  let gone = 0;
  res.places = res.places.filter(p => {
    if (p.emoji !== '❌') return true;
    if (merged.delete(p.id)) gone++;
    delete state.status[p.id];
    if (state.dans) delete state.dans[p.id];
    if (state.current === p.id) state.current = null;
    return false;
  });
  res.places.forEach(p => merged.set(p.id, p));
  state.places = [...merged.values()];
  (res.marks || []).forEach(([id, v]) => { if (merged.has(id) && state.status[id] !== 'done') state.status[id] = v; });
  // Les listes d'une sauvegarde reviennent aussi ; un lieu déjà rangé garde sa place.
  if (res.lists?.length) {
    const ici = Array.isArray(state.lists) ? [...state.lists] : [], sous = new Map(), dans = { ...state.dans };
    res.lists.forEach(l => { let x = ici.find(y => y.id === l.id) || ici.find(y => pareil(y.name, l.name)); if (!x) ici.push(x = l); sous.set(l.id, x.id); });
    res.dans.forEach(([id, l]) => { if (merged.has(id) && sous.has(l) && !ici.some(x => x.id === dans[id])) dans[id] = sous.get(l); });
    state.lists = ici;
    state.dans = dans;
  }
  if (res.places.some(p => !connus.has(p.id))) state.suivie = null; // les nouveaux lieux se voient tout de suite, même si on suivait une liste
  if (state.test || wantTest) { state.current = (state.test ? state.test.held : held) || null; state.test = null; wantTest = 0; held = null; }
  undo = null;
  save();
  garde();
  const said = [merged.size > before ? T('added', { n: merged.size - before, total: merged.size }) : T('updated', { n: res.places.length }),
    gone && T('removed', { n: gone }), res.ignored && T('ignored', { n: res.ignored })].filter(Boolean).join(' ');
  reset();
  draw();
  tell(said);
});

/* ---------- Mise à jour en direct ---------- */
function gpsText() {
  if (geoError === 'denied') return T('gpsDenied');
  if (geoError === 'unavailable' && !me) return T('gpsNone');
  if (!me) return T('gpsSearch');
  const age = Math.round((Date.now() - me.at) / 1000);
  if (age > 30) return T('gpsLost', { n: age });
  if (me.acc > 1000) return T('gpsRough');
  if (me.acc > 60) return T('gpsWide', precision());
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
  fillSheet([menuBtn(), listes().length && !wantTest && listeBtn('menu lang'), ...build()]);
}
function tickChoose() {
  if (wantTest) {
    // Points posés seulement quand la position est fiable, sinon ils tombent trop loin.
    if (me && (me.acc <= 40 || (Date.now() - wantTest > 25000 && me.acc <= 150))) { makeTest(); picks = null; return draw(); }
    message('wait', () => [mid(el('h1', {}, T('waiting')), el('p', { id: 'wait' })), btn(T('cancel'), endTest, 'second')]);
    return put($('wait'), me ? T('waitNow', precision()) : T('waitOut'));
  }
  if (!me) return message('gps' + (geoError || ''), () => [mid(el('h1', {}, T(geoError ? 'gpsNoneShort' : 'gpsSearch')))]);
  // La liste ne change que si tu as vraiment bougé : elle ne saute pas sous ton doigt.
  // Tant que les lieux sont défilés, ils gardent aussi leur place.
  const moved = picks && glisse < 40 && (Geo.distance(pickedFrom, me) > Math.max(50, me.acc) || pickedFrom.acc > me.acc * 3 + 20);
  if (!picks || moved || !['bands', 'rows', 'away', 'empty'].includes(box)) {
    const before = picks && picks.map(p => p.id).join(), size = combien();
    if (moved) offset = 0;
    if (!picks || moved) {
      const all = todo(suivis()).map(p => [Geo.distance(me, p), p]).sort((a, b) => a[0] - b[0]);
      // Seulement la région où tu es : « 3 autres » ne propose jamais une autre ville.
      const region = all.filter(x => x[0] < 50000), list = (region.length ? region : all).map(x => x[1]);
      if (offset >= list.length) offset = 0;
      picks = list.slice(offset, offset + size);
      glisse = 0;
      const left = list.find(p => p.id === keep);
      if (left && !offset && size > 1 && !picks.includes(left)) picks[picks.length - 1] = left;
      keep = null;
      picks.total = list.length;
      pickedFrom = { ...me };
    }
    const near = picks[0] && Geo.distance(me, picks[0]);
    if (!picks.length) {
      box = '';
      // Une liste suivie est finie : la suite est ailleurs.
      if (suivie() && todo().length) message('empty', () => [mid(el('p', { class: 'big' }, String(count('done', suivis()))), el('p', {}, el('b', {}, T('found', { n: count('done', suivis()) }))), el('p', {}, count('skip', suivis()) ? T('skippedAre') : T('listDone', { name: nom(suivie()) }))),
        undo && btn(T('undoLast'), undoLast, 'second'), btn(T('seeAll'), toutVoir, 'go')]);
      else message('empty', () => [mid(el('p', { class: 'big' }, String(count('done'))), el('p', {}, el('b', {}, T('found', { n: count('done') }))),
        el('p', {}, T(count('skip') ? 'skippedAre' : 'allDone', { n: count('done') }))),
        undo && btn(T('undoLast'), undoLast, 'second'), state.test && btn(T('endTest'), endTest, 'go')]);
    } else if (near > 50000 && !state.test) {
      box = '';
      message('away', () => [mid(el('p', { class: 'big' }, digits(near)[0]), el('p', {}, el('b', {}, suivie() ? T('kmAwayList', { u: digits(near)[1], name: nom(suivie()) }) : T('kmAway', { u: digits(near)[1] }))), el('p', {}, T('meanwhile'))), suivie() && btn(T('seeAll'), toutVoir, 'second'), btn(T('testsShort', { n: ESSAI().length }), startTest, 'go')]);
    } else if (size === Infinity) {
      if (box === 'rows' && before === picks.map(p => p.id).join()) return;
      const g = drawing ? null : ghost();
      box = 'rows';
      buildRows();
      melt(g, { big: false });
    } else if (box !== 'bands' || before !== picks.map(p => p.id).join()) {
      const g = drawing ? null : ghost();
      box = 'bands';
      buildBands();
      show('choose');
      $('choose').scrollTop = glisse;
      if (g) paint(0);
      melt(g, { big: false });
    }
  }
  if (box === 'bands') picks.forEach((p, i) => { track(p); put($('bands').children[i].querySelector('.dir'), whereTo(p)); });
  if (box === 'rows') fillRows();
}
// Tous les lieux : une liste, du plus près au plus loin. La couleur de la distance reste celle des bandes.
function buildRows() {
  counts.clear();
  const rows = picks.map(p => el('button', { type: 'button', class: 'item pick lieu', onclick: () => { if (busy) return; begin(p); draw(); } },
    el('span', { class: 'chip ' + Skin.name }, el('span'), el('small')), el('b', {}, el('span', {}, p.name), p.desc && el('small', {}, p.desc)), el('i', { class: 'emo', 'aria-hidden': 'true' }, Emojis.pose(p.emoji))));
  fillPage([el('h1', {}, listes().length ? listeBtn() : bilan(pool())),
    el('span', { class: 'actions' }, undo && btn(T('undo'), undoLast), state.test && btn(T('endTest'), endTest), btn(motMenu(), () => { if (!busy) open('menu'); })), ...rows]);
  $('page').classList.add('tous');
  show('page');
  corps().addEventListener('scroll', e => { if (e.target.isConnected && !e.target.closest('.ghost') && box === 'rows') glisse = e.target.scrollTop; }, { passive: true });
  corps().scrollTop = glisse;
  fillRows();
}
function fillRows() {
  [...corps().children].forEach((row, i) => {
    const d = Geo.distance(me, picks[i]), [n, , , loin] = digits(d), chip = row.firstChild;
    put(chip.firstChild, n);
    put(chip.lastChild, loin);
    chip.dataset.n = n;
    chip.classList.toggle('loin', !!loin);
    chip.classList.toggle('long', n.length > 3);
    chip.style.backgroundColor = rgb(heat(d));
    chip.style.setProperty('--h', rgb(heat(d)));
    chip.style.setProperty('--ink', ink(d));
    chip.dataset.froid = d > 450;
  });
}
function buildBands() {
  counts.clear();
  // La première bande est un peu plus haute : elle porte la ligne du menu.
  // Au-delà de trois, les bandes gardent leur taille et défilent : le haut de la suivante dépasse, pour le montrer.
  const n = picks.length, long = n > 3, first = long ? 38 : n > 1 ? (100 - 8) / n + 8 : 100, rest = long ? 28 : (100 - first) / Math.max(1, n - 1);
  $('choose').classList.toggle('long', long);
  $('bands').replaceChildren(...picks.map((p, i) => {
    track(p);
    const b = el('button', { type: 'button', class: 'band', 'data-id': p.id, onclick: () => pick(p, b) },
      el('span', { class: 'in' }, el('span', { class: 'row' }, el('span', { class: 'big' }), el('span', { class: 'km' }), el('span', { class: 'side' }, el('i', { class: 'emo' }, Emojis.pose(p.emoji)), el('span', { class: 'dir' }))), el('span', { class: 'label' }, ...label(p))));
    b.style.top = (i ? first + rest * (i - 1) : 0) + '%';
    b.style.height = (i ? rest + (long && i === n - 1 ? 3 : 0) : first) + '%';
    return b;
  }));
  const size = combien(), reste = picks.total - offset - size, more = picks.total > size && T(reste > 0 ? 'others' : 'nearest', { n: reste > 0 ? Math.min(size, reste) : size });
  $('top').replaceChildren(...[
    listes().length ? listeBtn() : el('span', { class: 'score' }, bilan(pool())),
    undo && btn(T('undo'), undoLast),
    state.test ? btn(T('endTest'), endTest) : more && btn(more, () => { if (busy) return; offset += size; picks = null; box = ''; tick(); paint(0); }),
    btn(motMenu(), () => { if (!busy) open('menu'); })].filter(Boolean));
}

function tickQuest() {
  const p = byId(state.current);
  if (!me) return;
  track(p);
  const d = Geo.distance(me, p), reach = Math.max(20, Math.min(me.acc, 40)), before = arrived;
  arrived = me.acc <= 50 && d < (arrived ? reach * 1.6 : reach);
  if (arrived && !before) { say(T('saidHere')); sound('arrive'); }
}
// Conseil sous le nombre : seulement quand la flèche ne suffit pas.
function advice() {
  const problem = gpsText();
  if (problem) return problem;
  if (arrived) return T('here');
  const p = byId(state.current), live = compass && Date.now() - compass.at < 3000;
  if (heading() === null) return `${Geo.cardinal(Geo.bearing(me, p))[0].toUpperCase()}${Geo.cardinal(Geo.bearing(me, p)).slice(1)}. ` + (T(compassDenied ? 'compassNo' : 'compassWalk'));
  if (live && compass.beta > 65 && compass.beta < 115) return T('flat');
  if (live && compass.acc > 30) return T('eight');
  if (Geo.distance(me, p) > 2000) return T('train');
  return '';
}

function tick() {
  if (busy) return;
  const m = mode();
  if (running && m === 'choose' && !page) tickChoose();
  if (running && m === 'quest') { tickQuest(); guide(); put($('way'), me ? whereTo(byId(state.current)) : ''); }
  if (m === 'place' && !page) {
    const p = byId(sel);
    if (me) track(p);
    put($('pdir'), me && Geo.distance(me, p) < 50000 ? whereTo(p) : '');
  }
  if (told && Date.now() > told.until) told = null;
  const mot = saveFailed ? T('noSave') : told ? told.text : running && !page && (m === 'choose' || m === 'place') ? gpsText().replace(T('gpsSearch'), '') : '';
  // La nouvelle version attend son tour : jamais pendant une quête, ni à la place d'un autre message.
  const maj = !mot && neuve && !['add', 'neuf', 'emoji', 'nouvelle', 'ranger'].includes(page) && navigator.onLine && !wantTest && !state.test && !(running && state.current), t = nb(maj ? T(renews ? 'updating' : 'newVersion') : mot);
  // Un toucher déjà parti vers le menu ne doit pas tomber sur la bande qui arrive.
  if (maj && !vue) { vue = true; hush(); say(T('newVersion')); }
  $('note').classList.toggle('maj', maj);
  $('note').dataset.go = maj && !renews ? T('update') : '';
  $('note').hidden = !t;
  put($('note'), t);
  // Un message passager ou la nouvelle version passe par-dessus ; un problème qui dure pousse l'écran, pour ne cacher aucun bouton.
  const push = t && !maj && (saveFailed || !told);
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
    const [n, u, , loin] = digits(d);
    put(b.querySelector('.km'), loin); // avant le nombre : le style Compteur lit les deux
    put(b.querySelector('.big'), n);
    // Lu à voix haute par VoiceOver : l'unité, la direction et le nom.
    const dit = [`${n} ${u}`, b.querySelector('.dir').textContent, p.name].filter(Boolean).join(', ');
    if (b.getAttribute('aria-label') !== dit) b.setAttribute('aria-label', dit);
    b.style.background = rgb(heat(d));
    b.style.color = ink(d);
    Skin.band(b, d, rgb(heat(d)), ink(d));
    if (!i) $('top').style.setProperty('--ink', ink(d));
    if (!i) $('top').style.color = ink(d);
  });
  if (m === 'place' && !page && $('pnum')) {
    const d = seen(byId(sel)), [n, , u] = digits(d);
    $('pnum').hidden = d === null;
    if (!$('pnum').firstChild) $('pnum').append(el('span'), el('small'));
    put($('pnum').firstChild, d === null ? '' : n);
    put($('pnum').lastChild, u);
    if ($('pnum').dataset.tient !== $('pnum').textContent) { $('pnum').dataset.tient = $('pnum').textContent; fitBig(); }
    if (d !== null) { $('sheet').style.background = rgb(heat(d)); $('sheet').style.color = ink(d); }
  }
  if (m === 'quest' && !$('quest').hidden) {
    const p = byId(state.current), d = me ? seen(p) : null, [n, u] = digits(d), h = heading(), on = me && h !== null && !arrived;
    put($('num'), n);
    put($('unit'), u);
    $('num').style.transform = scale(n);
    // Position perdue : la dernière couleur reste.
    if (d !== null || !$('qbg').style.background) { $('qbg').style.background = rgb(heat(d === null ? 800 : d)); $('quest').style.color = ink(d === null ? 800 : d); }
    $('arrow').style.opacity = on ? 1 : 0;
    if (on) {
      const goal = Geo.bearing(me, p) - h;
      shown = shown === null ? goal : shown + Geo.turn(goal - shown) * (1 - Math.exp(-dt / 120));
      $('arrow').firstElementChild.style.transform = `rotate(${shown.toFixed(1)}deg)`;
    }
    Skin.quest(d === null ? 3000 : d, heat(d === null ? 800 : d), ink(d === null ? 800 : d), on ? shown : null, p.emoji, arrived);
  } else if (m !== 'quest') shown = null;
  // Le bas de l'écran déborde parfois sur iPhone : le fond de la page prend la couleur d'à côté.
  const low = !$('quest').hidden && !busy ? $('qbg') : !$('choose').hidden ? visible(innerHeight - 1) : null;
  // iOS voile l'heure avec la couleur de <body> : elle suit le haut de l'écran, et <html> le bas.
  const high = !$('quest').hidden && !busy ? $('qbg') : !$('choose').hidden ? visible(0) : !$('sheet').hidden ? $('sheet') : null;
  document.body.style.background = $('note').classList.contains('maj') ? 'var(--second)' : Fete.haut() ? Fete.haut() : high ? high.style.background : '';
  document.documentElement.style.background = low ? low.style.background : '';
}
// La bande que l'on voit à cette hauteur de l'écran.
function visible(y) {
  const at = (glisse + y) / $('choose').offsetHeight * 100;
  return [...$('bands').children].findLast(b => parseFloat(b.style.top) <= at) || $('bands').firstElementChild;
}
$('choose').addEventListener('scroll', () => { if (!busy && box === 'bands' && !$('choose').hidden) glisse = $('choose').scrollTop; }, { passive: true });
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

// iOS n'accepte le son qu'au relâchement du doigt : on écoute « click », pas « pointerdown ».
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('button, a');
  if (b && b.id !== 'done' && !('own' in b.dataset)) sound(b.classList.contains('band') ? 'pick' : b.id === 'back' || b.classList.contains('corner') && b.id !== 'more' ? 'back' : 'tap');
}, true);

/* ---------- Démarrage ---------- */
// Page ouverte deux fois : la plus récente fait foi.
function sync() {
  if (wantTest) return; // la vraie quête est mise de côté, le téléphone ne le sait pas encore
  if (saveFailed) return; // la mémoire de la page est plus à jour que celle du téléphone
  const before = JSON.stringify(state);
  load();
  if (JSON.stringify(state) !== before) { page = null; sel = null; undo = null; choisis = pour = null; document.querySelectorAll('.confirme, .fait').forEach(n => n.remove()); reset(); draw(); }
}
window.addEventListener('storage', e => { if (e.key === KEY) sync(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
draw(true);
requestAnimationFrame(frame);

/* ---------- Nouvelle version ---------- */
// sw.js télécharge en entier la dernière version en ligne, puis prend la main : il suffit alors de recharger la page.
// Rien à changer ici d'une version à l'autre.
function watchVersion() {
  const sw = navigator.serviceWorker;
  let looked = Date.now();
  Releve.dire = () => { neuve = true; vue = false; tick(); };
  if (Releve.prete) Releve.dire();
  sw.register('sw.js').catch(() => {});
  // Une appli laissée ouverte ne regarde jamais d'elle-même : au retour à l'écran (une fois par minute au plus), et toutes les demi-heures.
  const look = vient => {
    if (document.hidden || !navigator.onLine || Date.now() - looked < (vient ? 60000 : 1800000)) return;
    looked = Date.now();
    sw.getRegistration().then(r => r && r.update()).catch(() => { looked = 0; }); // réseau pas encore revenu : on réessaie dans une minute
  };
  document.addEventListener('visibilitychange', () => look(true));
  setInterval(() => look(), 60000);
  addEventListener('online', () => { looked = 0; look(); tick(); });
  addEventListener('offline', () => tick());
}
// Un toucher : on vérifie qu'une version encore plus récente n'est pas sortie entre-temps, puis on recharge.
async function renew() {
  if (renews) return;
  renews = true;
  tick();
  const atMost = (ms, wait) => Promise.race([wait, new Promise(ok => setTimeout(ok, ms))]);
  try {
    const r = await navigator.serviceWorker.getRegistration();
    await atMost(8000, r.update());
    const w = r.installing || r.waiting;
    if (w) await atMost(60000, new Promise(ok => w.addEventListener('statechange', () => { if (w.state === 'activated' || w.state === 'redundant') ok(); })));
  } catch { /* site injoignable : la version déjà téléchargée suffit */ }
  // Une quête ou un essai lancé pendant l'attente passe d'abord : la bande reviendra après.
  if (wantTest || state.test || (running && state.current)) { renews = false; return tick(); }
  location.reload();
}
$('note').addEventListener('click', () => { if ($('note').classList.contains('maj')) renew(); });
// La croix : plus tard. La nouvelle version sera là à la prochaine ouverture de toute façon.
$('later').addEventListener('click', () => { neuve = false; tick(); });
if ('serviceWorker' in navigator) watchVersion();
