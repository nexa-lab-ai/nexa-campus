// Campus performance probe (production build): scene size, DOM size, scene insert time, frame times while
// dragging the map and while idle, long tasks. Needs `npm run build && npx vite preview --port 5200` and Chrome.
//
//   node tools/screens/perf.mjs [--url http://localhost:5200/nexa-campus/] [--throttle 4] [--exp zoom|noanim|pause|both]
/* global document, requestAnimationFrame */ // used inside page.evaluate (runs in the browser)
import { chromium } from 'playwright-core';
import { readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .join(' ')
    .split('--')
    .filter(Boolean)
    .map(a => a.trim().split(/\s+/))
);
const base = args.url || 'http://localhost:5200/nexa-campus/';
const throttle = Number(args.throttle || 4);
const scene = readFileSync('public/campus/scene.json');
const out = {
  sceneBytes: statSync('public/campus/scene.json').size,
  sceneGzip: gzipSync(scene, { level: 9 }).length
};

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
});
const stats = a => {
  const s = [...a].sort((x, y) => x - y);
  const avg = s.reduce((x, y) => x + y, 0) / s.length;
  return { fps: +(1000 / avg).toFixed(1), avgMs: +avg.toFixed(1), p95Ms: +s[Math.floor(s.length * 0.95)].toFixed(1) };
};
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const cdp = await page.context().newCDPSession(page);
  // scene parse + insert, measured three times in a clean page
  await page.goto(base + '?at=2026-12-01T18:00#/basvur', { waitUntil: 'networkidle' });
  out.insertMs = await page.evaluate(async () => {
    const html = (await (await fetch('campus/scene.json')).json()).html;
    const t = [];
    for (let i = 0; i < 3; i++) {
      const d = document.createElement('div');
      d.style.cssText = 'position:absolute;left:0;top:0;width:3000px;height:1600px;visibility:hidden';
      const t0 = performance.now();
      d.innerHTML = html;
      document.body.appendChild(d);
      void d.offsetHeight;
      t.push(performance.now() - t0);
      d.remove();
    }
    return +t.sort((a, b) => a - b)[1].toFixed(1);
  });
  await page.goto(base + '?at=2026-12-01T18:00#/lab', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  await page.locator('#kampus').scrollIntoViewIfNeeded();
  out.sceneNodes = await page.evaluate(() => document.querySelectorAll('.campus-scene *').length);
  out.totalNodes = await page.evaluate(() => document.querySelectorAll('*').length);
  if (args.exp === 'zoom' || args.exp === 'zoomnoanim') {
    await page.locator(".campus-zones button:has-text('Görkem · ajanlar')").click();
    await page.locator(".campus-tools button[aria-label='Yakınlaştır']").click();
    await page.waitForTimeout(800);
  }
  if (args.exp === 'noanim' || args.exp === 'zoomnoanim')
    await page.addStyleTag({ content: '.campus *{animation:none!important;transition:none!important}' });
  if (args.exp === 'pause') await page.locator(".campus-tools button[aria-label='Duraklat']").click();
  if (args.exp === 'both') {
    await page.addStyleTag({ content: '.campus *{animation:none!important;transition:none!important}' });
    await page.locator(".campus-tools button[aria-label='Duraklat']").click();
  }
  if (args.notrans) await page.addStyleTag({ content: '.sprite,.mascot{transition:none!important}' });
  if (args.kill) await page.addStyleTag({ content: `.campus :is(${args.kill}){animation:none!important}` });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  const record = () =>
    page.evaluate(
      () =>
        new Promise(res => {
          const d = [];
          let last = performance.now(),
            long = 0;
          const po = new PerformanceObserver(l => l.getEntries().forEach(e => (long += e.duration)));
          po.observe({ type: 'longtask', buffered: false });
          const f = t => {
            d.push(t - last);
            last = t;
            if (d.length < 150) requestAnimationFrame(f);
            else {
              po.disconnect();
              res({ d: d.slice(5), long: Math.round(long) });
            }
          };
          requestAnimationFrame(f);
        })
    );
  // idle
  const idle = await record();
  out.idle = { ...stats(idle.d), longTaskMs: idle.long };
  // drag: move the mouse in circles over the map while recording
  const box = await page.locator('.campus-view').boundingBox();
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  const rec = record();
  for (let i = 0; i < 160; i++) {
    await page.mouse.move(cx + Math.cos(i / 8) * 220, cy + Math.sin(i / 8) * 140, { steps: 1 });
  }
  const drag = await rec;
  await page.mouse.up();
  out.drag = { ...stats(drag.d), longTaskMs: drag.long };
  out.throttle = throttle;
} finally {
  await browser.close();
}
console.log(JSON.stringify(out));
