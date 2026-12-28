import { langs } from '../langs.mjs'; import * as z from '../kocchi.mjs'; await z.fresh(); await langs(['chiffre','sud','maillot','manga']); process.exit(0);
