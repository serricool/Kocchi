/* © 2026 Léo Fournier - serricool. All rights reserved. */
// Languages: one file each (langue-xx.js), all loaded, one chosen at start-up. A change of language reloads the page.
'use strict';
const Langues = (() => {
  const all = {}, KEY = 'kocchi-lang';
  let code = 'fr';
  const known = c => all[c] ? c : null;
  const saved = () => { try { return known(localStorage.getItem(KEY)); } catch { return null; } };
  // iOS copies cookies, not localStorage, when the page is added to the Home Screen: the choice made in Safari follows.
  const cookie = () => known((document.cookie.match(/(?:^|; )kocchi-lang=(\w+)/) || [])[1]);
  // Someone who used the app before it spoke other languages keeps French.
  const before = () => { try { return localStorage.getItem('kocchi') || localStorage.getItem('kocchi-look') ? 'fr' : null; } catch { return null; } };
  const phone = () => (navigator.languages || [navigator.language || '']).map(l => known(l.slice(0, 2).toLowerCase())).find(Boolean);

  function keep(c) {
    code = c;
    try { localStorage.setItem(KEY, c); } catch { /* the cookie remains */ }
    document.cookie = `${KEY}=${c}; path=${location.pathname.replace(/[^/]*$/, '')}; max-age=31536000; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`;
  }
  function start() {
    keep(cookie() || saved() || before() || phone() || 'en');
    document.documentElement.lang = all[code].locale;
    document.body.dataset.upright = t('upright');
    document.querySelectorAll('[data-t]').forEach(n => { n.textContent = t(n.dataset.t); });
    document.querySelectorAll('[data-aria]').forEach(n => { n.setAttribute('aria-label', t(n.dataset.aria)); });
  }
  // t('found', { n: 2 }): a pair is [one, many]; {n} and the like are replaced.
  function t(key, v) {
    let s = all[code][key] === undefined ? all.fr[key] : all[code][key];
    if (v && Array.isArray(s)) s = s[(code === 'fr' ? v.n < 2 : v.n === 1) ? 0 : 1];
    return v ? s.replace(/\{(\w+)\}/g, (m, k) => v[k]) : s;
  }
  // Text drawn on a canvas: the font shrinks until the text fits.
  function fit(g, text, max) {
    const w = g.measureText(text).width;
    if (w > max) g.font = g.font.replace(/([\d.]+)px/, (m, size) => (size * max / w).toFixed(2) + 'px');
  }
  // `signs`: the letters this language needs, so that a style can load its fonts before drawing.
  return { all, add(c, table) { all[c] = table; }, start, keep, t, fit, get code() { return code; }, signs: () => '0123.,' + [...new Set(JSON.stringify(all[code]) + JSON.stringify(all[code]).toUpperCase())].filter(c => c > '~').join(''), decimal: x => x.toFixed(1).replace('.', all[code].comma) };
})();
const T = Langues.t;
