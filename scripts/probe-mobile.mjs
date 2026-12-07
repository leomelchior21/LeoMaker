// Mobile interaction probe: locker zoom panel, project sheet, fps at hero. Usage: node scripts/probe-mobile.mjs <out-dir>
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../COLDCASE/node_modules/playwright');
const out = process.argv[2] || '.';
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl'] });
for (const [w, h, mob] of [[390, 844, true], [1440, 900, false]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: mob ? 2 : 1, hasTouch: mob, isMobile: mob });
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  const fps = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else res(n / 2); }; requestAnimationFrame(f); }));
  console.log(w, 'hero fps', fps);
  if (mob) {
    const go = (sel, f) => page.evaluate(([sel, f]) => { const el = document.querySelector(sel); const y = el.getBoundingClientRect().top + scrollY + (el.offsetHeight - innerHeight) * f; window.__lenis?.scrollTo(y, { immediate: true, force: true }); scrollTo(0, y); }, [sel, f]);
    await go('#locker', 0.5); await page.waitForTimeout(1500);
    const hit = page.locator('.lk-hit[data-item]').first();
    await hit.click({ force: true }); await page.waitForTimeout(1400);
    await page.screenshot({ path: `${out}/zoom.png` });
    await page.keyboard.press('Escape'); await page.waitForTimeout(600);
    await go('#work', 0.1); await page.waitForTimeout(1500);
    const vp = page.locator('#work a, #work button').filter({ hasText: /view project|ver projeto/i }).first();
    await vp.click({ force: true }); await page.waitForTimeout(1400);
    await page.screenshot({ path: `${out}/sheet-top.png` });
    await page.mouse.wheel(0, 900); await page.evaluate(() => document.querySelector('[class*="sheet"]')?.scrollBy?.(0, 900)); await page.waitForTimeout(800);
    await page.screenshot({ path: `${out}/sheet-mid.png` });
  }
  console.log(errs.join('\n'));
  await page.close();
}
await browser.close();
