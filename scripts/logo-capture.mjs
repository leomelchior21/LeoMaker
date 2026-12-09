// Captures the logos that the apps draw themselves (CSS text marks) as transparent PNGs in .logos-raw/<slug>.png.
// Needs `npm run dev` (local demos). Then run scripts/logos.py.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('../../COLDCASE/node_modules/playwright');
const demos = await (await fetch('http://localhost:5173/__demos')).json();
const TARGETS = {
  pixpy: { sel: '.brand', css: '[data-logo-capture], [data-logo-capture] .brand__word { color: #fff !important; }' }, // the light-on-dark version used in its header
  sharpie: { sel: '.brand', css: '[data-logo-capture] * { text-shadow: none !important; filter: none !important; background: transparent !important; }' },
  coldcase: { sel: '.brand' },
};
fs.mkdirSync('.logos-raw', { recursive: true });
const browser = await chromium.launch();
for (const [slug, tg] of Object.entries(TARGETS)) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  try {
    await page.goto(demos[slug], { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3500);
    const el = page.locator(tg.sel).filter({ visible: true }).first();
    await el.waitFor({ timeout: 5000 });
    // paint only the logo: everything else invisible, no page background
    await el.evaluate((node, extra) => {
      node.setAttribute('data-logo-capture', '');
      const st = document.createElement('style');
      st.textContent = `html, body { background: transparent !important; } * { visibility: hidden !important; animation-play-state: paused !important; }
        [data-logo-capture], [data-logo-capture] * { visibility: visible !important; }
        [data-logo-capture] { background: transparent !important; box-shadow: none !important; border-color: transparent !important; }` + (extra || '');
      document.head.appendChild(st);
    }, tg.css);
    await page.waitForTimeout(300);
    await el.screenshot({ path: `.logos-raw/${slug}.png`, omitBackground: true });
    console.log('ok', slug);
  } catch (e) { console.log('fail', slug, e.message.split('\n')[0]); }
  await page.close();
}
await browser.close();
