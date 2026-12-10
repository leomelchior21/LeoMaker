// Captures the logos that the apps draw themselves (CSS text marks) as transparent PNGs in .logos-raw/<slug>.png.
// Needs `npm run dev` (local demos). Then run scripts/logos.py. Pass slugs to capture only those.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('../../COLDCASE/node_modules/playwright');
const demos = await (await fetch('http://localhost:5173/__demos')).json();
const TARGETS = {
  pixpy: { sel: '.brand', css: '[data-logo-capture], [data-logo-capture] .brand__word { color: #fff !important; }' }, // the light-on-dark version used in its header
  sharpie: { sel: '.brand', css: '[data-logo-capture] * { text-shadow: none !important; filter: none !important; background: transparent !important; }' },
  coldcase: { sel: '.brand' },
  pyxies: { sel: 'canvas.logo-art' },
  profe: { sel: 'span:text-is("Profe") >> xpath=..', css: '[data-logo-capture], [data-logo-capture] * { color: #fff !important; }' },
  'urban-lens': { sel: 'xpath=//div[starts-with(normalize-space(text()),"URBAN")]' },
  edumake: { sel: 'div.logo' },
  biomimi: { sel: 'a.brand-lockup', css: '[data-logo-capture] h1 { color: #fff !important; }' },
  fishuino: { sel: 'div.game-title' },
  // the city page's headline, in its display face (the live deploy predates the city page)
  'sus-urb': { html: `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@700&display=block">
    <span id="logo" style="display:inline-block;padding:4px;font:700 64px/0.9 'Space Grotesk';letter-spacing:-.04em;color:#fff;text-transform:uppercase">Our Solarpunk<br>City</span>` },
  // no runnable web build: composed from the apps' own marks, fonts and colours
  atlas: { html: `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300&display=block">
    <span id="logo" style="display:inline-flex;align-items:center;gap:18px;padding:4px;font:300 30px 'Space Grotesk';letter-spacing:.62em;color:#fff">
    <svg width="64" height="64" viewBox="0 0 120 120" fill="none"><circle cx="60" cy="60" r="46" stroke="#fff" stroke-opacity=".5" stroke-width=".9" stroke-dasharray="1.5 7"/><circle cx="60" cy="14" r="2.1" fill="#fff"/><circle cx="60" cy="60" r="33" stroke="#fff" stroke-opacity=".22" stroke-width=".8"/><circle cx="60" cy="93" r="1.6" fill="#fff" fill-opacity=".75"/><g stroke="#fff" stroke-width="1.1" stroke-linecap="round" stroke-opacity=".92"><path d="M60 27 L41.5 92"/><path d="M60 27 L78.5 92"/><path d="M49.5 70.5 L70.5 70.5"/></g><circle cx="60" cy="60" r="9.5" stroke="#fff" stroke-opacity=".35" stroke-width=".8"/><circle cx="60" cy="60" r="4.4" fill="#fff"/><g fill="#fff" fill-opacity=".65"><circle cx="27.5" cy="39" r="1.3"/><circle cx="92.5" cy="81" r="1.3"/></g></svg>ATLAS</span>` },
  plano: { html: `<span id="logo" style="display:inline-block;padding:4px 6px;font:800 56px 'Segoe UI',Arial,sans-serif;letter-spacing:-.03em;color:#fff">Plano de <span style="color:#8f6bff">Estudos.</span></span>` },
  makerpress: { html: `<span id="logo" style="display:inline-flex;align-items:center;gap:16px;padding:4px;font:900 50px Roboto,'Segoe UI',Arial,sans-serif;letter-spacing:-.02em;color:#fff">
    <svg width="64" height="64" viewBox="0 0 108 108"><rect width="108" height="108" rx="24" fill="#C6F36B"/><path fill="#181818" d="M22,28h15l17,24 17,-24h15v52h-14v-30l-18,23 -18,-23v30h-14z"/></svg>MakerPress</span>` },
};
fs.mkdirSync('.logos-raw', { recursive: true });
const browser = await chromium.launch();
const only = process.argv.slice(2);
for (const [slug, tg] of Object.entries(TARGETS)) {
  if (only.length && !only.includes(slug)) continue;
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  try {
    if (tg.html) {
      await page.setContent(`<html><body style="margin:0;background:transparent">${tg.html}</body></html>`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(400);
      await page.locator('#logo').screenshot({ path: `.logos-raw/${slug}.png`, omitBackground: true });
      console.log('ok', slug); await page.close(); continue;
    }
    await page.goto(tg.url || demos[slug], { waitUntil: 'domcontentloaded' });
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
