import { useEffect, useState, type FormEvent } from 'react';
import Kvkk from '../components/Kvkk';
import Taahhutname from '../components/Taahhutname';
import { CONTACT } from '../content/site';
import { ARSIV, KAYIT, type ArsivSection, type Role } from '../content/kayit';
import { TAAHHUT } from '../content/taahhutname';
import { FORMS_READY, cooldownActive, sendForm } from '../lib/forms';

type Status = 'idle' | 'sending' | 'done' | 'error';

/**
 * #/arsiv shows the chooser; #/arsiv/kayit, /basvuru and /sinav open a section.
 * Old links from the acceptance e-mails (#/arsiv/bilgi, #/kayit/fellow, #/kayit/stajyer) open the kayıt form.
 */
function sectionFromHash(): ArsivSection | null {
  const [seg, sub = ''] = location.hash.slice(2).split(/[/?]/);
  if (seg === 'kayit' || sub === 'bilgi') return 'kayit';
  return sub === 'kayit' || sub === 'basvuru' || sub === 'sinav' ? sub : null;
}

export default function ArsivPage() {
  const section = sectionFromHash();
  useEffect(() => {
    if (section) setTimeout(() => document.getElementById('arsiv-bolum')?.scrollIntoView({ behavior: 'smooth' }), 60);
  }, [section]);
  return (
    <section className="apply wrap arsiv">
      <header className="apply-head">
        <span className="kicker">
          {ARSIV.title} · {KAYIT.term}
        </span>
        <h1>
          Ne yapmak
          <br />
          <span className="grad">istiyorsun?</span>
        </h1>
        <p className="lead">Kayıt, başvuru ya da sınav: birini seç, ilgili form açılsın.</p>
      </header>

      <nav className="arsiv-grid arsiv-choices" aria-label="Arşiv bölümleri">
        {ARSIV.choices.map(c => (
          <a
            key={c.id}
            href={'#/arsiv/' + c.id}
            className={'arsiv-card choice' + (section === c.id ? ' on' : '')}
            aria-current={section === c.id ? 'page' : undefined}
            style={{ ['--c' as string]: c.color }}
          >
            <b>{c.title}</b>
            <span>{c.text}</span>
            <span className="arsiv-go">{section === c.id ? 'Açık ↓' : 'Seç →'}</span>
          </a>
        ))}
      </nav>

      <div id="arsiv-bolum" className="arsiv-section">
        {section === 'kayit' &&
          (KAYIT.active ? (
            <div className="arsiv-form">
              <p className="form-sub">Kayıt · kabul alanlar için</p>
              <h2>Kayıt formu</h2>
              <p className="lead">
                Bilgilerini yaz, kendini tanıt, rolünü işaretle; KVKK ve Taahhütname'yi onayla. Son gün:{' '}
                <b>{KAYIT.deadline}</b>. Formu doldurmayanların yeri boş sayılır.
              </p>
              <KayitForm />
            </div>
          ) : (
            <p className="lead">Kayıt formu bu dönem için kapandı. Bir sorun varsa {CONTACT.email} adresine yaz.</p>
          ))}

        {section === 'basvuru' && (
          <>
            <p className="form-sub">Başvuru</p>
            <div className="arsiv-grid two">
              {ARSIV.apply.map(a => (
                <a key={a.href} className="arsiv-card" href={a.href} style={{ ['--c' as string]: a.color }}>
                  <span className="mono arsiv-no">BAŞVURU</span>
                  <b>{a.title}</b>
                  <span>{a.text}</span>
                  <span className="arsiv-go">Başvur →</span>
                </a>
              ))}
            </div>
            <p className="muted arsiv-note">Başvurusu uygun bulunanlara değerlendirme testi e-postayla gönderilir.</p>
          </>
        )}

        {section === 'sinav' && (
          <>
            <p className="form-sub">Sınav · değerlendirme testleri</p>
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
          </>
        )}
      </div>
    </section>
  );
}

function Select({ name, label, options }: { name: string; label: string; options: string[] }) {
  return (
    <label>
      {label}
      <select name={name} required defaultValue="">
        <option value="" disabled>
          Seç
        </option>
        {options.map(o => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

function KayitForm() {
  const [role, setRole] = useState<Role | ''>('');
  const [areas, setAreas] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const stajyer = role === 'stajyer';
  const roleInfo = KAYIT.roles.find(r => r.id === role);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) || '').trim();
    if (get('botcheck')) return; // honeypot
    if (!roleInfo) return setError('Kabul olan başvuru rolünü işaretle.');
    if (stajyer && !areas.length) return setError('Çalışmak istediğin en az bir alan seç.');
    if (cooldownActive()) return setError('Az önce bir form gönderdin. Bir dakika sonra tekrar dene.');
    const fullName = get('ad_soyad');
    setStatus('sending');
    setError('');
    try {
      await sendForm(`[KAYIT] ${roleInfo.title} — ${fullName}`, get('e_posta'), {
        Dönem: KAYIT.term,
        Rol: `${roleInfo.title} · ${roleInfo.tag}`,
        'Ad Soyad': fullName,
        'E-posta': get('e_posta'),
        'Telefon no': get('telefon'),
        Okul: get('okul'),
        Bölüm: get('bolum'),
        Sınıf: get('sinif'),
        GitHub: get('github'),
        LinkedIn: get('linkedin') || '—',
        'Kendini tanıtıyor': get('tanitim'),
        'Cuma ve Pazar buluşmaları': get('bulusma'),
        'Kullandığı AI araçları': get('ai') || '—',
        'Yoğun dönemleri (sınav vb.)': get('yogun') || '—',
        ...(stajyer
          ? {
              'Çalışmak istediği alanlar': areas.join(', '),
              'Haftalık ayırabileceği süre': get('saat'),
              'Başlayabileceği tarih': get('baslangic'),
              'Maaşsız gelişim dönemi onayı': 'Evet'
            }
          : {}),
        'Eklemek / sormak istediği': get('ek') || '—',
        'Kural onayı': 'Evet',
        Taahhütname: `Onaylandı · ${TAAHHUT.title} (sürüm ${TAAHHUT.version}) · ${new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })}`,
        'KVKK onayı': 'Evet'
      });
      setName(fullName);
      setStatus('done');
      document.getElementById('arsiv-bolum')?.scrollIntoView({ behavior: 'smooth' });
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
        <h2>Kaydın bize ulaştı.</h2>
        <p>
          Teşekkürler{name ? ', ' + name.split(' ')[0] : ''}! {roleInfo?.title} olarak kaydını aldık. İlk
          ödevlendirmenin bilgileri ve toplantı bağlantısı e-postana gelecek; spam klasörünü de kontrol et.
        </p>
      </div>
    );

  const mailFallback = `mailto:${CONTACT.email}?subject=${encodeURIComponent('Kayıt formu')}`;

  return (
    <form className="apply-form" onSubmit={submit}>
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
        <Select name="sinif" label="Sınıf *" options={KAYIT.classes} />
      </div>

      <p className="form-sub">Seni tanıyalım</p>
      <div className="grid2">
        <label>
          GitHub kullanıcı adın *
          <input name="github" required maxLength={160} placeholder="github.com/…" />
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
      <label>
        Hangi yapay zekâ araçlarını kullanıyorsun? (ücretli / ücretsiz)
        <input name="ai" maxLength={200} placeholder="ör. Claude, ChatGPT, Cursor, Copilot" />
      </label>

      <p className="form-sub">Çalışma düzeni</p>
      <div className="grid2">
        <Select
          name="bulusma"
          label="Cuma 20.00 ödevlendirme ve Pazar 19.00 sunum buluşmalarına katılabilir misin? *"
          options={KAYIT.attend}
        />
        <label>
          Bu dönemde yoğun olacağın tarihler (sınav, proje teslimi vb.)
          <input name="yogun" maxLength={200} placeholder="ör. 5–16 Ocak finaller" />
        </label>
      </div>
      <label>
        Eklemek veya sormak istediğin bir şey
        <textarea name="ek" maxLength={1000} rows={2} />
      </label>

      <fieldset className="programs roles">
        <legend>Kabul olan başvuru rolün *</legend>
        {KAYIT.roles.map(r => (
          <label key={r.id} className={'program' + (role === r.id ? ' on' : '')} style={{ ['--c' as string]: r.color }}>
            <input
              type="radio"
              name="rol"
              value={r.id}
              checked={role === r.id}
              onChange={() => {
                setRole(r.id);
                setError('');
              }}
            />
            <span className="mono program-tag">{r.tag}</span>
            <b>{r.title}</b>
            <span>{r.text}</span>
          </label>
        ))}
        <p className="muted roles-note">{KAYIT.fellowNote}</p>
      </fieldset>

      {stajyer && (
        <div className="track-fields" key="stajyer">
          <fieldset className="interests">
            <legend>Hangi alanlarda çalışmak istiyorsun? *</legend>
            {KAYIT.areas.map(a => {
              const on = areas.includes(a);
              return (
                <button
                  key={a}
                  type="button"
                  aria-pressed={on}
                  className={on ? 'on' : ''}
                  onClick={() => {
                    setAreas(s => (on ? s.filter(x => x !== a) : [...s, a]));
                    setError('');
                  }}
                >
                  {a}
                </button>
              );
            })}
          </fieldset>
          <div className="grid2">
            <Select name="saat" label="Haftada ne kadar ayırabilirsin? *" options={KAYIT.stajyer.hours} />
            <label>
              Ne zaman başlayabilirsin? *
              <input name="baslangic" required maxLength={80} placeholder="ör. hemen, Ocak başı" />
            </label>
          </div>
          <label className="check">
            <input type="checkbox" name="maas" required />
            <span>{KAYIT.stajyer.process} Bunu biliyorum ve kabul ediyorum. *</span>
          </label>
        </div>
      )}

      <label className="check">
        <input type="checkbox" name="kurallar" required />
        <span>Çalışma kurallarını biliyorum: {KAYIT.rules.join(' ')} *</span>
      </label>

      <input type="checkbox" name="botcheck" className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <Taahhutname />
      <Kvkk
        purpose="programa kaydımın yapılması ve benimle iletişim kurulması"
        data="ad soyadın, e-posta adresin, telefon numaran, okul, bölüm ve sınıf bilgin, profil linklerin, rolün ve bu formdaki cevapların"
      />

      {error && (
        <p className="apply-error" role="alert">
          {error} {status === 'error' && <a href={mailFallback}>E-postayla gönder →</a>}
        </p>
      )}
      <div className="apply-actions">
        {FORMS_READY ? (
          <button className="btn" type="submit" disabled={status === 'sending'}>
            {status === 'sending' ? 'Gönderiliyor…' : 'Kaydımı gönder'}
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
