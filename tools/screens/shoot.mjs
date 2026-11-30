// Screenshots for reviews and reports: one desktop (1440x900) and one phone (390x844) shot per call.
// Needs a running dev or preview server (default http://localhost:5199/nexa-campus/) and a local Chrome.
//
//   node tools/screens/shoot.mjs --name 01-gun-dongusu --path "#/lab" --at 2026-12-01T17:40 \
//     --do "wait:3000" --do "click:.campus-tools button[aria-label='Fotoğraf modu']"
//
// --at     pins the campus clock (Istanbul time) through the ?at= query parameter
// --q      extra raw query, e.g. "weather=rain"
// --do     steps, run in order: wait:<ms> · click:<selector> · key:<key> · scroll:<selector> · eval:<js>
// --ddo / --mdo  steps for the desktop / phone shot only (all steps run in the order given)
// --only   desktop | mobile
// --out    output directory (default docs/night)
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = { steps: [] };
for (let i = 0; i < args.length; i++) {
  const k = args[i].replace(/^--/, '');
  const v = args[i + 1];
  if (k === 'do' || k === 'ddo' || k === 'mdo') opt.steps.push([k, v]);
  else opt[k] = v;
  i++;
}
if (!opt.name) throw new Error('--name is required');
const base = process.env.SHOOT_URL || 'http://localhost:5199/nexa-campus/';
const query = [opt.at && 'at=' + encodeURIComponent(opt.at), opt.q].filter(Boolean).join('&');
const url = base + (query ? '?' + query : '') + (opt.path || '');
const out = opt.out || 'docs/night';
mkdirSync(out, { recursive: true });

const executablePath =
  process.env.CHROME_PATH ||
  (process.platform === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
    : process.platform === 'darwin'
      ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
      : '/usr/bin/google-chrome');
const browser = await chromium.launch({ executablePath });
const sizes = [
  ['1440', { width: 1440, height: 900 }, false],
  ['390', { width: 390, height: 844 }, true]
].filter(([k]) => !opt.only || (opt.only === 'mobile' ? k === '390' : k === '1440'));
try {
  for (const [tag, viewport, isMobile] of sizes) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1, isMobile, hasTouch: isMobile });
    page.on('pageerror', e => console.error('pageerror:', e.message));
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(Number(opt.wait || 2500));
    for (const [kind, step] of opt.steps) {
      if ((kind === 'ddo' && isMobile) || (kind === 'mdo' && !isMobile)) continue;
      const i = step.indexOf(':');
      const [cmd, arg] = [step.slice(0, i), step.slice(i + 1)];
      if (cmd === 'wait') await page.waitForTimeout(Number(arg));
      else if (cmd === 'click') await page.locator(arg).first().click();
      else if (cmd === 'key') await page.keyboard.press(arg);
      else if (cmd === 'scroll') await page.locator(arg).first().scrollIntoViewIfNeeded();
      else if (cmd === 'eval') await page.evaluate(arg);
      else throw new Error('unknown step ' + step);
    }
    const file = join(out, `${opt.name}-${tag}.png`);
    await page.screenshot({ path: file, fullPage: opt.full === 'true' });
    console.log('saved', file);
    await page.close();
  }
} finally {
  await browser.close();
}
