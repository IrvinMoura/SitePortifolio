// Pinta as figuras do ateliê e grava os PNG originais numa pasta. Uso: node arte/assar.mjs <pasta> [peça …]
// Depois: python arte/exportar.py <pasta> (gera os WebP em img/).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const dir = path.dirname(fileURLToPath(import.meta.url)), [out, ...only] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const names = ['longe', 'meio', 'perto', 'margem', 'galho', 'coqueiros', 'saveiro', 'tracos', 'faixa', 'borda', 'enso', 'pintura'].filter((n) => !only.length || only.includes(n));
await Promise.all(names.map(async (n) => {
  const t = Date.now(), p = await b.newPage();
  p.on('pageerror', (e) => console.log(n, e.message));
  await p.addScriptTag({ path: path.join(dir, 'atelie.js') });
  if (fs.existsSync(path.join(dir, 'pintura.js'))) await p.addScriptTag({ path: path.join(dir, 'pintura.js') });
  const r = await p.evaluate((n) => { const f = window.pieces[n] ?? window.mask[n]; if (!f) return null; const c = f(); return { url: c.toDataURL('image/png'), extra: c.extra ?? null, w: c.width, h: c.height }; }, n);
  if (!r) return;
  fs.writeFileSync(path.join(out, n + '.png'), Buffer.from(r.url.split(',')[1], 'base64'));
  if (r.extra) fs.writeFileSync(path.join(out, n + '.json'), JSON.stringify(r.extra));
  console.log(n, `${r.w}×${r.h}`, Date.now() - t, 'ms');
}));
await b.close();
