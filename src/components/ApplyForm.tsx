import { useState, type FormEvent } from 'react';
import { CONTACT } from '../content/site';
import { PROGRAM } from '../content/program';
import { FORMS_READY, cooldownActive, sendForm } from '../lib/forms';
import Kvkk from './Kvkk';
import ProgramInfo from './ProgramInfo';

type Program = 'stajyer' | 'fellow';
type Status = 'idle' | 'sending' | 'done' | 'error';

const PROGRAMS: { id: Program; title: string; text: string; color: string }[] = [
  {
    id: 'fellow',
    title: 'NEXA Lab Fellowship',
    text: '3 aylık program: gerçek görevler, haftalık sunum, mentorluk. Başarılı olanlar ekibe katılır.',
    color: '#9d8cff'
  },
  {
    id: 'stajyer',
    title: 'NEXA Stajyer',
    text: 'Deneyimliysen doğrudan müşteri projelerinde stajyer olarak çalışmak için başvur.',
    color: '#38d9c0'
  }
];
const AREAS = ['Frontend', 'Backend', 'Mobil', 'AI & veri', 'Otomasyon', 'Tasarım / UI', 'Araştırma', 'İçerik & video'];
const HOURS = ['10–15 saat', '15–20 saat', '20–24 saat'];
const COMMIT = ['Evet, ayırabilirim', 'Sınav haftalarında zorlanabilirim', 'Hayır'];

export default function ApplyForm({
  initial = 'fellow',
  onClose,
  showInfo = true
}: {
  initial?: Program;
  onClose?: () => void;
  showInfo?: boolean;
}) {
  const [program, setProgram] = useState<Program>(initial);
  const [areas, setAreas] = useState<string[]>([]);
  const [paidAi, setPaidAi] = useState<'' | 'evet' | 'hayir'>('');
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const label = program === 'fellow' ? 'NEXA Lab Fellowship' : 'NEXA Stajyer';

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const get = (k: string) => String(fd.get(k) || '').trim();
    if (get('botcheck')) return; // honeypot
    if (!areas.length) return setError('Kendini rahat hissettiğin en az bir alan seç.');
    if (!get('cv') && !get('onyazi')) return setError('Kısa bir CV linki ya da ön yazı ekle (ikisinden biri yeterli).');
    if (cooldownActive()) return setError('Az önce bir başvuru gönderdin. Bir dakika sonra tekrar dene.');
    const name = get('ad_soyad');
    setStatus('sending');
    setError('');
    try {
      await sendForm(`${PROGRAM.title} · ${label} başvurusu — ${name}`, get('e_posta'), {
        Dönem: PROGRAM.title,
        Program: label,
        'Ad Soyad': name,
        'E-posta': get('e_posta'),
        LinkedIn: get('linkedin'),
        'Okul / bölüm / sınıf': get('okul'),
        'GitHub / portfolyo': get('github'),
        'CV linki': get('cv'),
        'Ön yazı': get('onyazi'),
        'Şu an neyle uğraşıyor': get('ugras'),
        'Rahat hissettiği alanlar': areas.join(', ') + (get('alan_not') ? ' — ' + get('alan_not') : ''),
        'Ücretli AI aracı': paidAi === 'evet' ? 'Evet: ' + get('ai_araclar') : 'Hayır',
        'Neden NEXA Lab': get('neden'),
        '3 ay sonra / bitirebilir mi': get('uc_ay'),
        'Haftada en az 10 saat': get('taahhut'),
        'Haftalık ayırabileceği süre': get('saat'),
        'Eklemek / sormak istediği': get('ek'),
        'Nereden duydu': get('kaynak'),
        'KVKK onayı': 'Evet'
      });
      form.reset();
      setAreas([]);
      setPaidAi('');
      setStatus('done');
      form.closest('.modal')?.scrollTo({ top: 0 });
    } catch {
      setStatus('error');
      setError('Başvuru gönderilemedi. Bağlantını kontrol edip tekrar dene ya da e-postayla başvur.');
    }
  }

  const mailFallback = `mailto:${CONTACT.email}?subject=${encodeURIComponent(label + ' başvurusu')}`;

  if (status === 'done')
    return (
      <div className="apply-done" role="status">
        <span className="apply-check" aria-hidden="true">
          ✓
        </span>
        <h2>Başvurun bize ulaştı.</h2>
        <p>Teşekkürler! Sonuçları verdiğin e-posta adresine göndereceğiz; spam klasörünü de kontrol etmeyi unutma.</p>
        <div className="cta">
          <a className="btn" href="#/lab" onClick={onClose}>
            Kampüsü gez →
          </a>
          {onClose && (
            <button type="button" className="btn ghost" onClick={onClose}>
              Kapat
            </button>
          )}
        </div>
      </div>
    );

  return (
    <form className="apply-form" onSubmit={submit}>
      {showInfo && <ProgramInfo />}

      <fieldset className="programs">
        <legend>Program *</legend>
        {PROGRAMS.map(p => (
          <label
            key={p.id}
            className={'program' + (program === p.id ? ' on' : '')}
            style={{ ['--c' as string]: p.color }}
          >
            <input
              type="radio"
              name="program"
              value={p.id}
              checked={program === p.id}
              onChange={() => setProgram(p.id)}
            />
            <b>{p.title}</b>
            <span>{p.text}</span>
          </label>
        ))}
      </fieldset>

      <p className="form-sub">Seni tanıyalım</p>
      <div className="grid2">
        <label>
          Ad Soyad *
          <input name="ad_soyad" required maxLength={80} autoComplete="name" />
        </label>
        <label>
          E-posta adresi *
          <input name="e_posta" type="email" required maxLength={120} autoComplete="email" />
        </label>
      </div>
      <label>
        Okul, bölüm ve sınıf *
        <input
          name="okul"
          required
          maxLength={120}
          placeholder="ör. Yeditepe Üniversitesi · Bilgisayar Müh. · 2. sınıf"
        />
      </label>
      <div className="grid2">
        <label>
          LinkedIn profil linkin *
          <input name="linkedin" required maxLength={160} placeholder="linkedin.com/in/…" />
        </label>
        <label>
          GitHub veya portfolyo linkin *
          <input name="github" required maxLength={160} placeholder="github.com/… ya da kişisel siten" />
        </label>
      </div>

      <p className="form-sub">Kısa CV veya ön yazı (en az biri)</p>
      <label>
        CV linki
        <input
          name="cv"
          maxLength={300}
          placeholder="Google Drive / PDF linki — 'bağlantıya sahip herkes görüntüleyebilir' olsun"
        />
      </label>
      <label>
        Ön yazı (cover letter)
        <textarea
          name="onyazi"
          maxLength={1500}
          rows={5}
          placeholder="Birkaç paragraf yeterli: kimsin, neler yaptın, NEXA'ya ne katmak istersin?"
        />
      </label>

      <p className="form-sub">Deneyimin</p>
      <label>
        Şu an neyle uğraşıyorsun? Yaptığın projeler, öğrendiğin konular… *
        <textarea name="ugras" required maxLength={1200} rows={4} />
      </label>
      <fieldset className="interests">
        <legend>Hangi alanlarda kendini daha rahat hissediyorsun? *</legend>
        {AREAS.map(a => {
          const on = areas.includes(a);
          return (
            <button
              key={a}
              type="button"
              aria-pressed={on}
              className={on ? 'on' : ''}
              onClick={() => setAreas(s => (on ? s.filter(x => x !== a) : [...s, a]))}
            >
              {a}
            </button>
          );
        })}
      </fieldset>
      <label>
        Eklemek istediğin (dil, framework, araç…)
        <input name="alan_not" maxLength={200} placeholder="ör. Python, React, Swift, n8n" />
      </label>
      <fieldset className="radio-row">
        <legend>
          Daha önce ücretli bir yapay zekâ aracı (ChatGPT Plus, Claude Pro, Cursor, Copilot vb.) kullandın mı? *
        </legend>
        {[
          ['evet', 'Evet'],
          ['hayir', 'Hayır']
        ].map(([v, t]) => (
          <label key={v} className="radio">
            <input
              type="radio"
              name="paid_ai"
              value={v}
              required
              checked={paidAi === v}
              onChange={() => setPaidAi(v as 'evet' | 'hayir')}
            />
            {t}
          </label>
        ))}
      </fieldset>
      {paidAi === 'evet' && (
        <label>
          Hangileri? *
          <input name="ai_araclar" required maxLength={200} placeholder="ör. Claude Pro, Cursor" />
        </label>
      )}

      <p className="form-sub">Motivasyon</p>
      <label>
        Neden NEXA Lab'e katılmak istiyorsun? *
        <textarea name="neden" required maxLength={1200} rows={4} />
      </label>
      <label>
        Bu 3 ayın sonunda kendini nerede görüyorsun, elenmeden bitirebileceğini düşünüyor musun? *
        <textarea name="uc_ay" required maxLength={1000} rows={3} />
      </label>

      <p className="form-sub">Zaman</p>
      <div className="grid2">
        <label>
          Sınav haftaları dahil, 3 ay boyunca haftada en az 10 saat ayırabilir misin? *
          <select name="taahhut" required defaultValue="">
            <option value="" disabled>
              Seç
            </option>
            {COMMIT.map(c => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Haftada genelde ne kadar ayırabilirsin? *
          <select name="saat" required defaultValue="">
            <option value="" disabled>
              Seç
            </option>
            {HOURS.map(h => (
              <option key={h}>{h}</option>
            ))}
          </select>
        </label>
      </div>

      <label>
        Eklemek veya sormak istediğin bir şey
        <textarea name="ek" maxLength={1000} rows={3} />
      </label>
      <label>
        Bizi nereden duydun?
        <input name="kaynak" maxLength={120} />
      </label>

      <input type="checkbox" name="botcheck" className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <Kvkk purpose="başvurumun değerlendirilmesi ve benimle iletişim kurulması" />

      {error && (
        <p className="apply-error" role="alert">
          {error} {status === 'error' && <a href={mailFallback}>E-postayla başvur →</a>}
        </p>
      )}
      <div className="apply-actions">
        {FORMS_READY ? (
          <button className="btn" type="submit" disabled={status === 'sending'}>
            {status === 'sending' ? 'Gönderiliyor…' : 'Başvurumu gönder'}
          </button>
        ) : (
          <a className="btn" href={mailFallback}>
            E-postayla başvur
          </a>
        )}
        <span className="muted">Başvurular {CONTACT.email} adresine ulaşır.</span>
      </div>
    </form>
  );
}
