/* © 2026 Léo Fournier. All rights reserved. */
// Recherche de lieux (OpenStreetMap, serveur Photon), liens collés, emoji selon le type.
'use strict';
const Lieux = (() => {
  const TYPES = [ // même ordre que `kinds` dans les langues
    [/cafe/, '☕'], [/bakery|pastry|confectionery/, '🥐'], [/ice_cream/, '🍦'], [/fast_food/, '🍔'], [/restaurant|food_court/, '🍽️'],
    [/\b(bar|pub|biergarten)\b/, '🍸'], [/nightclub/, '🪩'], [/shrine|place_of_worship|temple|church|cathedral/, '⛪'],
    [/museum/, '🏛️'], [/gallery|artwork/, '🖼️'], [/tower/, '🗼'], [/castle/, '🏰'], [/viewpoint/, '🌅'], [/^(station|train_station|halt|stop|stop_position|platform|bus_stop|bus_station|tram_stop|subway_entrance|railway|public_transport)$/, '🚉'],
    [/^(park|garden)$/, '🌳'], [/beach/, '🏖️'], [/peak|volcano/, '⛰️'], [/books/, '📚'], [/music/, '🎵'], [/clothes|shoes|fashion/, '👕'],
    [/marketplace|supermarket|convenience/, '🧺'], [/hotel|hostel|guest_house/, '🛏️'], [/cinema|theatre/, '🎭'], [/zoo|aquarium/, '🐠'], [/stadium|sports/, '🏟️'],
    [/monument|memorial|archaeological|ruins|amphitheatre|historic/, '🏛️'], [/attraction|theme_park/, '✨'], [/shop/, '🛍️']];
  const type = p => TYPES.find(t => t[0].test(p.osm_value)) || TYPES.find(t => t[0].test(p.osm_key)) || [0, '📍'];
  // Un lieu de culte n'est pas toujours une église.
  const culte = (nom, lat, lng) => /mosqu|mosch|camii|masjid|moskee|mezquita/i.test(nom) ? '🕌' : lat > 24 && lat < 46 && lng > 123 && lng < 146 && !/教会|church|église|cathedral/i.test(nom) ? '⛩️' : '⛪';
  // Les sept langues s'écrivent en lettres latines : un nom japonais, grec ou arabe ne se lit pas.
  const etranger = t => /[^\P{L}\p{Script=Latin}]/u.test(t || ''), lisible = t => !etranger(t) || /\p{Script=Latin}/u.test(t);
  // Le pays, toujours affiché, dans la langue de l'appli : le téléphone sait les traduire tous.
  const CHINE = { fr: 'Chine', it: 'Cina' }; // l'iPhone écrit « Chine continentale », faux pour Hong Kong
  const paysDe = p => {
    try { const c = p.countrycode.toUpperCase(); if (c === 'CN') return CHINE[Langues.code] || 'China'; return new Intl.DisplayNames([Langues.code === 'pt' ? 'pt-PT' : Langues.code], { type: 'region', style: /^(HK|MO)$/.test(c) ? 'short' : 'long' }).of(c); } catch { return lisible(p.country) ? p.country || '' : ''; }
  };
  function lire(json) {
    return json.features.filter(f => f.properties.name).map(f => {
      const p = f.properties, [lng, lat] = f.geometry.coordinates, t = type(p), genre = T('kinds')[TYPES.indexOf(t)] || '', vo = p.vo || p.name, pays = paysDe(p), ville = ([p.city, p.county].find(v => v && lisible(v)) || '').replace(/^Arrondissement (de |d['’])/, '');
      // Aucun nom lisible connu : le genre dans la langue choisie, puis le nom écrit sur la devanture.
      const seul = !lisible(p.name) && genre;
      return { name: seul ? `${genre} ${p.name}` : p.name, vo, lat, lng, emoji: t[1] === '⛪' ? culte(vo, lat, lng) : t[1], desc: seul ? '' : genre, cle: p.osm_key, sorte: p.osm_value, coin: [p.district, p.locality, p.street].find(v => v && lisible(v) && ![p.name, ville].some(n => plat(n) === plat(v))) || '',
        ville: [ville, pays].filter((v, i, l) => v && plat(v) !== plat(p.name) && l.indexOf(v) === i).join(', ') }; // « Tokyo, Japon » ; pour Paris même, « France » seul
    }).sort((a, b) => (a.emoji === '🚉') - (b.emoji === '🚉')); // les arrêts du même nom passent après le lieu
  }
  // OpenStreetMap dessine souvent un même lieu plusieurs fois (la gare, ses quais, son arrêt de bus ; la ville et son contour) : un seul reste.
  // Deux boutiques d'une même chaîne, un peu plus loin, restent deux lieux.
  const nu = t => plat(t).replace(/[^\p{L}\p{N}]/gu, '');
  const rayon = p => /^(place|boundary)$/.test(p.cle) ? 30000 : p.emoji === '🚉' ? 800 : /^(shop|amenity|office|craft)$/.test(p.cle) ? 150 : 500;
  function unique(liste) {
    const vague = p => p.emoji === '📍' && (!/^(place|boundary)$/.test(p.cle) || /^(quarter|neighbourhood|locality)$/.test(p.sorte));
    const gares = p => (p.emoji === '🚉' && p.sorte !== 'station') || vague(p), garde = [];
    // Un objet sans genre (un quartier, un plan d'eau) du même nom qu'un vrai lieu tout proche n'apprend rien de plus.
    const pareils = (g, p) => g.emoji === p.emoji ? Geo.distance(g, p) < Math.min(rayon(g), rayon(p)) : vague(p) && g.emoji !== '🚉' && Geo.distance(g, p) < 500;
    for (const p of [...liste].sort((a, b) => gares(a) - gares(b)))
      if (!garde.some(g => [[g.name, p.name], [g.vo, p.vo]].some(([a, b]) => nu(a) === nu(b)) && pareils(g, p))) garde.push(p);
    return liste.filter(p => garde.includes(p));
  }
  // Deux lieux différents du même nom dans la même ville : le quartier ou la rue les départage.
  const departage = l => l.map(p => p.coin && l.some(o => o !== p && nu(o.name) === nu(p.name) && o.ville === p.ville) ? { ...p, ville: p.coin + ', ' + p.ville } : p);
  const rendre = (json, q, me) => departage(ranger(unique(lire(json)), q, me).slice(0, 6));
  // D'abord le nom exact, puis ce qui est à moins de 30 km, du plus près au plus loin, puis le reste. Un arrêt du même nom reste après le lieu.
  const plat = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  function ranger(liste, q, me) {
    if (!me || !liste.length) return liste;
    const pres = p => Geo.distance(me, p) < 30000, ici = pres(liste[0]);
    const rang = p => [p.name, p.vo].some(n => plat(n) === plat(q)) && p.emoji !== '🚉' ? 0 : pres(p) ? 1 : 2, proche = (a, b) => (pres(b) - pres(a)) || (pres(a) ? Geo.distance(me, a) - Geo.distance(me, b) : 0);
    return liste.map((p, i) => [rang(p), i, p]).sort(([r, i, a], [s, j, b]) => r - s || (r === 1 ? (a.emoji === '🚉') - (b.emoji === '🚉') : 0) || (r === 1 || (r === 0 && ici) ? proche(a, b) : 0) || i - j).map(x => x[2]);
  }
  // Photon ne répond pas partout : après un échec, on s'en passe dix minutes.
  let panneA = 0;
  const enPanne = () => Date.now() - panneA < 600000;
  async function chercher(q, me) {
    // La position envoyée est arrondie à environ 10 km : juste de quoi trouver la bonne ville.
    const code = ['fr', 'en', 'de'].includes(Langues.code) ? Langues.code : 'default';
    const demande = (lang, limit, delai) => fetch(`https://photon.komoot.io/api/?limit=${limit}&layer=house&layer=other&lang=${lang}` + (me ? `&lat=${me.lat.toFixed(1)}&lon=${me.lng.toFixed(1)}` : '') + '&q=' + encodeURIComponent(q), { signal: AbortSignal.timeout(delai) }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
    // Le serveur est public et gratuit : il lui arrive de rater une demande, on réessaie une fois, sauf s'il a déjà fait attendre.
    const debut = Date.now();
    for (let i = 0; ; i++) {
      try {
        const json = await demande(code, 15, 2500);
        if (code !== 'en') await traduire(json, () => demande('en', 20, 2500));
        panneA = 0;
        return rendre(json, q, me);
      } catch (e) { if (i || Date.now() - debut > 2000) { panneA = Date.now(); throw e; } await new Promise(f => setTimeout(f, 500)); }
    }
  }
  // Sans nom dans la langue choisie, le serveur rend celui du pays. S'il ne se lit pas, on redemande la même chose en anglais,
  // la langue la plus souvent remplie dans OpenStreetMap. Sans réponse, les résultats s'affichent quand même.
  async function traduire(json, enAnglais) {
    const p = json.features.map(f => f.properties), champs = ['name', 'city', 'county', 'country', 'district', 'locality', 'street'];
    if (!p.some(x => champs.slice(0, 4).some(c => etranger(x[c])))) return;
    const cle = x => x.osm_type + x.osm_id;
    try {
      const en = new Map((await enAnglais()).features.map(f => [cle(f.properties), f.properties])), connus = new Map();
      // Un lieu absent de la réponse anglaise reprend ce qu'on vient d'apprendre : même ville, ou même nom dans la même ville.
      const mot = (x, c) => c + '|' + x[c] + (c === 'name' ? '|' + x.city : '');
      for (const x of p) { const e = en.get(cle(x)); if (e) for (const c of champs) if (e[c] && !connus.has(mot(x, c))) connus.set(mot(x, c), e[c]); }
      for (const x of p) {
        const e = en.get(cle(x)) || {}, lu = champs.map(c => etranger(x[c]) && (e[c] || connus.get(mot(x, c))));
        x.vo = x.name;
        champs.forEach((c, i) => { if (lu[i]) x[c] = lu[i]; });
      }
    } catch { /* tant pis pour l'anglais */ }
  }
  // Secours, seulement une fois la recherche validée (clavier fermé ou bouton) : le service officiel d'OpenStreetMap, qui refuse la recherche pendant la frappe.
  // Ses règles : une demande par seconde au plus, et un site qui se présente (referrerPolicy).
  let dernier = 0;
  async function secours(q, me) {
    const attente = dernier + 1100 - Date.now();
    dernier = Date.now() + Math.max(0, attente);
    if (attente > 0) await new Promise(f => setTimeout(f, attente));
    const a = me && +me.lat.toFixed(1), b = me && +me.lng.toFixed(1), zone = me ? `&viewbox=${[b - .5, a + .5, b + .5, a - .5].map(n => n.toFixed(1))}` : '';
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=15&namedetails=1&accept-language=${Langues.code},en${zone}&q=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(8000), referrerPolicy: 'origin' });
    if (!r.ok) throw new Error(r.status);
    const l = await r.json();
    return rendre({ features: l.map(p => ({ properties: { name: p.name, vo: (p.namedetails || {}).name, osm_key: p.category, osm_value: p.type, city: p.address.city || p.address.town || p.address.village, county: p.address.county, district: p.address.neighbourhood || p.address.quarter || p.address.suburb, street: p.address.road, country: p.address.country, countrycode: p.address.country_code }, geometry: { coordinates: [+p.lon, +p.lat] } })) }, q, me);
  }
  // Rend { lat, lng, name }, { court, name } (lien sans position, avec parfois un nom) ou null (ni lien ni position).
  function lien(texte) {
    const t = texte.trim(), brut = t.match(/^\(?\s*(-?\d{1,2})[.,](\d{2,})°?\s*[,;\s]\s*(-?\d{1,3})[.,](\d{2,})°?\s*\)?$/);
    const dms = t.match(/^(\d{1,2})°\s*(\d{1,2})['’′]\s*([\d.,]+)["”″]?\s*([NS])[\s,]+(\d{1,3})°\s*(\d{1,2})['’′]\s*([\d.,]+)["”″]?\s*([EWO])$/i), deg = (a, b, c, d) => (+a + b / 60 + c.replace(',', '.') / 3600) * (/[SWO]/i.test(d) ? -1 : 1);
    const ok = (a, b, name = '') => Math.abs(a) <= 90 && Math.abs(b) <= 180 ? { lat: +a, lng: +b, name } : null;
    if (brut) return ok(brut[1] + '.' + brut[2], brut[3] + '.' + brut[4]);
    if (dms) return ok(deg(...dms.slice(1, 5)).toFixed(6), deg(...dms.slice(5, 9)).toFixed(6));
    const m0 = t.match(/https?:\/\/\S+/);
    if (!m0) return null;
    let u; try { u = new URL(m0[0]); } catch { return null; }
    if (/^(maps\.app\.goo\.gl|goo\.gl|maps\.apple)$/.test(u.hostname)) return { court: true, name: t.replace(m0[0], '').trim().split('\n')[0] };
    const google = /(^|\.)google\.[a-z.]+$/.test(u.hostname), apple = u.hostname === 'maps.apple.com';
    if (!google && !apple) return { court: true, name: '' }; // une adresse web n'est jamais un nom de lieu
    let nom = (u.pathname.match(/\/place\/([^/@]+)/) || [])[1] || '';
    try { nom = decodeURIComponent(nom.replace(/\+/g, ' ')); } catch { nom = ''; }
    if (/^[\d°'". NSEWO,+-]+$/.test(nom)) nom = '';
    nom = nom || (apple && (u.searchParams.get('name') || u.searchParams.get('q'))) || '';
    if (google && !/\/(place|search)\//.test(u.pathname) && !/[?&](q|query|ll|destination)=/.test(u.search)) return { court: true, name: '' }; // simple vue de carte ou itinéraire : pas un lieu
    let s = u.href; try { s = decodeURIComponent(s); } catch { /* ancien encodage : lu tel quel */ }
    const m = s.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/) || s.match(/\/search\/(-?\d+\.\d+),\s*\+?(-?\d+\.\d+)/) || s.match(/[?&](?:q|query|ll|coordinate|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/) || s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (m) return ok(m[1], m[2], nom);
    return { court: true, name: nom || u.searchParams.get('q') || u.searchParams.get('query') || '' };
  }
  return { chercher, secours, enPanne, lire, lien, type };
})();
