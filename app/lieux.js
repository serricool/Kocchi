/* © 2026 Léo Fournier. All rights reserved. */
// Recherche de lieux (OpenStreetMap, serveur Photon), liens collés, emoji selon le type.
'use strict';
const Lieux = (() => {
  const TYPES = [ // même ordre que `kinds` dans les langues
    [/cafe/, '☕'], [/bakery|pastry|confectionery/, '🥐'], [/ice_cream/, '🍦'], [/fast_food/, '🍔'], [/restaurant|food_court/, '🍽️'],
    [/\b(bar|pub|biergarten)\b/, '🍸'], [/nightclub/, '🪩'], [/shrine|place_of_worship|temple|church|cathedral/, '⛪'],
    [/museum/, '🏛️'], [/gallery|artwork/, '🖼️'], [/tower/, '🗼'], [/castle/, '🏰'], [/viewpoint/, '🌅'], [/^(station|halt|stop|stop_position|platform|bus_stop|bus_station|tram_stop|subway_entrance|railway|public_transport)$/, '🚉'],
    [/^(park|garden)$/, '🌳'], [/beach/, '🏖️'], [/peak|volcano/, '⛰️'], [/books/, '📚'], [/music/, '🎵'], [/clothes|shoes|fashion/, '👕'],
    [/marketplace|supermarket|convenience/, '🧺'], [/hotel|hostel|guest_house/, '🛏️'], [/cinema|theatre/, '🎭'], [/zoo|aquarium/, '🐠'], [/stadium|sports/, '🏟️'],
    [/monument|memorial|archaeological|ruins|amphitheatre|historic/, '🏛️'], [/attraction|theme_park/, '✨'], [/shop/, '🛍️']];
  const type = p => TYPES.find(t => t[0].test(p.osm_value)) || TYPES.find(t => t[0].test(p.osm_key)) || [0, '📍'];
  // Un lieu de culte n'est pas toujours une église.
  const culte = (nom, lat, lng) => /mosqu|mosch|camii|masjid|moskee|mezquita/i.test(nom) ? '🕌' : lat > 24 && lat < 46 && lng > 123 && lng < 146 && !/教会|church|église|cathedral/i.test(nom) ? '⛩️' : '⛪';
  function lire(json) {
    return json.features.filter(f => f.properties.name).map(f => {
      const p = f.properties, [lng, lat] = f.geometry.coordinates, t = type(p);
      return { name: p.name, lat, lng, emoji: t[1] === '⛪' ? culte(p.name, lat, lng) : t[1], desc: T('kinds')[TYPES.indexOf(t)] || '', ville: p.city || p.county || p.country || '' };
    }).sort((a, b) => (a.emoji === '🚉') - (b.emoji === '🚉')); // les arrêts du même nom passent après le lieu
  }
  // D'abord le nom exact, puis ce qui est à moins de 30 km, du plus près au plus loin, puis le reste. Un arrêt du même nom reste après le lieu.
  const plat = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  function ranger(liste, q, me) {
    if (!me || !liste.length) return liste;
    const pres = p => Geo.distance(me, p) < 30000, ici = pres(liste[0]);
    const rang = p => plat(p.name) === plat(q) && p.emoji !== '🚉' ? 0 : pres(p) ? 1 : 2, proche = (a, b) => (pres(b) - pres(a)) || (pres(a) ? Geo.distance(me, a) - Geo.distance(me, b) : 0);
    return liste.map((p, i) => [rang(p), i, p]).sort(([r, i, a], [s, j, b]) => r - s || (r === 1 ? (a.emoji === '🚉') - (b.emoji === '🚉') : 0) || (r === 1 || (r === 0 && ici) ? proche(a, b) : 0) || i - j).map(x => x[2]);
  }
  async function chercher(q, me) {
    // La position envoyée est arrondie à environ 10 km : juste de quoi trouver la bonne ville.
    const u = 'https://photon.komoot.io/api/?limit=6&layer=house&layer=other&' + (['fr', 'en', 'de'].includes(Langues.code) ? 'lang=' + Langues.code : 'lang=default') + (me ? `&lat=${me.lat.toFixed(1)}&lon=${me.lng.toFixed(1)}` : '') + '&q=' + encodeURIComponent(q);
    // Le serveur est public et gratuit : il lui arrive de rater une demande, on réessaie une fois, sauf s'il a déjà fait attendre.
    const debut = Date.now();
    for (let i = 0; ; i++) {
      try {
        const r = await fetch(u, { signal: AbortSignal.timeout(6000) });
        if (!r.ok) throw new Error(r.status);
        return ranger(lire(await r.json()), q, me);
      } catch (e) { if (i || Date.now() - debut > 2500) throw e; await new Promise(f => setTimeout(f, 500)); }
    }
  }
  // Secours, seulement quand on touche « Réessayer » : le service officiel d'OpenStreetMap, qui refuse la recherche pendant la frappe.
  // Ses règles : une demande par seconde au plus, et un site qui se présente (referrerPolicy).
  let dernier = 0;
  async function secours(q, me) {
    const attente = dernier + 1100 - Date.now();
    dernier = Date.now() + Math.max(0, attente);
    if (attente > 0) await new Promise(f => setTimeout(f, attente));
    const a = me && +me.lat.toFixed(1), b = me && +me.lng.toFixed(1), zone = me ? `&viewbox=${[b - .5, a + .5, b + .5, a - .5].map(n => n.toFixed(1))}` : '';
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&accept-language=${Langues.code}${zone}&q=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(8000), referrerPolicy: 'origin' });
    if (!r.ok) throw new Error(r.status);
    const l = await r.json();
    return ranger(lire({ features: l.map(p => ({ properties: { name: p.name, osm_key: p.category, osm_value: p.type, city: p.address.city || p.address.town || p.address.village, county: p.address.county, country: p.address.country }, geometry: { coordinates: [+p.lon, +p.lat] } })) }), q, me);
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
  return { chercher, secours, lire, lien, type };
})();
