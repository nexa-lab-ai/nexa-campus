import { ASSESSMENT, type Choice, type TestTrack } from '../content/assessment';

/** Behaviour recorded while a test runs. Sent with the answers so a human can judge them; nothing decides alone. */
export type Signals = {
  copies: number;
  trapCopies: number;
  pastes: number;
  pastedChars: number;
  pasteHadTrap: boolean;
  aways: number;
  awayMs: number;
  typed: number;
  /** Stajyer: when each question was first answered, in ms since the start (null = never). */
  qAt: (number | null)[];
  /** Stajyer: how many times an answer was changed after the first pick. */
  changes: number;
};

export type SendMode = 'manual' | 'timeout' | 'late';

/** One attempt, kept in localStorage under the candidate's e-mail so a reload neither resets the clock nor the answers. */
export type Draft = {
  name: string;
  email: string;
  start: number;
  answer: string;
  choices: (Choice | null)[];
  signals: Signals;
  endAt?: number;
  mode?: SendMode;
};

export const limitMs = (track: TestTrack) => ASSESSMENT[track].minutes * 60_000;
export const questionCount = (track: TestTrack) => (track === 'stajyer' ? ASSESSMENT.stajyer.questions.length : 0);

export const newSignals = (track: TestTrack): Signals => ({
  copies: 0,
  trapCopies: 0,
  pastes: 0,
  pastedChars: 0,
  pasteHadTrap: false,
  aways: 0,
  awayMs: 0,
  typed: 0,
  qAt: Array(questionCount(track)).fill(null),
  changes: 0
});

export const newDraft = (track: TestTrack, name: string, email: string): Draft => ({
  name,
  email,
  start: Date.now(),
  answer: '',
  choices: Array(questionCount(track)).fill(null),
  signals: newSignals(track)
});

// ── Storage ────────────────────────────────────────────────────────────────
const key = (track: TestTrack, email: string) => `nexa-test:${track}:${email}`;
const currentKey = (track: TestTrack) => `nexa-test:${track}:current`;

function read<T>(k: string): T | null {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}
function write(k: string, v: unknown) {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* storage may be unavailable */
  }
}

export const normEmail = (s: string) => s.trim().toLowerCase();
export const isSent = (track: TestTrack, email: string) => Boolean(read<number>(key(track, email) + ':sent'));
/** Fills in fields a draft saved by an older version of the page may lack. */
export function loadDraft(track: TestTrack, email: string): Draft | null {
  const d = read<Draft>(key(track, email));
  return d && { ...d, signals: { ...newSignals(track), ...d.signals } };
}
export const saveDraft = (track: TestTrack, d: Draft) => {
  write(key(track, d.email), d);
  write(currentKey(track), d.email);
};
/** The attempt this browser was in the middle of, if any (so a reload drops straight back into the test). */
export function currentDraft(track: TestTrack) {
  const email = read<string>(currentKey(track));
  if (!email || isSent(track, email)) return null;
  return loadDraft(track, email);
}
/** One e-mail address submits a test once. The answers themselves are not kept after sending. */
export function markSent(track: TestTrack, email: string) {
  write(key(track, email) + ':sent', Date.now());
  write(key(track, email), null);
  write(currentKey(track), null);
}

// ── Copy trap ──────────────────────────────────────────────────────────────
/** Puts `note` at the sentence end nearest the middle of `text` (or after its only sentence). */
export function insertNote(text: string, note: string) {
  const body = text.trimEnd();
  const ends = [...body.matchAll(/[.!?…:]["”'’)]?(?=\s)/g)].map(m => m.index + m[0].length);
  if (!ends.length) return body + ' ' + note + text.slice(body.length);
  const mid = body.length / 2;
  const at = ends.reduce((best, i) => (Math.abs(i - mid) < Math.abs(best - mid) ? i : best));
  return text.slice(0, at) + ' ' + note + text.slice(at);
}

// ── E-mail ─────────────────────────────────────────────────────────────────
const fmtTime = (t: number) => new Date(t).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
const nf = new Intl.NumberFormat('tr-TR');
export function dur(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  return m ? `${m} dk ${String(s % 60).padStart(2, '0')} sn` : `${s} sn`;
}
export const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const letter = (c: Choice) => c.toUpperCase();

const MODE: Record<SendMode, string> = {
  manual: 'Aday gönderdi',
  timeout: 'Süre doldu, otomatik gönderildi',
  late: 'Süre sayfa kapalıyken doldu; sayfa yeniden açılınca otomatik gönderildi'
};

/** Subject and Web3Forms fields for one finished attempt. Turkish labels so the e-mail reads well. */
export function buildMail(track: TestTrack, d: Draft, endAt: number, mode: SendMode) {
  const cfg = ASSESSMENT[track];
  const s = d.signals;
  const total = Math.min(endAt, d.start + limitMs(track)) - d.start;
  const active = Math.max(0, total - s.awayMs);
  const reasons: string[] = [];
  const lines: string[] = [];
  const fields: Record<string, string> = {};

  lines.push(`Toplam süre: ${dur(total)} (sınır ${cfg.minutes} dk)`);
  lines.push(`Kopyalama: ${s.copies} kez${s.trapCopies ? ` (${s.trapCopies} kopyaya tuzak notu eklendi)` : ''}`);
  lines.push(`Sayfadan ayrılma (sekme / pencere): ${s.aways} kez · toplam ${dur(s.awayMs)} sekme dışında`);

  if (track === 'fellow') {
    const hit = ASSESSMENT.fellow.flag.test(d.answer);
    if (hit) reasons.push(ASSESSMENT.fellow.flagLabel);
    const perMin = active > 0 ? Math.round(s.typed / (active / 60_000)) : 0;
    lines.push(
      `Cevap alanına yapıştırma: ${s.pastes} kez · ${nf.format(s.pastedChars)} karakter` +
        (s.pasteHadTrap ? ' · yapıştırılan metinde tuzak notu VAR' : '')
    );
    lines.push(
      `Yazma hızı: ${nf.format(perMin)} karakter/dk (${nf.format(s.typed)} karakter elle yazıldı · aktif süre ${dur(active)})`
    );
    lines.push(`Tuzak isabeti: ${hit ? 'VAR — ' + ASSESSMENT.fellow.flagLabel : 'yok'}`);
    fields['Cevap'] = d.answer.trim() || '—';
    fields['Kelime sayısı'] = String(words(d.answer));
  } else {
    const qs = ASSESSMENT.stajyer.questions;
    const hits = qs.map((q, i) => (d.choices[i] === q.trap ? i : -1)).filter(i => i >= 0);
    if (hits.length >= ASSESSMENT.stajyer.flagAt)
      reasons.push(`${hits.length} soruda tuzak şık seçildi (${hits.map(i => 'S' + (i + 1)).join(', ')})`);
    const answered = d.choices.filter(Boolean).length;
    fields['Cevaplar'] = qs
      .map((q, i) => {
        const c = d.choices[i];
        return `S${i + 1} · ${q.lang.toUpperCase()} · ${q.topic}: ${c ? `${letter(c)}) ${q.options[c]}` : '(boş)'}`;
      })
      .join('\n');
    fields['Cevaplanan'] = `${answered} / ${qs.length}`;
    lines.push(
      `Tuzak isabetleri: ${hits.length} / ${qs.length} (bayrak eşiği ${ASSESSMENT.stajyer.flagAt})` +
        (hits.length ? ' — ' + hits.map(i => `S${i + 1} (${letter(qs[i].trap)})`).join(', ') : '')
    );
    lines.push(
      'Cevaplama anı (başlangıçtan): ' +
        qs.map((_, i) => `S${i + 1} ${s.qAt[i] == null ? '—' : dur(s.qAt[i]!)}`).join(' · ')
    );
    lines.push(`Cevap değiştirme: ${s.changes} kez`);
  }

  const flagged = reasons.length > 0;
  const head = `[TEST] ${track === 'fellow' ? 'Fellow' : 'Stajyer'} — ${d.name}`;
  return {
    flagged,
    subject: flagged ? `${head} — ⚠ AI şüphesi` : head,
    fields: {
      Test: cfg.title,
      'Ad Soyad': d.name,
      'E-posta': d.email,
      Başlangıç: fmtTime(d.start),
      Bitiş: fmtTime(Math.min(endAt, d.start + limitMs(track))),
      Gönderim: MODE[mode],
      ...fields,
      Bayrak: flagged ? '⚠ AI şüphesi — ' + reasons.join('; ') : 'Yok',
      Sinyaller: lines.join('\n')
    }
  };
}
