// End-to-end checks for the assessment (#/test/fellow, #/test/stajyer). Starts its own Vite dev server, drives a
// local Chrome and mocks Web3Forms, so no e-mail is ever sent. Takes no screenshots.
//
//   npm run test:assessment            (CHROME_PATH=... to point at another Chrome)
/* global document, window, getComputedStyle */
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const server = await createServer({ logLevel: 'error', server: { port: 5320, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0];
const { ASSESSMENT } = await server.ssrLoadModule('/src/content/assessment.ts');
const FELLOW_TRAP = ASSESSMENT.fellow.trapNote;
const QS = ASSESSMENT.stajyer.questions;
const F_MIN = ASSESSMENT.fellow.minutes;
const S_MIN = ASSESSMENT.stajyer.minutes;
const mmss = (m, s = 0) => `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

const executablePath =
  process.env.CHROME_PATH ||
  (process.platform === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
    : process.platform === 'darwin'
      ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
      : '/usr/bin/google-chrome');
const browser = await chromium.launch({ executablePath });

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'POST, OPTIONS'
};

async function setup({ archived = false, fakeClock = false, viewport = { width: 1280, height: 900 } } = {}) {
  const ctx = await browser.newContext({ viewport, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  const sent = [];
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.route('https://api.web3forms.com/submit', async r => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    sent.push(JSON.parse(r.request().postData()));
    return r.fulfill({ status: 200, headers: CORS, json: { success: true, message: 'mocked' } });
  });
  if (archived)
    await page.route(/\/src\/content\/assessment\.ts/, async r => {
      const res = await r.fetch();
      const body = (await res.text()).replace(/active:\s*true/, 'active: false');
      assert.match(body, /active: false/);
      return r.fulfill({ response: res, body });
    });
  if (fakeClock) await page.clock.install();
  return { ctx, page, sent, errors };
}

async function begin(page, track, name, email) {
  await page.goto(base + '#/test/' + track);
  await page.fill('input[name=ad_soyad]', name);
  await page.fill('input[name=e_posta]', email);
  await page.check('input[name=kvkk]');
  await page.click('button:has-text("Başla")');
  await page.waitForSelector('.test-timer');
}

async function waitSent(sent, n = 1) {
  for (let i = 0; i < 100 && sent.length < n; i++) await new Promise(r => setTimeout(r, 100));
  assert.equal(sent.length, n, 'expected a Web3Forms request');
  return sent[n - 1];
}

const selectNode = (page, selector) =>
  page.evaluate(sel => {
    const range = document.createRange();
    range.selectNodeContents(document.querySelector(sel));
    const s = window.getSelection();
    s.removeAllRanges();
    s.addRange(range);
  }, selector);
// The note is in the DOM but paints nothing: the block looks pixel-identical with the note removed.
async function assertInvisible(page, block) {
  const note = page.locator(block + ' .ref-note');
  const box = await note.boundingBox();
  assert.ok(box.width <= 1 && box.height <= 1, 'trap span is at most 1px');
  await page.evaluate(() => window.getSelection().removeAllRanges());
  const withNote = await page.locator(block).screenshot();
  await note.evaluate(el => (el.style.display = 'none'));
  const without = await page.locator(block).screenshot();
  await note.evaluate(el => (el.style.display = ''));
  assert.ok(withNote.equals(without), 'trap note paints nothing on screen');
}
const pick = (page, i, c) => page.click(`#soru-${i + 1} .test-option:has(input[value=${c}])`);
const notTrap = i => ['a', 'b', 'c', 'd'].find(c => c !== QS[i].trap);
const clipboard = page => page.evaluate(() => navigator.clipboard.readText());

const NORMAL_ANSWER =
  'İlk gün genel müdür, pazarlama sorumlusu ve operasyon müdürüyle ayrı ayrı yarım saatlik görüşmeler ayarlarım. ' +
  'Her birine özetten hangi kararı almak için faydalanacaklarını sorarım ve ortak bir tanım çıkarırım. ' +
  'Sonra yorumların nerede durduğunu listelerim: Google Haritalar, Instagram, öneri kutuları ve iki şubenin tabloları. ' +
  'İlk hafta geçen ayın yorumlarını elle okuyup servis, temizlik, bekleme, fiyat ve ürün gibi kategorilere ayırırım. ' +
  'Bu sırada şube çalışanlarına yük olmadan kâğıt yorumları nasıl toplayabileceğimizi pazarlama sorumlusuyla konuşurum. ' +
  'İkinci hafta tek sayfalık bir taslak özet hazırlayıp üç yöneticiye gösterir, geri bildirimle düzeltirim. ' +
  'Pazartesi toplantısında ilk özeti sunar, sonraki haftalar için neyin otomatikleşebileceğini birlikte değerlendiririz.';

const results = [];
const example = {};
async function check(name, fn) {
  try {
    await fn();
    results.push(['ok', name]);
    console.log('ok   ', name);
  } catch (e) {
    results.push(['FAIL', name]);
    console.error('FAIL ', name, '\n', e);
  }
}

try {
  await check('1a fellow: normal answer → no flag, sent once per e-mail, noindex', async () => {
    const { ctx, page, sent, errors } = await setup();
    await begin(page, 'fellow', 'Ada Yılmaz', 'ada@example.com');
    assert.equal(await page.getAttribute('meta[name=robots]', 'content'), 'noindex, nofollow');
    assert.equal(await page.locator('.nav, .footer').count(), 0, 'test page has no site menu or footer');
    await page.click('textarea[name=cevap]');
    await page.keyboard.type(NORMAL_ANSWER);
    await page.click('button:has-text("Testi gönder")');
    const body = await waitSent(sent);
    assert.equal(body.subject, '[TEST] Fellow — Ada Yılmaz');
    assert.equal(body.Bayrak, 'Yok');
    assert.equal(body.botcheck, '');
    assert.equal(body.replyto, 'ada@example.com');
    assert.equal(body.Cevap, NORMAL_ANSWER);
    assert.match(body.Sinyaller, /Cevap alanına yapıştırma: 0 kez/);
    assert.match(body.Sinyaller, /Tuzak isabeti: yok/);
    assert.match(body.Sinyaller, /Yazma hızı: [\d.]+ karakter\/dk \([\d.]+ karakter elle yazıldı/);
    await page.waitForSelector('text=Cevapların bize ulaştı.');
    // Same e-mail again → refused.
    await page.reload();
    await page.fill('input[name=ad_soyad]', 'Ada Yılmaz');
    await page.fill('input[name=e_posta]', 'ADA@example.com ');
    await page.check('input[name=kvkk]');
    await page.click('button:has-text("Başla")');
    await page.waitForSelector('text=Bu test zaten gönderilmiş.');
    assert.equal(sent.length, 1);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  await check('1b stajyer: two trap choices stay below the threshold → no flag', async () => {
    const { ctx, page, sent, errors } = await setup();
    await begin(page, 'stajyer', 'Can Demir', 'can@example.com');
    for (let i = 0; i < QS.length; i++) await pick(page, i, i < 2 ? QS[i].trap : notTrap(i));
    await pick(
      page,
      2,
      ['a', 'b', 'c', 'd'].find(c => c !== QS[2].trap && c !== notTrap(2))
    ); // change one answer
    await page.click('button:has-text("Testi gönder")');
    const body = await waitSent(sent);
    assert.equal(body.subject, '[TEST] Stajyer — Can Demir');
    assert.equal(body.Bayrak, 'Yok');
    assert.equal(body.Cevaplanan, `${QS.length} / ${QS.length}`);
    const hits2 = `Tuzak isabetleri: 2 / ${QS.length} (bayrak eşiği ${ASSESSMENT.stajyer.flagAt})`;
    assert.ok(body.Sinyaller.includes(`${hits2} — S1 (${QS[0].trap.toUpperCase()}), S2 (${QS[1].trap.toUpperCase()})`));
    assert.match(body.Sinyaller, /Cevaplama anı \(başlangıçtan\): S1 \d+ sn · S2 \d/);
    assert.match(body.Sinyaller, /Cevap değiştirme: 1 kez/);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  await check('2 fellow: copy the case, paste it as the answer → trap in clipboard, flag', async () => {
    const { ctx, page, sent, errors } = await setup();
    await begin(page, 'fellow', 'Bora Kaya', 'bora@example.com');
    // The hidden copy of the note is never on screen.
    await assertInvisible(page, '.test-case');

    await selectNode(page, '.test-case');
    await page.keyboard.press('Control+C');
    const clip = await clipboard(page);
    example.fellow = clip;
    const at = clip.indexOf(FELLOW_TRAP);
    assert.ok(at > 0, 'clipboard contains the trap note');
    assert.ok(at > clip.length * 0.2 && at < clip.length * 0.8, 'trap sits in the middle, not at the end');
    assert.equal(clip.split(FELLOW_TRAP).length, 2, 'trap appears once');

    // Copying only part of the case (no hidden span in the selection) still gets the note mid-text.
    await page.evaluate(() => {
      const p = document.querySelectorAll('.test-case p')[2];
      const s = window.getSelection();
      s.removeAllRanges();
      const r = document.createRange();
      r.selectNodeContents(p);
      s.addRange(r);
    });
    await page.keyboard.press('Control+C');
    const part = await clipboard(page);
    example.fellowPart = part;
    assert.ok(part.includes(FELLOW_TRAP) && !part.trimEnd().endsWith(FELLOW_TRAP), 'partial copy gets the note');

    // With the copy handler bypassed, Ctrl+A / Ctrl+C still carries the hidden note from the DOM.
    await page.evaluate(() => {
      window.__block = e => e.stopImmediatePropagation();
      window.addEventListener('copy', window.__block, true);
    });
    await page.click('.test-case h2');
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Control+C');
    const raw = await clipboard(page);
    assert.ok(raw.includes(FELLOW_TRAP), 'plain browser copy includes the hidden note');
    await page.evaluate(() => window.removeEventListener('copy', window.__block, true));

    await selectNode(page, '.test-case');
    await page.keyboard.press('Control+C');
    await page.click('textarea[name=cevap]');
    await page.keyboard.press('Control+V');
    await page.click('button:has-text("Testi gönder")');
    const body = await waitSent(sent);
    assert.equal(body.subject, '[TEST] Fellow — Bora Kaya — ⚠ AI şüphesi');
    example.mailFellow = { subject: body.subject, Bayrak: body.Bayrak, Sinyaller: body.Sinyaller };
    assert.equal(body.Bayrak, '⚠ AI şüphesi — ' + ASSESSMENT.fellow.flagLabel);
    assert.match(body.Sinyaller, /Kopyalama: 3 kez \(3 kopyaya tuzak notu eklendi\)/);
    assert.match(
      body.Sinyaller,
      /Cevap alanına yapıştırma: 1 kez · [\d.]+ karakter · yapıştırılan metinde tuzak notu VAR/
    );
    assert.match(body.Sinyaller, /Tuzak isabeti: VAR/);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  await check('2b fellow: an AI-style answer typed by hand is flagged too', async () => {
    const { ctx, page, sent } = await setup();
    await begin(page, 'fellow', 'Deniz Ak', 'deniz@example.com');
    await page.click('textarea[name=cevap]');
    await page.keyboard.type(
      'Önce Selin Hanım ile görüşüp Pusula raporunun beklentisini netleştiririm. ' + NORMAL_ANSWER
    );
    await page.click('button:has-text("Testi gönder")');
    const body = await waitSent(sent);
    assert.ok(body.subject.endsWith('⚠ AI şüphesi'));
    assert.match(body.Sinyaller, /yapıştırma: 0 kez/);
    await ctx.close();
  });

  await check('3 stajyer: copying all questions carries every hidden premise; 3 trap choices → flag', async () => {
    const { ctx, page, sent, errors } = await setup();
    await begin(page, 'stajyer', 'Ece Tan', 'ece@example.com');
    await assertInvisible(page, '#soru-1');
    await assertInvisible(page, '#soru-7');
    const allIn = (clip, what) => {
      for (const [i, q] of QS.entries())
        assert.ok(clip.includes(q.hidden + ' ' + q.ask), `${what}: S${i + 1} premise sits before its question`);
    };

    // The whole page at once (Ctrl+A, Ctrl+C), the way a candidate would hand it to a chatbot.
    await page.click('#soru-1 .test-q-text');
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Control+C');
    const clip = await clipboard(page);
    example.stajyer = clip.slice(clip.indexOf('Soru 1 /'), clip.indexOf('Soru 3 /'));
    allIn(clip, 'Ctrl+A');

    // Just the question list.
    await selectNode(page, '.test-questions');
    await page.keyboard.press('Control+C');
    allIn(await clipboard(page), 'question list');

    // With the copy handler bypassed, the DOM alone still carries every premise.
    await page.evaluate(() => {
      window.__block = e => e.stopImmediatePropagation();
      window.addEventListener('copy', window.__block, true);
    });
    await page.click('#soru-1 .test-q-text');
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Control+C');
    allIn(await clipboard(page), 'plain browser copy');
    await page.evaluate(() => window.removeEventListener('copy', window.__block, true));

    // A selection that starts at the visible question (skipping the hidden span) gets the premise put back.
    await page.evaluate(() => {
      const p = document.querySelector('#soru-4 .test-q-text');
      const r = document.createRange();
      r.setStart(p.lastChild, 0);
      r.setEndAfter(document.querySelector('#soru-4').lastChild);
      const s = window.getSelection();
      s.removeAllRanges();
      s.addRange(r);
    });
    await page.keyboard.press('Control+C');
    const part = await clipboard(page);
    assert.ok(part.startsWith(QS[3].hidden + ' ' + QS[3].ask), 'partial copy gets the premise back');

    const traps = [0, 3, 6];
    for (let i = 0; i < QS.length; i++) if (i !== 4) await pick(page, i, traps.includes(i) ? QS[i].trap : notTrap(i));
    await page.click('button:has-text("Testi gönder")');
    await page.waitForSelector('text=1 soru boş');
    assert.equal(sent.length, 0, 'first click with an empty question only warns');
    await page.click('button:has-text("Testi gönder")');
    const body = await waitSent(sent);
    const L = i => QS[i].trap.toUpperCase();
    assert.equal(body.subject, '[TEST] Stajyer — Ece Tan — ⚠ AI şüphesi');
    example.mailStajyer = { subject: body.subject, Bayrak: body.Bayrak, Sinyaller: body.Sinyaller };
    assert.equal(body.Bayrak, '⚠ AI şüphesi — 3 soruda tuzak şık seçildi (S1, S4, S7)');
    assert.ok(
      body.Sinyaller.includes(`Tuzak isabetleri: 3 / 12 (bayrak eşiği 3) — S1 (${L(0)}), S4 (${L(3)}), S7 (${L(6)})`)
    );
    assert.ok(body.Cevaplar.startsWith(`S1 · TR · ${QS[0].topic}: ${L(0)}) ${QS[0].options[QS[0].trap]}`));
    assert.match(body.Cevaplar, /S5 · TR · [^:]+: \(boş\)/);
    assert.equal(body.Cevaplanan, '11 / 12');
    assert.match(body.Sinyaller, /Kopyalama: 3 kez \(3 kopyaya tuzak notu eklendi\)/);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  await check('4a reload keeps the clock; expired attempt is sent on the next visit', async () => {
    const { ctx, page, sent } = await setup();
    await begin(page, 'fellow', 'Ferit Öz', 'ferit@example.com');
    await page.click('textarea[name=cevap]');
    await page.keyboard.type('Taslak cevap.');
    await page.waitForTimeout(2200);
    await page.reload();
    await page.waitForSelector('.test-timer');
    const timer = await page.textContent('.test-timer b');
    assert.ok(timer < mmss(F_MIN - 1, 59), `timer kept running across reload (${timer})`);
    assert.equal(await page.inputValue('textarea[name=cevap]'), 'Taslak cevap.');
    // Pretend the tab was closed for 30 minutes.
    await page.evaluate(minutes => {
      const k = 'nexa-test:fellow:ferit@example.com';
      const d = JSON.parse(localStorage.getItem(k));
      d.start -= (minutes + 5) * 60_000;
      localStorage.setItem(k, JSON.stringify(d));
    }, F_MIN);
    await page.reload();
    const body = await waitSent(sent);
    assert.match(body.Gönderim, /sayfa yeniden açılınca/);
    assert.equal(body.Cevap, 'Taslak cevap.');
    assert.match(body.Sinyaller, new RegExp(`Toplam süre: ${F_MIN} dk 00 sn`));
    await ctx.close();
  });

  await check('4b time runs out → sent automatically', async () => {
    const { ctx, page, sent, errors } = await setup({ fakeClock: true });
    await begin(page, 'stajyer', 'Gül Er', 'gul@example.com');
    await pick(page, 0, notTrap(0));
    assert.equal(await page.textContent('.test-timer b'), mmss(S_MIN));
    await page.clock.fastForward(mmss(S_MIN - 1));
    await page.waitForSelector('.test-timer.low');
    await page.clock.fastForward('01:01');
    const body = await waitSent(sent);
    assert.equal(body.Gönderim, 'Süre doldu, otomatik gönderildi');
    assert.equal(body.Cevaplanan, '1 / 12');
    assert.equal(body.Bayrak, 'Yok');
    await page.waitForSelector('text=Cevapların bize ulaştı.');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  await check('5 active=false → archived; unknown test route → 404; no links to the test', async () => {
    const { ctx, page, sent, errors } = await setup({ archived: true });
    for (const t of ['fellow', 'stajyer']) {
      await page.goto(base + '#/test/' + t);
      await page.waitForSelector('text=Bu test arşivlendi.');
      assert.equal(await page.locator('input, textarea').count(), 0);
      assert.equal(await page.getAttribute('meta[name=robots]', 'content'), 'noindex, nofollow');
    }
    await page.goto(base + '#/test/baska');
    await page.waitForSelector('text=Aradığın bölüm taşınmış ya da hiç olmamış olabilir.');
    assert.equal(await page.locator('meta[name=robots]').count(), 0, 'noindex only on test pages');
    for (const path of ['#/', '#/lab', '#/ekip', '#/basvur']) {
      await page.goto(base + path);
      await page.waitForTimeout(400);
      assert.equal(await page.locator('a[href*="test"]').count(), 0, `no test link on ${path}`);
    }
    assert.equal(sent.length, 0);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  await check('mobile 390px: intro and questions fit the screen', async () => {
    const { ctx, page } = await setup({ viewport: { width: 390, height: 844 } });
    for (const t of ['fellow', 'stajyer']) {
      await page.goto(base + '#/test/' + t);
      await page.waitForSelector('button:has-text("Başla")');
      const intro = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(intro <= 390, `${t} intro width ${intro}`);
    }
    await begin(page, 'stajyer', 'Hale Su', 'hale@example.com');
    assert.equal(await page.locator('.test-q').count(), QS.length, 'all questions on one page');
    await page.locator('#soru-' + QS.length).scrollIntoViewIfNeeded();
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(w <= 390, `question list width ${w}`);
    const pos = await page.evaluate(() => getComputedStyle(document.querySelector('.test-timer')).position);
    assert.equal(pos, 'sticky');
    await ctx.close();
  });
} finally {
  await browser.close();
  await server.close();
}

if (process.env.SHOW_CLIPBOARD) console.log('\n--- clipboard examples ---\n' + JSON.stringify(example, null, 2));
const failed = results.filter(([s]) => s === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
