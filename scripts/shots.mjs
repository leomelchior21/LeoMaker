// Captures a desktop-only gallery for each project (needs `npm run dev` running for the local demos).
// For every target it explores the app like a visitor: the landing view, a scroll, then every main
// button/link one at a time (from a fresh load), a later moment of each screen, and one level deeper.
// Games get a scripted play sequence with shots at different moments.
// Raw shots go to .shots-raw/<slug>/; scripts/shots_pick.py keeps the most varied ones.
// Usage: node scripts/shots.mjs [slug ...]   (CONC=3 to run three projects at once)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium, _electron } = require('../../COLDCASE/node_modules/playwright');

const CODE = path.resolve(import.meta.dirname, '../..');
const demos = await (await fetch('http://localhost:5173/__demos')).json();
const VIEW = { width: 1440, height: 900 };

/** Extra targets that the dev plugin doesn't serve: static builds, live sites, Next apps and the Electron app. */
const EXTRA = {
  'sus-urb': { url: 'https://sus-urb.vercel.app' },
  aurora: { dir: 'OLD/AURORA/dist' },
  aurafarmerz: { dir: 'OLD/AuraFarmerz/dist' },
  fraktals: { dir: 'OLD/FRAKTALS/dist' },
  ybira: { dir: 'OLD/Project-Ybira/dist' },
  atlas: { next: 'ATLAS', port: 5401 },
  plano: { next: 'PLANO-DE-ESTUDO-LC', port: 5403 },
  hexcity: { next: 'HexCity-Qwen', port: 5404, paths: ['/focus-points', '/ideation', '/lab', '/projects', '/simulation', '/swot'] },
  ardudeck: { electron: 'ARDUDECK-CONSOLE' },
};
/** Apps behind a login: a fictional visitor session (no real student data; cloud writes are blocked). */
const RECIPES = {
  pixpy: {
    init: `sessionStorage.setItem('pixpy.session.v3', JSON.stringify({ name: 'Visitante', username: 'visitante', isTeacher: false }))`,
    paths: ['#/home', '#/variables', '#/dino-variables', '#/print-playground', '#/black-box', '#/conditionals', '#/conditions-final-bosses', '#/backroom-run'],
  },
  sharpie: { prelude: [['click', 'CONTINUE WITHOUT SAVING']] },
  pyxies: { init: `localStorage.setItem('pyxies.session', JSON.stringify({ username: 'visitante', displayName: 'Visitante', isTeacher: false }))` },
};
/** Games: a short sequence played from the title screen, one shot after each step ('wait' = a later moment). */
const SEQ = {
  pyxies: [['key', 'Enter'], ['wait', 2500], ['key', 'Enter'], ['key', 'Enter'], ['key', 'Enter'], ['key', 'Enter'], ['key', 'Enter'], ['key', 'Enter'], ['key', 'Enter'], ['click', 'spiky'], ['clickFirst', "[aria-label='Outfit 5']"], ['click', "THAT'S ME"], ['key', 'Enter'], ['key', 'Enter'], ['key', 'Enter'], ['key', 'Enter'], ['key', 'Enter'], ['key', 'Enter'], ['click', 'MENU'], ['click', 'MAP'], ['click', 'CODEX'], ['click', 'TRAINER']],
  fishuino: [['click', 'SOLO'], ['click', 'STARTER'], ['type', 'Visitante'], ['click', 'CAST OFF'], ['click', 'START FISHING'], ['wait', 3000], ['key', 'Space'], ['wait', 3000], ['hold', 'ArrowRight', 1500], ['key', 'Space'], ['wait', 4000]],
  hexcity: [['click', 'GENERATE ALL'], ['wait', 2500]],
  coldcase: [['click', 'OPEN FILE'], ['click', 'Python'], ['click', 'Case brief'], ['key', 'Escape'], ['click', 'Suspect board'], ['key', 'Escape'], ['click', 'CLUE']],
  modbox: [['clickXY', [720, 470]], ['key', 'Space'], ['wait', 3000], ['hold', 'ArrowRight', 1200]],
  'output-league': [['click', 'SWIFT'], ['click', 'START MY JOURNEY'], ['clickFirst', '.level-node'], ['click', 'PLAY MATCH'], ['wait', 4000], ['clickFirst', 'button:has-text("RUN CODE")'], ['wait', 2000], ['clickFirst', 'button:has-text("DRIVE")'], ['wait', 2500], ['hold', 'KeyW', 1500], ['wait', 3000], ['hold', 'KeyD', 900], ['hold', 'KeyW', 1600], ['wait', 4000], ['hold', 'KeyA', 900], ['hold', 'KeyW', 1600], ['wait', 5000]],
};
const SKIP = new Set(['makerpress', 'orixas', 'profe']); // Android app / concept art / school login only: kept from before
const BAD = /sair|logout|log out|delete|apagar|excluir|remover|reset|download|baixar|imprimir|print\b|share|compartilhar|github|linkedin|instagram|whatsapp/i;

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
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(url); if (r.status < 500) return { child, url }; } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  return { child, url: null };
}
const kill = (pid) => { try { spawn('taskkill', ['/pid', String(pid), '/T', '/F'], { shell: true }); } catch {} };

// read-only: never write to a real backend while clicking around
const guard = (route) => {
  const r = route.request(); const u = new URL(r.url());
  if (/supabase|firebase|googleapis\.com\/identity/.test(u.host)) return route.abort();
  if (r.method() !== 'GET' && r.method() !== 'HEAD') return route.abort();
  return route.continue();
};

/** The visible, same-origin, harmless clickables on the current screen: { label, sel } with a unique CSS path. */
const candidates = (page, limit) => page.evaluate(([limit, bad]) => {
  const re = new RegExp(bad, 'i');
  const seen = new Set();
  const cssPath = (el) => {
    const parts = [];
    for (let e = el; e && e.nodeType === 1 && e !== document.documentElement; e = e.parentElement) {
      let k = 1; for (let s = e.previousElementSibling; s; s = s.previousElementSibling) if (s.tagName === e.tagName) k++;
      parts.unshift(`${e.tagName.toLowerCase()}:nth-of-type(${k})`);
    }
    return 'html > ' + parts.join(' > ');
  };
  const group = (e) => (e.matches('a[href], [role="tab"], [role="link"]') ? 0 : e.matches('button, [role="button"]') ? 1 : 2);
  return [...document.querySelectorAll('button, a[href], [role="button"], [role="tab"], [role="link"], [onclick]')]
    .filter((e) => {
      const r = e.getBoundingClientRect();
      if (r.width < 24 || r.height < 16 || r.top > innerHeight || r.bottom < 0 || e.disabled) return false;
      const st = getComputedStyle(e); if (st.visibility === 'hidden' || +st.opacity < 0.2) return false;
      if (e.href && (new URL(e.href).origin !== location.origin || /\.(pdf|zip|apk|csv)$/i.test(e.href))) return false;
      return true;
    })
    .map((e) => ({ e, label: (e.innerText || e.textContent || e.getAttribute('aria-label') || e.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 48) }))
    .filter(({ label }) => label && label.length > 1 && !re.test(label) && !seen.has(label) && seen.add(label))
    .sort((a, b) => group(a.e) - group(b.e))
    .slice(0, limit)
    .map(({ e, label }) => ({ label, sel: cssPath(e) }));
}, [limit, BAD.source]);

async function clickCand(page, c) {
  try { await page.locator(c.sel).first().click({ timeout: 1500 }); return true; } catch {}
  try { await page.getByText(c.label, { exact: true }).filter({ visible: true }).first().click({ timeout: 1000 }); return true; } catch {}
  return false;
}
async function step(page, [a, v, ms]) {
  if (a === 'click') await page.getByText(v, { exact: false }).filter({ visible: true }).first().click({ timeout: 4000 });
  else if (a === 'clickFirst') await page.locator(v).filter({ visible: true }).first().click({ timeout: 4000 });
  else if (a === 'clickXY') await page.mouse.click(v[0], v[1]);
  else if (a === 'key') await page.keyboard.press(v);
  else if (a === 'hold') { await page.keyboard.down(v); await page.waitForTimeout(ms || 1000); await page.keyboard.up(v); }
  else if (a === 'type') await page.locator('input').filter({ visible: true }).first().fill(v, { timeout: 4000 });
  else if (a === 'wait') await page.waitForTimeout(v);
}
/** Scrolls the page, or its biggest scrollable panel, to a fraction. Returns false if nothing scrolls. */
const scrollTo = (page, f) => page.evaluate((f) => {
  const els = [document.scrollingElement, ...document.querySelectorAll('main, section, div')].filter((e) => e && e.scrollHeight > e.clientHeight * 1.4 && /(auto|scroll)/.test(getComputedStyle(e).overflowY) || e === document.scrollingElement && e.scrollHeight > innerHeight * 1.4);
  const el = els.sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0];
  if (!el) return false;
  el.scrollTop = (el.scrollHeight - el.clientHeight) * f;
  return true;
}, f);

async function explore(slug, page, reset, out) {
  let n = 0;
  const shot = async (name) => { try { await page.screenshot({ path: path.join(out, `${String(n++).padStart(3, '0')}-${name}.jpg`), type: 'jpeg', quality: 82 }); } catch {} };
  const recipe = RECIPES[slug] || {};
  const prelude = async () => { for (const s of recipe.prelude || []) { try { await step(page, s); await page.waitForTimeout(1500); } catch {} } };
  await reset(); await page.waitForTimeout(3000);
  await shot('home');
  await page.waitForTimeout(3500); await shot('home-later');
  await prelude();
  if (recipe.prelude) await shot('entered');
  for (const f of [0.5, 1]) if (await scrollTo(page, f)) { await page.waitForTimeout(1400); await shot('scroll'); }
  // scripted play
  if (SEQ[slug]) {
    await reset(); await page.waitForTimeout(3000);
    for (const s of SEQ[slug]) { try { await step(page, s); await page.waitForTimeout(2200); await shot('play'); } catch {} }
  }
  // routes
  for (const p of recipe.paths || targets[slug].paths || []) {
    try { await page.goto(new URL(p, targets[slug].url || page.url()).href, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {}); await page.waitForTimeout(3500); await shot('path'); if (await scrollTo(page, 0.6)) { await page.waitForTimeout(1200); await shot('path-scroll'); } } catch {}
  }
  // the main buttons and links, one at a time from a fresh load, then one level deeper
  await reset(); await page.waitForTimeout(2500); await prelude();
  const top = await candidates(page, 12);
  const topSet = new Set(top.map((c) => c.label));
  console.log(slug, 'buttons:', top.map((c) => c.label).join(' | '));
  for (const label of top) {
    try {
      await reset(); await page.waitForTimeout(2200); await prelude();
      if (!(await clickCand(page, label))) continue;
      await page.waitForTimeout(2600); await shot('click');
      await page.waitForTimeout(3000); await shot('click-later');
      if (await scrollTo(page, 0.6)) { await page.waitForTimeout(1200); await shot('click-scroll'); }
      const deeper = (await candidates(page, 20)).filter((l) => !topSet.has(l.label)).slice(0, 3);
      for (const l2 of deeper) {
        try {
          await reset(); await page.waitForTimeout(2200); await prelude();
          if (!(await clickCand(page, label))) break;
          await page.waitForTimeout(1800);
          if (!(await clickCand(page, l2))) continue;
          await page.waitForTimeout(2800); await shot('deep');
        } catch {}
      }
    } catch {}
  }
  return n;
}

async function runWeb(browser, slug, tg, port) {
  let url = tg.url, cleanup = () => {};
  if (tg.dir) { const srv = await serveDir(tg.dir, port); url = `http://127.0.0.1:${port}/`; cleanup = () => srv.close(); }
  if (tg.next) {
    const nx = await startNext(tg.next, tg.port);
    url = nx.url; cleanup = () => kill(nx.child.pid);
    if (!url) { console.log('fail', slug, 'next did not start'); cleanup(); return; }
    tg.url = url;
  }
  const out = path.join('.shots-raw', slug); // outside public/: only the picked shots ship
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1 });
  await ctx.route('**/*', guard);
  if (RECIPES[slug]?.init) await ctx.addInitScript(RECIPES[slug].init);
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  page.on('popup', (p) => p.close().catch(() => {}));
  try {
    const n = await explore(slug, page, () => page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {}), out);
    console.log('ok', slug, n);
  } catch (e) { console.log('fail', slug, e.message.split('\n')[0]); }
  await ctx.close();
  cleanup();
}

async function runElectron(slug, tg) {
  const repo = path.join(CODE, tg.electron);
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'ardudeck-shots-'));
  const env = { ...process.env, ARDUDECK_DATA: data }; delete env.ELECTRON_RUN_AS_NODE;
  const app = await _electron.launch({ executablePath: require(path.join(repo, 'node_modules', 'electron')), args: [path.join(repo, 'desktop', 'build')], env });
  const out = path.join('.shots-raw', slug);
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  try {
    const page = await app.firstWindow();
    await app.evaluate(({ BrowserWindow }, v) => { const w = BrowserWindow.getAllWindows()[0]; w.show(); w.unmaximize(); w.setFullScreen(false); w.setMinimumSize(800, 600); w.setContentSize(Math.round(v.width * 0.8), Math.round(v.height * 0.8)); w.center(); w.webContents.setZoomFactor(0.8); w.webContents.on('did-finish-load', () => w.webContents.setZoomFactor(0.8)); /* the screen may be smaller than 1440x900: lay out at 1440x900, render at 80% */ }, VIEW);
    await page.waitForTimeout(2500);
    console.log(slug, 'window', await page.evaluate(() => `${innerWidth}x${innerHeight}`));
    const n = await explore(slug, page, () => page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {}), out);
    console.log('ok', slug, n);
  } catch (e) { console.log('fail', slug, e.message.split('\n')[0]); }
  await app.close().catch(() => {});
}

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const queue = Object.entries(targets).filter(([slug]) => !SKIP.has(slug) && (only.length ? only.includes(slug) : true));
let port = 5450;
const CONC = +(process.env.CONC || 1);
await Promise.all(Array.from({ length: CONC }, async () => {
  while (queue.length) {
    const [slug, tg] = queue.shift();
    if (tg.electron) await runElectron(slug, tg);
    else await runWeb(browser, slug, tg, port++);
  }
}));
await browser.close();
process.exit(0);
