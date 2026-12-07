// Captures a cover screenshot of every local demo (needs `npm run dev` running).
// Usage: node scripts/covers.mjs [slug ...]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('../../COLDCASE/node_modules/playwright');
const demos = await (await fetch('http://localhost:5173/__demos')).json();
const only = process.argv.slice(2);
const skip = new Set(['makerpress']);
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const [slug, url] of Object.entries(demos)) {
  if (skip.has(slug) || (only.length && !only.includes(slug))) continue;
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 20000 });
    await page.waitForTimeout(4500);
    fs.mkdirSync(`public/projects/${slug}`, { recursive: true });
    await page.screenshot({ path: `public/projects/${slug}/cover.jpg`, type: 'jpeg', quality: 82 });
    console.log('ok', slug);
  } catch (e) { console.log('fail', slug, e.message.split('\n')[0]); }
  await page.close();
}
await browser.close();
