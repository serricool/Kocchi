/* © 2026 Léo Fournier - serricool. All rights reserved. */
/* Registre des styles rangés dans leur propre fichier (style-<nom>.js et style-<nom>.css). Chacun y dépose tout ce qui lui est propre. */
const Styles = (() => {
  const all = {};
  const each = key => Object.fromEntries(Object.entries(all).filter(([, s]) => s[key] !== undefined).map(([n, s]) => [n, s[key]]));
  return { all, each, add(name, style) { all[name] = style; } };
})();
