import { setup } from './setup.mjs'; import { style } from './style.mjs'; import { STYLES, LANGS } from './kocchi.mjs';
await setup();
for (const s of STYLES) await style(s);
