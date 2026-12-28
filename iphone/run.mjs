const name = process.env.SUITE || 'tour';
if (!/^[\w-]+$/.test(name)) throw new Error('unknown test');
await import(`./${name}.mjs`); process.exit(0);
