import { setup } from './setup.mjs'; import { langs } from './langs.mjs'; import { LANGS } from './kocchi.mjs';
await setup(); await langs(['chiffre', 'manga', 'cassette', 'hi8'], LANGS, true); await langs(['pixel', 'lahaut', 'maillot', 'estampe', 'neon', 'sud', 'compteur', 'piscine']);
