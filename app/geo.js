// Calculs purs : distances, directions, lecture du CSV. Aucun accès à l'écran.
'use strict';
const Geo = (() => {
  const R = Math.PI / 180;

  function distance(a, b) {
    const s = Math.sin((b.lat - a.lat) * R / 2) ** 2 +
      Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin((b.lng - a.lng) * R / 2) ** 2;
    return 12742000 * Math.asin(Math.min(1, Math.sqrt(s)));
  }
  // Cap de a vers b, en degrés depuis le nord vrai.
  function bearing(a, b) {
    const d = (b.lng - a.lng) * R;
    const y = Math.sin(d) * Math.cos(b.lat * R);
    const x = Math.cos(a.lat * R) * Math.sin(b.lat * R) - Math.sin(a.lat * R) * Math.cos(b.lat * R) * Math.cos(d);
    return (Math.atan2(y, x) / R + 360) % 360;
  }
  // Point situé à « dist » mètres dans la direction « brg ».
  function move(a, brg, dist) {
    return {
      lat: a.lat + dist * Math.cos(brg * R) / 111195,
      lng: a.lng + dist * Math.sin(brg * R) / (111195 * Math.cos(a.lat * R))
    };
  }
  // Ramène un angle entre -180 et 180.
  const turn = d => ((d % 360) + 540) % 360 - 180;

  // webkitCompassHeading donne le nord magnétique : au Japon il est environ 8° à l'ouest du nord vrai.
  const declination = p => p.lat > 30 && p.lat < 40 && p.lng > 129 && p.lng < 142 ? -8
    : p.lat > 41 && p.lat < 52 && p.lng > -5 && p.lng < 11 ? 2 : 0;

  // En mots, de -180 (gauche) à 180 (droite).
  function side(t) {
    const a = Math.abs(t), s = t < 0 ? 'gauche' : 'droite';
    if (a <= 20) return 'tout droit';
    if (a <= 60) return 'un peu à ' + s;
    if (a <= 130) return 'à ' + s;
    return 'derrière toi';
  }
  const cardinal = b => ['au nord', 'au nord-est', "à l'est", 'au sud-est', 'au sud', 'au sud-ouest', "à l'ouest", 'au nord-ouest'][Math.round(b / 45) % 8];

  function metres(d) {
    if (d < 100) return [String(Math.round(d)), 'm'];
    if (d < 995) return [String(Math.round(d / 10) * 10), 'm'];
    const km = d / 1000;
    return [km < 10 ? km.toFixed(1).replace('.', ',') : Math.round(km).toLocaleString('fr-FR'), 'km'];
  }

  function rows(text) {
    text = text.replace(/^\uFEFF/, '');
    const first = text.split(/\r?\n/, 1)[0];
    const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
    const out = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') quoted = false;
        else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); out.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell || row.length) { row.push(cell); out.push(row); }
    return out.filter(r => r.some(x => x.trim()));
  }

  // Accepte les deux fichiers : colonnes latitude/longitude, ou position dans le lien (format LFGO).
  function parsePlaces(text) {
    const all = rows(text);
    if (!all.length) return { places: [], ignored: 0 };
    const head = all[0].map(h => h.trim().toLowerCase());
    const col = (...names) => head.findIndex(h => names.includes(h));
    const ix = { name: col('name', 'title', 'nom'), lat: col('latitude', 'lat'), lng: col('longitude', 'lng', 'lon'), note: col('note'), url: col('url') };
    if (ix.name < 0 || (ix.url < 0 && (ix.lat < 0 || ix.lng < 0))) return { places: [], ignored: all.length - 1 };
    const places = new Map();
    let ignored = 0;
    for (const r of all.slice(1)) {
      const get = k => ix[k] < 0 ? '' : (r[ix[k]] || '').trim();
      const num = s => s === '' ? NaN : Number(s.replace(',', '.'));
      let lat = num(get('lat')), lng = num(get('lng'));
      const url = get('url');
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        const m = url.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/) || url.match(/@(-?[\d.]+),(-?[\d.]+)/);
        if (m) { lat = +m[1]; lng = +m[2]; }
      }
      const full = get('name');
      if (!full || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) { ignored++; continue; }
      const m = full.match(/^(\p{Extended_Pictographic}[\p{Extended_Pictographic}\u200D\uFE0F\p{Emoji_Modifier}]*)\s*(.*)$/u);
      const emoji = m ? m[1] : '📍', rest = m ? m[2] : full;
      const cut = rest.indexOf(' · ');
      const p = {
        // L'identifiant vient de la position : la progression survit à un nouvel import, quel que soit le format.
        id: lat.toFixed(5) + ',' + lng.toFixed(5), lat, lng, emoji,
        name: cut > 0 ? rest.slice(0, cut) : rest || full, desc: cut > 0 ? rest.slice(cut + 3) : '', note: get('note')
      };
      places.set(p.id, p);
    }
    return { places: [...places.values()], ignored };
  }

  return { distance, bearing, move, turn, declination, side, cardinal, metres, parsePlaces };
})();
if (typeof module !== 'undefined') module.exports = Geo;
