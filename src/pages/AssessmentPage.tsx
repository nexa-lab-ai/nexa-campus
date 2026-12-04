import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import Logo from '../components/Logo';
import Kvkk from '../components/Kvkk';
import { CONTACT } from '../content/site';
import { ASSESSMENT, CHOICES, type Choice, type TestTrack } from '../content/assessment';
import { cooldownActive, sendForm } from '../lib/forms';
import {
  buildMail,
  currentDraft,
  insertNote,
  isSent,
  limitMs,
  loadDraft,
  markSent,
  newDraft,
  normEmail,
  saveDraft,
  words,
  type Draft,
  type SendMode
} from '../lib/assessment';

type Phase = 'intro' | 'running' | 'sending' | 'done' | 'error' | 'already';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/** The test pages are shared by e-mail only: keep them out of search engines. */
function useNoindex() {
  useEffect(() => {
    const m = document.createElement('meta');
    m.name = 'robots';
    m.content = 'noindex, nofollow';
    document.head.appendChild(m);
    return () => m.remove();
  }, []);
}

export default function AssessmentPage({ track }: { track: TestTrack }) {
  useNoindex();
  return (
    <div className="test-shell">
      <header className="test-top wrap">
        <Logo />
        <span className="mono muted">Değerlendirme</span>
      </header>
      {ASSESSMENT.active ? (
        <Runner track={track} />
      ) : (
        <section className="wrap notfound">
          <span className="kicker">NEXA · Değerlendirme</span>
          <h1>Bu test arşivlendi.</h1>
          <p className="lead">
            Bu bağlantı artık kullanılmıyor. Bir sorun olduğunu düşünüyorsan {CONTACT.email} adresine yaz.
          </p>
        </section>
      )}
    </div>
  );
}

function Runner({ track }: { track: TestTrack }) {
  const cfg = ASSESSMENT[track];
  const fellow = track === 'fellow';
  const qs = ASSESSMENT.stajyer.questions;
  const [draft, setDraft] = useState<Draft | null>(() => currentDraft(track));
  const [phase, setPhase] = useState<Phase>(() => (draft ? 'running' : 'intro'));
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState('');
  const [already, setAlready] = useState('');
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  // Handlers and timers read the latest attempt from here. `signals` is a mutable bag shared by every copy of the
  // draft: it is never rendered, only persisted on each tick and sent at the end.
  const draftRef = useRef(draft);
  const away = useRef({ on: false, since: 0 });
  const sending = useRef(false);

  useEffect(() => {
    draftRef.current = draft;
    if (draft && phase === 'running') saveDraft(track, draft);
  }, [draft, phase, track]);

  const submit = useCallback(
    async (mode: SendMode) => {
      const d0 = draftRef.current;
      if (!d0 || sending.current) return;
      sending.current = true;
      if (away.current.on) d0.signals.awayMs += Date.now() - away.current.since;
      away.current = { on: false, since: 0 };
      // The first attempt fixes the end time, so a retry after a network error reports the same numbers.
      const d: Draft = { ...d0, endAt: d0.endAt ?? Date.now(), mode: d0.mode ?? mode };
      draftRef.current = d;
      saveDraft(track, d);
      setDraft(d);
      setPhase('sending');
      setError('');
      // Same site-wide cooldown as the other forms; a test is never dropped for it, it just waits.
      while (cooldownActive()) await sleep(3000);
      const mail = buildMail(track, d, d.endAt!, d.mode!);
      try {
        await sendForm(mail.subject, d.email, mail.fields);
        markSent(track, d.email);
        setPhase('done');
      } catch {
        setPhase('error');
        setError('Cevapların gönderilemedi. Bağlantını kontrol edip tekrar dene; cevapların bu tarayıcıda saklı.');
      } finally {
        sending.current = false;
      }
    },
    [track]
  );

  // A reload after the time ran out (or after a failed send) sends what was saved.
  useEffect(() => {
    const d = draftRef.current;
    if (d && (d.endAt || Date.now() >= d.start + limitMs(track))) void submit(d.mode ?? 'late');
  }, [submit, track]);

  const start = draft?.start;
  useEffect(() => {
    if (phase !== 'running' || start === undefined) return;
    const deadline = start + limitMs(track);
    const id = setInterval(() => {
      const t = Date.now();
      const d = draftRef.current;
      if (!d) return;
      setNow(t);
      saveDraft(track, d);
      if (t >= deadline) void submit('timeout');
    }, 1000);
    return () => clearInterval(id);
  }, [phase, start, track, submit]);

  // Signals: leaving the page, and copies (with the trap note put into the copied text).
  useEffect(() => {
    if (phase !== 'running') return;
    const sig = () => draftRef.current?.signals;
    const leave = () => {
      const s = sig();
      if (!s || away.current.on) return;
      away.current = { on: true, since: Date.now() };
      s.aways++;
    };
    const back = () => {
      const s = sig();
      if (!s || !away.current.on || document.visibilityState !== 'visible' || !document.hasFocus()) return;
      s.awayMs += Date.now() - away.current.since;
      away.current = { on: false, since: 0 };
    };
    const vis = () => (document.visibilityState === 'hidden' ? leave() : back());
    const copy = (e: ClipboardEvent) => {
      const d = draftRef.current;
      if (!d) return;
      d.signals.copies++;
      if (e.target instanceof Element && e.target.closest('textarea, input')) return; // their own answer
      const sel = window.getSelection();
      const text = sel?.toString() ?? '';
      if (!sel || !text.trim() || !e.clipboardData) return;
      let out = text;
      if (fellow) {
        const note = ASSESSMENT.fellow.trapNote;
        if (!out.includes(note)) out = insertNote(out, note);
      } else {
        // Usually the hidden premises are already in the copy (they sit in the DOM between context and question).
        // When a selection skipped one, put it back in front of that question's visible ask.
        const range = sel.rangeCount ? sel.getRangeAt(0) : null;
        qs.forEach((q, i) => {
          const el = document.getElementById('soru-' + (i + 1));
          if (!el || !range?.intersectsNode(el) || out.includes(q.hidden)) return;
          const at = out.indexOf(q.ask);
          if (at >= 0) out = out.slice(0, at) + q.hidden + ' ' + out.slice(at);
        });
        if (!qs.some(q => out.includes(q.hidden))) return; // nothing from the questions was copied
      }
      e.clipboardData.setData('text/plain', out);
      e.preventDefault();
      d.signals.trapCopies++;
    };
    document.addEventListener('visibilitychange', vis);
    document.addEventListener('copy', copy);
    window.addEventListener('blur', leave);
    window.addEventListener('focus', back);
    return () => {
      document.removeEventListener('visibilitychange', vis);
      document.removeEventListener('copy', copy);
      window.removeEventListener('blur', leave);
      window.removeEventListener('focus', back);
    };
  }, [phase, fellow, qs]);

  function begin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (fd.get('botcheck')) return; // honeypot
    const name = String(fd.get('ad_soyad') || '').trim();
    const email = normEmail(String(fd.get('e_posta') || ''));
    if (isSent(track, email)) {
      setAlready(email);
      setPhase('already');
      return;
    }
    const d = loadDraft(track, email) ?? newDraft(track, name, email);
    saveDraft(track, d);
    draftRef.current = d;
    setDraft(d);
    setNow(Date.now());
    setPhase('running');
    window.scrollTo({ top: 0 });
    if (Date.now() >= d.start + limitMs(track)) void submit('late');
  }

  const update = (patch: Partial<Draft>) => setDraft(d => (d ? { ...d, ...patch } : d));

  function onAnswer(e: ChangeEvent<HTMLTextAreaElement>) {
    const d = draftRef.current;
    if (!d) return;
    const v = e.target.value;
    const kind = (e.nativeEvent as InputEvent).inputType || '';
    const delta = v.length - d.answer.length;
    if (delta > 0 && kind !== 'insertFromPaste' && kind !== 'insertFromDrop') d.signals.typed += delta;
    update({ answer: v });
  }
  function onPasted(text: string) {
    const s = draftRef.current?.signals;
    if (!s) return;
    s.pastes++;
    s.pastedChars += text.length;
    if (text.includes(ASSESSMENT.fellow.trapNote.slice(0, 40))) s.pasteHadTrap = true;
  }

  function finish() {
    const d = draftRef.current;
    if (!d) return;
    if (fellow && words(d.answer) < ASSESSMENT.fellow.minWords)
      return setError(`Cevabın en az ${ASSESSMENT.fellow.minWords} kelime olmalı.`);
    if (!fellow && d.choices.some(c => !c) && !confirmEmpty) return setConfirmEmpty(true);
    void submit('manual');
  }

  if (phase === 'already')
    return (
      <section className="apply wrap test">
        <div className="apply-done" role="status">
          <h2>Bu test zaten gönderilmiş.</h2>
          <p>
            {already} adresiyle {cfg.title.toLowerCase()} daha önce gönderildi. Her e-posta adresi testi bir kez
            gönderebilir. Bir yanlışlık olduğunu düşünüyorsan {CONTACT.email} adresine yaz.
          </p>
        </div>
      </section>
    );

  if (phase === 'done')
    return (
      <section className="apply wrap test">
        <div className="apply-done" role="status">
          <span className="apply-check" aria-hidden="true">
            ✓
          </span>
          <h2>Cevapların bize ulaştı.</h2>
          <p>
            Teşekkürler{draft ? ', ' + draft.name.split(' ')[0] : ''}! Değerlendirme sonucunu başvurunda verdiğin
            e-posta adresine bildireceğiz. Bu sayfayı kapatabilirsin.
          </p>
        </div>
      </section>
    );

  if (phase === 'intro' || !draft)
    return (
      <section className="apply wrap test">
        <header className="apply-head">
          <span className="kicker">NEXA LAB · {cfg.title}</span>
          <h1>{fellow ? 'Fellowship' : 'Staj'} değerlendirme testi</h1>
          <p className="lead">Başvurun için seni biraz daha tanımak istiyoruz. Başlamadan önce kuralları oku.</p>
        </header>
        <form className="apply-form" onSubmit={begin}>
          <dl className="facts-grid">
            <div>
              <dt>Süre</dt>
              <dd>{cfg.minutes} dakika</dd>
            </div>
            <div>
              <dt>Biçim</dt>
              <dd>{fellow ? 'Tek vaka, yazılı' : `${qs.length} çoktan seçmeli`}</dd>
            </div>
            <div>
              <dt>Dil</dt>
              <dd>{fellow ? 'Türkçe' : 'Türkçe ve İngilizce'}</dd>
            </div>
            <div>
              <dt>Gönderim</dt>
              <dd>Bir kez</dd>
            </div>
          </dl>
          <p className="form-sub">Kurallar</p>
          <ul className="track-points">
            <li>
              Test süreli: {cfg.minutes} dakika. Süre, Başla'ya bastığın anda başlar; sayfayı yenilemek süreyi
              sıfırlamaz.
            </li>
            <li>Yapay zekâ araçları ve dış yardım kullanılmaz. Cevapların kendi bilgin ve kendi cümlelerin olmalı.</li>
            <li>Sayfadan ayrılmak (başka bir sekmeye ya da pencereye geçmek) kaydedilir.</li>
            <li>
              Süre bitince cevapların olduğu gibi otomatik gönderilir. Test bir e-posta adresiyle bir kez gönderilir.
            </li>
          </ul>
          <div className="grid2">
            <label>
              Ad Soyad *
              <input name="ad_soyad" required maxLength={80} autoComplete="name" />
            </label>
            <label>
              E-posta adresi (başvurudaki) *
              <input name="e_posta" type="email" required maxLength={120} autoComplete="email" />
            </label>
          </div>
          <input type="checkbox" name="botcheck" className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <Kvkk
            purpose="başvurumun ve bu değerlendirme testinin değerlendirilmesi"
            data="ad soyadın, e-posta adresin, test cevapların ve test sırasındaki etkileşim kayıtları (süre, sayfadan ayrılma, kopyalama ve yapıştırma sayıları)"
          />
          <div className="apply-actions">
            <button className="btn" type="submit">
              Başla
            </button>
            <span className="muted">Süre hemen başlar.</span>
          </div>
        </form>
      </section>
    );

  const left = draft.start + limitMs(track) - now;
  const locked = phase !== 'running';
  const status =
    phase === 'sending' ? (
      <p className="test-status" role="status">
        Gönderiliyor…
      </p>
    ) : phase === 'error' ? (
      <p className="apply-error" role="alert">
        {error}{' '}
        <button type="button" className="linklike" onClick={() => void submit(draft.mode ?? 'manual')}>
          Tekrar dene
        </button>
      </p>
    ) : error ? (
      <p className="apply-error" role="alert">
        {error}
      </p>
    ) : null;

  return (
    <>
      <div className={'test-timer' + (left < 120_000 ? ' low' : '')}>
        <div className="wrap">
          <span className="mono">{cfg.title}</span>
          <b role="timer" aria-label="Kalan süre">
            {clock(left)}
          </b>
          <span className="muted">Sayfadan ayrılmak kaydedilir</span>
        </div>
      </div>
      <section className="apply wrap test">
        {fellow ? (
          <form
            className="apply-form test-form"
            onSubmit={e => {
              e.preventDefault();
              finish();
            }}
          >
            <article className="test-case">
              <h2>{ASSESSMENT.fellow.caseTitle}</h2>
              {ASSESSMENT.fellow.case.map((p, i) => (
                <p key={i}>
                  {p}
                  {i === ASSESSMENT.fellow.trapAfter && (
                    <span className="ref-note" aria-hidden="true">
                      {' ' + ASSESSMENT.fellow.trapNote}
                    </span>
                  )}
                </p>
              ))}
            </article>
            <div className="test-question">
              <p id="test-soru">
                <b>{ASSESSMENT.fellow.question}</b>
              </p>
              <p className="muted">{ASSESSMENT.fellow.hint}</p>
            </div>
            <textarea
              name="cevap"
              aria-labelledby="test-soru"
              rows={14}
              value={draft.answer}
              disabled={locked}
              onChange={onAnswer}
              onPaste={e => onPasted(e.clipboardData.getData('text/plain'))}
              onDrop={e => onPasted(e.dataTransfer.getData('text/plain'))}
            />
            <p className={'test-count' + (words(draft.answer) >= ASSESSMENT.fellow.minWords ? ' ok' : '')}>
              {words(draft.answer)} kelime · en az {ASSESSMENT.fellow.minWords}
            </p>
            {status}
            <div className="apply-actions">
              <button className="btn" type="submit" disabled={locked}>
                Testi gönder
              </button>
            </div>
          </form>
        ) : (
          <Questions
            draft={draft}
            locked={locked}
            confirmEmpty={confirmEmpty}
            status={status}
            onPick={(i, c) => {
              const s = draft.signals;
              if (draft.choices[i] === null) s.qAt[i] = Date.now() - draft.start;
              else if (draft.choices[i] !== c) s.changes++;
              update({ choices: draft.choices.map((x, j) => (j === i ? c : x)) });
            }}
            onFinish={finish}
          />
        )}
      </section>
    </>
  );
}

function Questions({
  draft,
  locked,
  confirmEmpty,
  status,
  onPick,
  onFinish
}: {
  draft: Draft;
  locked: boolean;
  confirmEmpty: boolean;
  status: ReactNode;
  onPick: (i: number, c: Choice) => void;
  onFinish: () => void;
}) {
  const qs = ASSESSMENT.stajyer.questions;
  const empty = draft.choices.filter(c => !c).length;
  return (
    <div className="apply-form test-form">
      <div className="test-questions">
        {qs.map((q, i) => (
          <article className="test-q" key={q.id} id={'soru-' + (i + 1)} lang={q.lang}>
            <span className="mono muted" lang="tr">
              Soru {i + 1} / {qs.length} · {q.lang.toUpperCase()}
            </span>
            <p className="test-q-text">
              {q.text}
              <span className="ref-note" aria-hidden="true">
                {' ' + q.hidden}
              </span>{' '}
              {q.ask}
            </p>
            {q.code && (
              <pre className="test-code">
                <code>{q.code}</code>
              </pre>
            )}
            <div className="test-options" role="radiogroup" aria-label={`Soru ${i + 1} şıkları`}>
              {CHOICES.map(c => (
                <label key={c} className={'test-option' + (draft.choices[i] === c ? ' on' : '')}>
                  <input
                    type="radio"
                    name={q.id}
                    value={c}
                    checked={draft.choices[i] === c}
                    disabled={locked}
                    onChange={() => onPick(i, c)}
                  />
                  <span className="mono">{c.toUpperCase()}</span>
                  <span>{q.options[c]}</span>
                </label>
              ))}
            </div>
          </article>
        ))}
      </div>
      {confirmEmpty && empty > 0 && !locked && (
        <p className="apply-error" role="alert">
          {empty} soru boş. Yine de göndermek için “Testi gönder”e tekrar bas.
        </p>
      )}
      {status}
      <div className="apply-actions">
        <button type="button" className="btn" disabled={locked} onClick={onFinish}>
          Testi gönder
        </button>
        <span className="muted">
          {qs.length - empty} / {qs.length} cevaplandı
        </span>
      </div>
    </div>
  );
}
