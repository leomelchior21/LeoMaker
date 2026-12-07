// Captures a gallery of screenshots for each project (needs `npm run dev` running).
// For every target it opens the app, takes the landing view, scrolls, clicks through
// the main buttons/links (reloading between clicks) and takes a phone view.
// Raw shots go to .shots-raw/<slug>/; scripts/shots_pick.py removes
// near-duplicates and writes the final gallery + src/content/shots.json.
// Usage: node scripts/shots.mjs [slug ...]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('../../COLDCASE/node_modules/playwright');

const CODE = path.resolve(import.meta.dirname, '../..');
const demos = await (await fetch('http://localhost:5173/__demos')).json();

/** Extra targets that the dev plugin doesn't serve: static builds, live sites and Next apps. */
const EXTRA = {
  'sus-urb': { url: 'https://sus-urb.vercel.app' },
  ardudeck: { url: 'https://ardudeck.vercel.app' },
  aurora: { dir: 'OLD/AURORA/dist' },
  aurafarmerz: { dir: 'OLD/AuraFarmerz/dist' },
  fraktals: { dir: 'OLD/FRAKTALS/dist' },
  ybira: { dir: 'OLD/Project-Ybira/dist' },
  atlas: { next: 'ATLAS', port: 5401 },
  citylab: { next: 'CityLab', port: 5402 },
  plano: { next: 'PLANO-DE-ESTUDO-LC', port: 5403 },
};
/** Apps behind a login: a fictional visitor session (no real student data; cloud writes are blocked) and the screens to visit. */
const RECIPES = {
  pixpy: {
    init: `sessionStorage.setItem('pixpy.session.v3', JSON.stringify({ name: 'Visitante', username: 'visitante', isTeacher: false }))`,
    paths: ['#/home', '#/variables', '#/dino-variables', '#/print-playground', '#/black-box', '#/conditionals', '#/backroom-run'],
  },
};
// games: a short sequence played from the title screen, one shot after each step
const STEPS = {
  pyxies: [['click', 'PRESS START'], ['key', 'Enter'], ['key', 'Enter'], ['key', 'Enter'], ['key', 'ArrowRight'], ['key', 'Enter']],
  fishuino: [['click', 'SOLO'], ['key', 'Space'], ['key', 'ArrowRight']],
  hexcity: [['click', 'GENERATE ALL']],
  coldcase: [['click', 'OPEN FILE'], ['clickFirst', 'button'], ['clickFirst', 'button']],
  modbox: [['clickXY', [720, 470]], ['key', 'Space']],
  'output-league': [['clickFirst', 'button']],
  kairos: [['type', 'Visitante'], ['key', 'Enter']],
  sharpie: [['type', 'Visitante'], ['key', 'Enter']],
};
const SKIP = new Set(['makerpress']); // an Android app: its paper previews are used instead

const only = process.argv.slice(2);
const targets = { ...Object.fromEntries(Object.entries(demos).map(([k, u]) => [k, { url: u }])), ...EXTRA };

function serveDir(dir, port) {
  const http = require('node:http');
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg' };
  const root = path.join(CODE, dir);
  const srv = http.createServer((req, res) => {
    let f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) f = path.join(root, 'index.html');
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((r) => srv.listen(port, '127.0.0.1', () => r(srv)));
}
async function startNext(dir, port) {
  const child = spawn('npx', ['next', 'dev', '-p', String(port), '--hostname', '127.0.0.1'], { cwd: path.join(CODE, dir), shell: true, stdio: 'ignore' });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 90; i++) {
    try { const r = await fetch(url); if (r.status < 500) return { child, url }; } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  return { child, url: null };
}

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
let port = 5450;
for (const [slug, tg] of Object.entries(targets)) {
  if (SKIP.has(slug) || (only.length && !only.includes(slug))) continue;
  let url = tg.url, cleanup = () => {};
  if (tg.dir) { const srv = await serveDir(tg.dir, port); url = `http://127.0.0.1:${port++}/`; cleanup = () => srv.close(); }
  if (tg.next) {
    const n = await startNext(tg.next, tg.port);
    url = n.url; cleanup = () => { try { spawn('taskkill', ['/pid', String(n.child.pid), '/T', '/F'], { shell: true }); } catch {} };
    if (!url) { console.log('fail', slug, 'next did not start'); cleanup(); continue; }
  }
  const out = path.join('.shots-raw', slug); // outside public/: only the picked shots ship
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  // read-only: never write to a real backend while clicking around
  const guard = (route) => { const r = route.request(); const u = new URL(r.url()); if (/supabase|firebase|googleapis\.com\/identity/.test(u.host) || (r.method() !== 'GET' && !/^(127\.0\.0\.1|localhost)$/.test(u.hostname))) return route.abort(); if (r.method() !== 'GET' && r.method() !== 'HEAD') return route.abort(); return route.continue(); };
  await ctx.route('**/*', guard);
  const recipe = RECIPES[slug];
  if (recipe?.init) await ctx.addInitScript(recipe.init);
  const page = await ctx.newPage();
  let n = 0;
  const shot = async (p, name) => { await p.screenshot({ path: path.join(out, `${String(n++).padStart(2, '0')}-${name}.jpg`), type: 'jpeg', quality: 80 }); };
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    await page.waitForTimeout(4000);
    await shot(page, 'home');
    // scroll down a long page
    const h = await page.evaluate(() => document.scrollingElement.scrollHeight / innerHeight);
    for (const f of h > 1.6 ? [0.35, 0.7] : []) {
      await page.evaluate((f) => scrollTo(0, (document.scrollingElement.scrollHeight - innerHeight) * f), f);
      await page.waitForTimeout(1500);
      await shot(page, 'scroll');
    }
    if (STEPS[slug]) {
      await page.goto(url, { waitUntil: 'load', timeout: 30000 }); await page.waitForTimeout(3000);
      for (const [a, v] of STEPS[slug]) {
        try {
          if (a === 'click') await page.getByText(v, { exact: false }).first().click({ timeout: 3000 });
          else if (a === 'clickFirst') await page.locator(v).filter({ visible: true }).first().click({ timeout: 3000 });
          else if (a === 'clickXY') await page.mouse.click(v[0], v[1]);
          else if (a === 'key') await page.keyboard.press(v);
          else if (a === 'type') { await page.locator('input').filter({ visible: true }).first().fill(v, { timeout: 3000 }); }
          await page.waitForTimeout(2600);
          await shot(page, 'step');
        } catch {}
      }
    }
    if (recipe?.paths) {
      for (const p of recipe.paths) {
        try { await page.goto(new URL(p, url).href, { waitUntil: 'load', timeout: 30000 }); await page.waitForTimeout(3500); await shot(page, 'path'); } catch {}
      }
    }
    // the main buttons and links (same origin), one at a time from a fresh load
    const cands0 = await page.evaluate(() => {
      const seen = new Set();
      return [...document.querySelectorAll('button, a[href], [role="button"], [role="tab"]')]
        .filter((e) => { const r = e.getBoundingClientRect(); const t = (e.textContent || e.getAttribute('aria-label') || '').trim(); return r.width > 30 && r.height > 18 && r.top < innerHeight && r.bottom > 0 && t && t.length < 40 && !(e.href && new URL(e.href).origin !== location.origin); })
        .map((e) => (e.textContent || e.getAttribute('aria-label')).trim().slice(0, 30))
        .filter((t) => !/sair|logout|delete|apagar|excluir|reset|download|baixar/i.test(t) && !seen.has(t) && seen.add(t))
        .slice(0, 7);
    });
    for (const label of (recipe?.paths ? [] : cands0)) {
      try {
        await page.goto(url, { waitUntil: 'load', timeout: 30000 });
        await page.waitForTimeout(2500);
        await page.getByText(label, { exact: true }).first().click({ timeout: 3000 });
        await page.waitForTimeout(3000);
        await shot(page, 'click');
      } catch {}
    }
    // a phone view of the landing page
    const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await m.route('**/*', guard);
    if (recipe?.init) await m.addInitScript(recipe.init);
    const mp = await m.newPage();
    await mp.goto(url, { waitUntil: 'load', timeout: 30000 });
    await mp.waitForTimeout(3500);
    await shot(mp, 'phone');
    await m.close();
    console.log('ok', slug, n);
  } catch (e) { console.log('fail', slug, e.message.split('\n')[0]); }
  await ctx.close();
  cleanup();
}
await browser.close();
process.exit(0);
