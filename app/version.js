/* © 2026 Léo Fournier - serricool. All rights reserved. */
// Chargé en premier : une nouvelle version peut prendre la main avant même que app.js soit lu.
'use strict';
const Releve = { prete: false, dire: null }; // `dire` : appelé quand une nouvelle version est prête (voir app.js)
if ('serviceWorker' in navigator) {
  let known = !!navigator.serviceWorker.controller; // sans copie au départ, la première prise en main est l'installation
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (known) { Releve.prete = true; if (Releve.dire) Releve.dire(); }
    known = true;
  });
}
