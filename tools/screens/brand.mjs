// Share and icon assets, generated from the real site so they never drift from it:
//   public/og-image.png (1200x630, the opening: headline over the 3D model), public/favicon-32.png,
//   public/apple-touch-icon.png (180), public/icon-192.png, public/icon-512.png
// Needs the dev server (default http://localhost:5199/) and a local Chrome.
//   node tools/screens/brand.mjs
/* global document, window */ // used inside page.evaluate (runs in the browser)
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';

const base = process.env.SHOOT_URL || 'http://localhost:5199/';
const browser = await chromium.launch({
  args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'],
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
});
try {
  // ---- icons from public/favicon.svg
  const svg = readFileSync('public/favicon.svg', 'utf8');
  for (const [file, size, solid] of [
    ['public/favicon-32.png', 32, false],
    ['public/icon-192.png', 192, false],
    ['public/icon-512.png', 512, false],
    ['public/apple-touch-icon.png', 180, true] // iOS adds its own rounding: no transparent corners
  ]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(
      `<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`
    );
    await page.screenshot({ path: file, omitBackground: !solid });
    await page.close();
    console.log('saved', file);
  }

  // ---- og-image: the opening of the site without its navigation, headline over the live model
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(base + '?fps', { waitUntil: 'networkidle' });
  await page.addStyleTag({
    content: `.nav nav,.nav .btn,.ruler,.hero-row > :not(.hero-lead){display:none!important}
      .hero{padding-top:14px!important} .hero-lead{max-width:none!important;font-size:25px!important}`
  });
  await page.waitForFunction(() => document.querySelector('.model.ready'));
  await page.evaluate(() => window.dispatchEvent(new window.Event('resize')));
  await page.waitForTimeout(2500);
  await page.screenshot({ path: 'public/og-image.png' });
  console.log('saved public/og-image.png');
} finally {
  await browser.close();
}
