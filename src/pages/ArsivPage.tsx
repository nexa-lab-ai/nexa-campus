import { useEffect, useState, type FormEvent } from 'react';
import Kvkk from '../components/Kvkk';
import Taahhutname from '../components/Taahhutname';
import { CONTACT } from '../content/site';
import { ARSIV, KAYIT } from '../content/kayit';
import { TRACKS, type Track } from '../content/program';
import { TAAHHUT } from '../content/taahhutname';
import { FORMS_READY, cooldownActive, sendForm } from '../lib/forms';

type Status = 'idle' | 'sending' | 'done' | 'error';

export default function ArsivPage() {
  // #/arsiv/bilgi opens the page at the form.
  useEffect(() => {
    if (location.hash.startsWith('#/arsiv/bilgi'))
      setTimeout(() => document.getElementById('bilgi')?.scrollIntoView({ behavior: 'smooth' }), 60);
  }, []);
  return (
    <section className="apply wrap arsiv">
      <header className="apply-head">
        <span className="kicker">
          {ARSIV.title} · {KAYIT.term}
        </span>
        <h1>
          Formlar ve testler,
          <br />
          <span className="grad">tek yerde.</span>
        </h1>
        <p className="lead">
          Kabul aldıysan önce kişisel bilgi formunu, sonra programının katılım formunu doldur. Son gün:{' '}
          <b>{KAYIT.deadline}</b>.
        </p>
      </header>

      <p className="form-sub">Kabul alanlar için</p>
      <div className="arsiv-grid">
        {ARSIV.steps.map(s => (
          <a key={s.href} className="arsiv-card" href={s.href} style={{ ['--c' as string]: s.color }}>
            <span className="mono arsiv-no">ADIM {s.no}</span>
            <b>{s.title}</b>
            <span>{s.text}</span>
            <span className="arsiv-go">Aç →</span>
          </a>
        ))}
      </div>

      <p className="form-sub">Değerlendirme testleri</p>
      <div className="arsiv-grid two">
        {ARSIV.tests.map(t => (
          <a key={t.href} className="arsiv-card" href={t.href} style={{ ['--c' as string]: 'var(--gold)' }}>
            <span className="mono arsiv-no">TEST</span>
            <b>{t.title}</b>
            <span>{t.text}</span>
            <span className="arsiv-go">Teste git →</span>
          </a>
        ))}
      </div>
      <p className="muted arsiv-note">
        Testler süreli ve bir e-posta adresiyle yalnızca bir kez gönderilir. Başla'ya basmadan önce kuralları oku.
      </p>

      <div id="bilgi" className="arsiv-form">
        <p className="form-sub">Adım 01</p>
        <h2>Kişisel bilgi formu</h2>
        <p className="lead">Kendini tanıt; KVKK aydınlatma metnini ve Gizlilik ve Çalışma Taahhütnamesi'ni onayla.</p>
        <BilgiForm />
      </div>
    </section>
  );
}

function BilgiForm() {
  const [track, setTrack] = useState<Track | ''>('');
  const [status, setStatus] = useState<Status>('idle');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) || '').trim();
    if (get('botcheck')) return; // honeypot
    if (!track) return setError('Programını seç.');
    if (cooldownActive()) return setError('Az önce bir form gönderdin. Bir dakika sonra tekrar dene.');
    const fullName = get('ad_soyad');
    setStatus('sending');
    setError('');
    try {
      await sendForm(`[BİLGİ] ${track === 'fellow' ? 'Fellow' : 'Stajyer'} — ${fullName}`, get('e_posta'), {
        Dönem: KAYIT.term,
        Program: TRACKS[track].title,
        'Ad Soyad': fullName,
        'E-posta': get('e_posta'),
        'Telefon no': get('telefon'),
        Okul: get('okul'),
        Bölüm: get('bolum'),
        Sınıf: get('sinif'),
        GitHub: get('github') || '—',
        LinkedIn: get('linkedin') || '—',
        'Kendini tanıtıyor': get('tanitim'),
        Taahhütname: `Onaylandı · ${TAAHHUT.title} (sürüm ${TAAHHUT.version}) · ${new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })}`,
        'KVKK onayı': 'Evet'
      });
      setName(fullName);
      setStatus('done');
      document.getElementById('bilgi')?.scrollIntoView({ behavior: 'smooth' });
    } catch {
      setStatus('error');
      setError('Form gönderilemedi. Bağlantını kontrol edip tekrar dene.');
    }
  }

  if (status === 'done')
    return (
      <div className="apply-done" role="status">
        <span className="apply-check" aria-hidden="true">
          ✓
        </span>
        <h2>Bilgilerin bize ulaştı.</h2>
        <p>
          Teşekkürler{name ? ', ' + name.split(' ')[0] : ''}! Sıradaki adım katılım formu:{' '}
          <a href={track === 'stajyer' ? '#/kayit/stajyer' : '#/kayit/fellow'}>
            {track === 'stajyer' ? 'Stajyer' : 'Fellow'} katılım formunu aç →
          </a>
        </p>
      </div>
    );

  const mailFallback = `mailto:${CONTACT.email}?subject=${encodeURIComponent('Kişisel bilgi formu')}`;

  return (
    <form className="apply-form" onSubmit={submit}>
      <fieldset className="programs">
        <legend>Hangi programa kabul aldın? *</legend>
        {(['fellow', 'stajyer'] as Track[]).map(id => {
          const t = TRACKS[id];
          return (
            <label key={id} className={'program' + (track === id ? ' on' : '')} style={{ ['--c' as string]: t.color }}>
              <input
                type="radio"
                name="program"
                value={id}
                checked={track === id}
                onChange={() => {
                  setTrack(id);
                  setError('');
                }}
              />
              <span className="mono program-tag">{t.tag}</span>
              <b>{t.title}</b>
            </label>
          );
        })}
      </fieldset>

      <p className="form-sub">İletişim</p>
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
      <label>
        Telefon numarası *
        <input
          name="telefon"
          type="tel"
          required
          maxLength={24}
          autoComplete="tel"
          pattern="[0-9+()\s\-]{10,24}"
          placeholder="05xx xxx xx xx"
        />
      </label>

      <p className="form-sub">Okul</p>
      <div className="grid3">
        <label>
          Okul *
          <input name="okul" required maxLength={100} placeholder="ör. Yeditepe Üniversitesi" />
        </label>
        <label>
          Bölüm *
          <input name="bolum" required maxLength={100} placeholder="ör. Bilgisayar Mühendisliği" />
        </label>
        <label>
          Sınıf *
          <select name="sinif" required defaultValue="">
            <option value="" disabled>
              Seç
            </option>
            {ARSIV.classes.map(c => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>

      <p className="form-sub">Seni tanıyalım</p>
      <div className="grid2">
        <label>
          GitHub
          <input name="github" maxLength={160} placeholder="github.com/…" />
        </label>
        <label>
          LinkedIn
          <input name="linkedin" maxLength={160} placeholder="linkedin.com/in/…" />
        </label>
      </div>
      <label>
        Kendini tanıt *
        <textarea
          name="tanitim"
          required
          minLength={60}
          maxLength={1500}
          rows={5}
          placeholder="Kimsin, neyle uğraşıyorsun, neleri iyi yaparsın, bu dönemde ne öğrenmek istiyorsun?"
        />
      </label>

      <input type="checkbox" name="botcheck" className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <Taahhutname />
      <Kvkk
        purpose="programa kaydımın yapılması ve benimle iletişim kurulması"
        data="ad soyadın, e-posta adresin, telefon numaran, okul, bölüm ve sınıf bilgin, profil linklerin ve kendini tanıttığın metin"
      />

      {error && (
        <p className="apply-error" role="alert">
          {error} {status === 'error' && <a href={mailFallback}>E-postayla gönder →</a>}
        </p>
      )}
      <div className="apply-actions">
        {FORMS_READY ? (
          <button className="btn" type="submit" disabled={status === 'sending'}>
            {status === 'sending' ? 'Gönderiliyor…' : 'Bilgilerimi gönder'}
          </button>
        ) : (
          <a className="btn" href={mailFallback}>
            E-postayla gönder
          </a>
        )}
        <span className="muted">Form {CONTACT.email} adresine ulaşır.</span>
      </div>
    </form>
  );
}
