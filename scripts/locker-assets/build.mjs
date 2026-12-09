/**
 * Renders the locker art (scripts/locker-assets/render.html) in headless Chrome and writes:
 *   public/img/locker/<layer>.(jpg|png), public/img/stickers/<id>.png, src/locker/assets.json
 * Needs `npm run dev` running. Usage: node scripts/locker-assets/build.mjs [--no-stickers] [--preview dir]
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/Administrador/Documents/LEO/CODE/COLDCASE/node_modules/playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const preview = args.includes('--preview') ? args[args.indexOf('--preview') + 1] : null;

const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 900, height: 900 } });
p.on('console', (m) => m.type() === 'error' && console.log('page:', m.text()));
p.on('pageerror', (e) => console.log('pageerror:', e.message));
await p.goto('http://localhost:5173/scripts/locker-assets/render.html');
await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
const res = await p.evaluate((o) => window.buildAll(o), { stickers: !args.includes('--no-stickers') });
await b.close();

const save = (file, url) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); };
const outDir = preview ? path.resolve(preview) : path.join(root, 'public/img/locker');
const layout = {};
for (const [k, l] of Object.entries(res.layers)) {
  const ext = l.url.startsWith('data:image/jpeg') ? 'jpg' : 'png';
  save(path.join(outDir, `${k}.${ext}`), l.url);
  layout[k] = { src: `/img/locker/${k}.${ext}`, x: l.x, y: l.y, w: l.w, h: l.h };
  if (l.shadow) { save(path.join(outDir, `${k}-shadow.png`), l.shadow); layout[k].shadow = `/img/locker/${k}-shadow.png`; }
}
const stickers = {};
for (const [k, s] of Object.entries(res.stickers)) {
  save(path.join(preview ? outDir : path.join(root, 'public/img/stickers'), `${k}.png`), s.url);
  stickers[k] = { src: `/img/stickers/${k}.png`, ratio: +(s.h / s.w).toFixed(4) };
}
if (!preview) {
  const jf = path.join(root, 'src/locker/assets.json');
  const prev = fs.existsSync(jf) ? JSON.parse(fs.readFileSync(jf, 'utf8')) : {};
  fs.writeFileSync(jf, JSON.stringify({ layers: { ...prev.layers, ...layout }, stickers: Object.keys(stickers).length ? stickers : prev.stickers || {} }, null, 2));
}
console.log(JSON.stringify(layout), Object.keys(stickers).join(' '));
