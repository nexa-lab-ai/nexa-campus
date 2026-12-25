/* global window, document, Image */
// Photographs the 3D model for visitors without WebGL or with reduced motion, and for the team page.
// Usage: npm run dev, then: node tools/screens/stills.mjs [url]   (writes public/maket/<stop>.webp)
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const url = process.argv[2] || 'http://localhost:5173/';
const out = new URL('../../public/maket/', import.meta.url);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=default', '--enable-gpu', '--ignore-gpu-blocklist']
});
const page = await browser.newPage({ viewport: { width: 1200, height: 960 }, deviceScaleFactor: 1 });
/** The opening shows the whole model, so it gets a wide frame; every other stop is 4:3. */
const size = id => (id === 'giris' ? [1600, 800] : [1200, 900]);
const done = new Set();
const shoot = async id => {
  const [w, h] = size(id);
  await page.setViewportSize({ width: w, height: h + 60 });
  await page.waitForTimeout(150);
  // the page's own renderer draws the picture; the browser encodes it
  const webp = await page.evaluate(
    async ([id, w, h]) => {
      const img = new Image();
      img.src = window.maket.still(id);
      await img.decode();
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      return c.toDataURL('image/webp', 0.82).split(',')[1];
    },
    [id, w, h]
  );
  writeFileSync(new URL(id + '.webp', out), Buffer.from(webp, 'base64'));
  console.log(id, Math.round((webp.length * 0.75) / 1024) + ' KB');
};
// two walks: the home page and the team page
for (const hash of ['#/', '#/ekip']) {
  await page.goto('about:blank');
  await page.goto(url + hash, { waitUntil: 'load' });
  await page.waitForSelector('.model.ready');
  for (const id of await page.$$eval('[data-stop]', s => s.map(x => x.dataset.stop))) {
    if (!done.has(id)) await shoot(id);
    done.add(id);
  }
}
await browser.close();
