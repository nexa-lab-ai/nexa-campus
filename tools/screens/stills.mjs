// Photographs the 3D model for visitors without WebGL or with reduced motion, and for the team page.
// Usage: npm run dev, then: node tools/screens/stills.mjs [url]   (writes public/maket/<stop>.webp)
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const url = process.argv[2] || 'http://localhost:5173/';
const out = new URL('../../public/maket/', import.meta.url);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=default', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 960 }, deviceScaleFactor: 1 });
await page.goto(url, { waitUntil: 'load' });
await page.waitForSelector('.model.ready');
const stops = await page.$$eval('[data-stop]', s => s.map(x => x.dataset.stop));
for (const id of stops) {
  // the page's own renderer draws the picture; the browser encodes it
  const webp = await page.evaluate(async id => {
    const img = new Image();
    img.src = window.maket.still(id);
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 1200;
    c.height = 900;
    c.getContext('2d').drawImage(img, 0, (900 - (1200 * img.height) / img.width) / 2, 1200, (1200 * img.height) / img.width);
    return c.toDataURL('image/webp', 0.82).split(',')[1];
  }, id);
  writeFileSync(new URL(id + '.webp', out), Buffer.from(webp, 'base64'));
  console.log(id, Math.round((webp.length * 0.75) / 1024) + ' KB');
}
await browser.close();
