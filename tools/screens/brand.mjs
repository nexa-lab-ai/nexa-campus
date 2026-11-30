// Share and icon assets, generated from the real site so they never drift from it:
//   public/og-image.png (1200x630, campus in photo mode + title), public/favicon-32.png,
//   public/apple-touch-icon.png (180), public/icon-192.png, public/icon-512.png
// Needs the dev server (default http://localhost:5199/nexa-campus/) and a local Chrome.
//   node tools/screens/brand.mjs
/* global document */ // used inside page.evaluate (runs in the browser)
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';

const base = process.env.SHOOT_URL || 'http://localhost:5199/nexa-campus/';
const browser = await chromium.launch({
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
    const body = solid ? svg.replace('rx="16"', 'rx="0"') : svg;
    await page.setContent(
      `<html><body style="margin:0;background:transparent">${body.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`
    );
    await page.screenshot({ path: file, omitBackground: !solid });
    await page.close();
    console.log('saved', file);
  }

  // ---- og-image: the live campus at golden hour, UI hidden, title on top
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(base + '?at=2026-06-20T19:30&weather=clear#/lab', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  await page.addStyleTag({
    content: `.campus-frame{position:fixed!important;inset:0!important;height:auto!important;min-height:0!important;border-radius:0!important;z-index:9000;border:0!important}
      .nav,.campus-photo-bar,.campus-keys{display:none!important} .campus-view{outline:none!important}`
  });
  await page.locator(".campus-tools button[aria-label^='Fotoğraf modu']").click();
  // stop the cinematic tour (the bar itself is hidden for the shot)
  await page.evaluate(() => document.querySelector(".campus-photo-bar button[aria-pressed='true']")?.click());
  await page.locator('.campus-view').focus();
  await page.keyboard.press('0');
  await page.waitForTimeout(700);
  await page.keyboard.press('+');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    const o = document.createElement('div');
    o.style.cssText =
      'position:fixed;inset:0;z-index:9999;pointer-events:none;display:flex;flex-direction:column;justify-content:flex-end;padding:46px 56px;background:linear-gradient(180deg,rgba(6,8,15,0) 35%,rgba(6,8,15,.9) 88%);font-family:Space Grotesk,Inter,sans-serif;color:#eef1ff';
    o.innerHTML = `<div style="display:flex;align-items:center;gap:14px;margin-bottom:14px">
        <svg width="46" height="46" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7cf2d0"/><stop offset="1" stop-color="#9d8cff"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="#0b1020" stroke="#273056"/><path d="M18 46V18h7l14 18V18h7v28h-7L25 28v18z" fill="url(#g)"/></svg>
        <b style="font-size:30px;letter-spacing:.02em">NEXA</b><span style="font:600 14px JetBrains Mono,monospace;color:#9d8cff;border:1px solid #9d8cff;border-radius:8px;padding:3px 8px;letter-spacing:.12em">LAB</span></div>
      <div style="font-size:54px;font-weight:700;line-height:1.05;max-width:900px">İşine özel uygulama, otomasyon <span style="background:linear-gradient(90deg,#7cf2d0,#9d8cff);-webkit-background-clip:text;color:transparent">ve AI ajanı.</span></div>
      <div style="margin-top:14px;font:500 19px Inter,sans-serif;color:#c7cbe0">Ekip ve ajanların çalıştığı canlı kampüs · kampüs simülasyondur</div>`;
    document.body.appendChild(o);
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'public/og-image.png' });
  console.log('saved public/og-image.png');
} finally {
  await browser.close();
}
