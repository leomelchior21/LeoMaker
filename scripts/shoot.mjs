// Usage: node scripts/shoot.mjs <out-dir> <width> <height> <scrollFractions comma> [url]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../COLDCASE/node_modules/playwright');
const [out = 'shots', w = '1440', h = '900', fr = '0', url = 'http://localhost:5173/'] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text()); });
page.on('pageerror', (e) => logs.push('PAGEERROR: ' + e.message));
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
if (process.env.EVAL) await page.evaluate(process.env.EVAL);
for (const f of fr.split(',')) {
  const y = await page.evaluate((f) => {
    const [sel, frac] = f.includes(':') ? f.split(':') : ['#console', f];
    const el = document.querySelector(sel);
    const top = el.getBoundingClientRect().top + scrollY;
    const total = el.offsetHeight - innerHeight;
    const y = top + total * parseFloat(frac);
    window.__lenis?.scrollTo(y, { immediate: true, force: true });
    scrollTo(0, y);
    return y;
  }, f);
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${out}/${w}x${h}-${f.replace(/[#:.]/g, '_')}.png` });
}
console.log(logs.slice(0, 20).join('\n'));
await browser.close();
