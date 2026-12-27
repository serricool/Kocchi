/* © 2026 Léo Fournier - serricool. All rights reserved. */
/* Outils communs aux décors dessinés (chaque style a le sien dans decor-<nom>.js) et bord de ses bandes. Tous les dessins sont originaux. */
const Decors = (() => {
  const parse = (attrs, inner) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); for (const k in attrs) s.setAttribute(k, attrs[k]); s.innerHTML = inner; return s; };

  const STAR = 'M0 -10L2.900 -3.600 9.500 -3.100 4.500 1.300 6 8.100 0 4.500 -6 8.100 -4.500 1.300 -9.500 -3.100 -2.900 -3.600Z';
  const CUTS = {
    pixel: () => { let d = ''; for (let x = 0; x < 98; x++) { if (x % 4 !== 2) d += `M${x} 0h1v1h-1z`; if (x % 2) d += `M${x} 1h1v1h-1z`; if (x % 4 === 0) d += `M${x} 2h1v1h-1z`; } return ['0 0 98 3', `<path class="p" d="${d}" shape-rendering="crispEdges"/>`]; },
    manga: Manga.cut,
    maillot: () => ['0 0 390 24', '<path class="p" d="M0 0H390V6H0Z"/><path d="M0 11H390V16H0Z" fill="#00101f" opacity=".22"/><path d="M0 5H390V10.500H0Z" fill="#a9b8c2"/><path d="M0 5H390V8.800H0Z" fill="#fff"/><path d="M0 10.500H390V13H0Z" fill="#07263f"/><g stroke-width="1.500" stroke-linecap="round" stroke-dasharray="3.400 2.400"><path d="M2 2H390M2 18.500H390" stroke="#00101f" opacity=".45"/><path d="M2 1.200H390M2 17.700H390" stroke="#fbfaf4"/></g>'],
    estampe: i => Estampe.bord(i),
  };
  // Le bord entre deux bandes : la couleur du dessus déborde sur celle du dessous.
  function cut(name, i) {
    if (name === 'lahaut') return Lahaut.cut(i);
    const own = Styles.all[name];
    const c = document.createElement('span'); c.className = 'cut'; c.dataset.for = name;
    if ((CUTS[name] || own && own.cut) && i) { const [v, inner] = (CUTS[name] || own.cut)(i); c.append(parse({ viewBox: v, preserveAspectRatio: 'none' }, inner)); }
    return c;
  }
  return { cut };
})();
