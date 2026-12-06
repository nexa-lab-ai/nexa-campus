import { useEffect, useState, type FormEvent } from 'react';
import Logo from '../components/Logo';
import Kvkk from '../components/Kvkk';
import { CONTACT } from '../content/site';
import { KAYIT, type KayitTrack } from '../content/kayit';
import { FORMS_READY, cooldownActive, sendForm } from '../lib/forms';

type Status = 'idle' | 'sending' | 'done' | 'error';

/** Shared by e-mail only, like the tests: keep it out of search engines. */
function useNoindex() {
  useEffect(() => {
    const m = document.createElement('meta');
    m.name = 'robots';
    m.content = 'noindex, nofollow';
    document.head.appendChild(m);
    return () => m.remove();
  }, []);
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

export default function KayitPage({ track }: { track: KayitTrack }) {
  useNoindex();
  return (
    <div className="test-shell">
      <header className="test-top wrap">
        <Logo />
        <span className="mono muted">Katılım formu</span>
      </header>
      {KAYIT.active ? (
        <KayitForm track={track} />
      ) : (
        <section className="wrap notfound">
          <span className="kicker">NEXA · Katılım formu</span>
          <h1>Bu form kapandı.</h1>
          <p className="lead">Bir sorun olduğunu düşünüyorsan {CONTACT.email} adresine yaz.</p>
        </section>
      )}
    </div>
  );
}

function KayitForm({ track }: { track: KayitTrack }) {
  const fellow = track === 'fellow';
  const cfg = KAYIT[track];
  const [join, setJoin] = useState<'' | 'evet' | 'hayir'>('');
  const [group, setGroup] = useState('');
  const [areas, setAreas] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const joining = join === 'evet';

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) || '').trim();
    if (get('botcheck')) return; // honeypot
    if (joining && fellow && !group) return setError('Bir çalışma grubu seç.');
    if (joining && !fellow && !areas.length) return setError('En az bir alan seç.');
    if (cooldownActive()) return setError('Az önce bir form gönderdin. Bir dakika sonra tekrar dene.');
    const fullName = get('ad_soyad');
    const g = KAYIT.fellow.groups.find(x => x.id === group);
    const details = !joining
      ? { 'Katılmama nedeni': get('neden') || '—' }
      : fellow
        ? {
            'Çalışma grubu': g ? `${g.name} · ${g.hours}` : '—',
            'Cuma ve Pazar buluşmaları': get('bulusma'),
            GitHub: get('github'),
            'Kullandığı AI araçları': get('ai') || '—',
            'Yoğun dönemleri (sınav vb.)': get('yogun') || '—',
            'Kural onayı': 'Evet'
          }
        : {
            GitHub: get('github'),
            'Çalışmak istediği alanlar': areas.join(', '),
            'Haftalık ayırabileceği süre': get('saat'),
            'Başlayabileceği tarih': get('baslangic'),
            'Cuma ve Pazar buluşmaları': get('bulusma'),
            'Kullandığı AI araçları': get('ai') || '—',
            'Yoğun dönemleri (sınav vb.)': get('yogun') || '—',
            'Maaşsız gelişim dönemi onayı': 'Evet',
            'Kural onayı': 'Evet'
          };
    setStatus('sending');
    setError('');
    try {
      await sendForm(
        `[KAYIT] ${fellow ? 'Fellow' : 'Stajyer'} — ${fullName}${joining ? '' : ' — katılmıyor'}`,
        get('e_posta'),
        {
          Dönem: KAYIT.term,
          Program: cfg.title,
          'Ad Soyad': fullName,
          'E-posta': get('e_posta'),
          Katılım: joining ? 'Katılıyor' : 'Katılmıyor',
          ...details,
          'Eklemek / sormak istediği': get('ek') || '—',
          'KVKK onayı': 'Evet',
          Gönderim: new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })
        }
      );
      setName(fullName);
      setStatus('done');
      window.scrollTo({ top: 0 });
    } catch {
      setStatus('error');
      setError('Form gönderilemedi. Bağlantını kontrol edip tekrar dene.');
    }
  }

  if (status === 'done')
    return (
      <section className="apply wrap test">
        <div className="apply-done" role="status">
          <span className="apply-check" aria-hidden="true">
            ✓
          </span>
          <h2>{joining ? 'Kaydın bize ulaştı.' : 'Cevabın bize ulaştı.'}</h2>
          <p>
            Teşekkürler{name ? ', ' + name.split(' ')[0] : ''}!{' '}
            {joining
              ? 'İlk ödevlendirmenin bilgileri ve toplantı bağlantısı verdiğin e-posta adresine gelecek. Spam klasörünü de kontrol etmeyi unutma.'
              : 'Kararın için teşekkür ederiz. Yolun açık olsun.'}{' '}
            Bu sayfayı kapatabilirsin.
          </p>
        </div>
      </section>
    );

  const mailFallback = `mailto:${CONTACT.email}?subject=${encodeURIComponent(cfg.title + ' katılım formu')}`;

  return (
    <section className="apply wrap test">
      <header className="apply-head">
        <span className="kicker">NEXA LAB · {cfg.kicker}</span>
        <h1>
          Tebrikler, <span className="grad">aramızdasın.</span>
        </h1>
        <p className="lead">
          {fellow ? "NEXA Lab Fellowship'e" : 'NEXA Stajyer ekibine'} kabul aldın. Yerini almak için bu formu{' '}
          <b>{KAYIT.deadline}</b>'e kadar doldur. Formu doldurmayanların yeri boş sayılır.
        </p>
      </header>

      <form className="apply-form" onSubmit={submit}>
        <p className="form-sub">Bir haftan böyle geçecek</p>
        <dl className="facts-grid">
          {KAYIT.meetings.map(m => (
            <div key={m.day}>
              <dt>{m.day}</dt>
              <dd>
                <b>{m.title}</b> · {m.text}
              </dd>
            </div>
          ))}
        </dl>

        <p className="form-sub">Seni tanıyalım</p>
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

        <fieldset className="radio-row">
          <legend>Programa katılıyor musun? *</legend>
          {(
            [
              ['evet', 'Evet, katılıyorum'],
              ['hayir', 'Hayır, katılamayacağım']
            ] as const
          ).map(([v, t]) => (
            <label key={v} className="radio">
              <input
                type="radio"
                name="katilim"
                value={v}
                required
                checked={join === v}
                onChange={() => {
                  setJoin(v);
                  setError('');
                }}
              />
              {t}
            </label>
          ))}
        </fieldset>

        {join === 'hayir' && (
          <label>
            Kısaca nedenini yazar mısın? (isteğe bağlı)
            <textarea name="neden" maxLength={600} rows={2} />
          </label>
        )}

        {joining && (
          <div className="track-fields" key={track}>
            {fellow ? (
              <fieldset className="programs">
                <legend>Hangi çalışma grubunda olacaksın? *</legend>
                {KAYIT.fellow.groups.map(g => (
                  <label key={g.id} className={'program' + (group === g.id ? ' on' : '')}>
                    <input
                      type="radio"
                      name="grup"
                      value={g.id}
                      checked={group === g.id}
                      onChange={() => {
                        setGroup(g.id);
                        setError('');
                      }}
                    />
                    <span className="mono program-tag">{g.hours}</span>
                    <b>{g.name}</b>
                    <span>{g.text}</span>
                  </label>
                ))}
                <p className="muted" style={{ gridColumn: '1 / -1', margin: 0, fontSize: 14 }}>
                  Ödevlendirme çalışma düzenine göre yapılır: daha çok çalışana daha çok ödev. {KAYIT.fellow.groupNote}
                </p>
              </fieldset>
            ) : (
              <>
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
              </>
            )}

            <div className="grid2">
              <label>
                GitHub kullanıcı adın *
                <input name="github" required maxLength={80} placeholder="ör. github.com/kullanici-adi" />
              </label>
              <Select
                name="bulusma"
                label="Cuma 20.00 ve Pazar 19.00 buluşmalarına katılabilir misin? *"
                options={KAYIT.attend}
              />
            </div>
            <label>
              Hangi yapay zekâ araçlarını kullanıyorsun? (ücretli / ücretsiz)
              <input name="ai" maxLength={200} placeholder="ör. Claude, ChatGPT, Cursor, Copilot" />
            </label>
            <label>
              Bu dönemde yoğun olacağın tarihler (sınav, proje teslimi vb.)
              <input name="yogun" maxLength={200} placeholder="ör. 5–16 Ocak finaller" />
            </label>

            <p className="form-sub">Onay</p>
            {!fellow && (
              <label className="check">
                <input type="checkbox" name="maas" required />
                <span>{KAYIT.stajyer.process} Bunu biliyorum ve kabul ediyorum. *</span>
              </label>
            )}
            <label className="check">
              <input type="checkbox" name="kurallar" required />
              <span>Çalışma kurallarını biliyorum: {KAYIT.rules.join(' ')} *</span>
            </label>
          </div>
        )}

        <label>
          Eklemek veya sormak istediğin bir şey
          <textarea name="ek" maxLength={1000} rows={2} />
        </label>

        <input type="checkbox" name="botcheck" className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <Kvkk
          purpose="programa katılımımın planlanması ve benimle iletişim kurulması"
          data="ad soyadın, e-posta adresin, GitHub kullanıcı adın ve bu formdaki cevapların"
        />

        {error && (
          <p className="apply-error" role="alert">
            {error} {status === 'error' && <a href={mailFallback}>E-postayla gönder →</a>}
          </p>
        )}
        <div className="apply-actions">
          {FORMS_READY ? (
            <button className="btn" type="submit" disabled={status === 'sending'}>
              {status === 'sending' ? 'Gönderiliyor…' : 'Formu gönder'}
            </button>
          ) : (
            <a className="btn" href={mailFallback}>
              E-postayla gönder
            </a>
          )}
          <span className="muted">Form {CONTACT.email} adresine ulaşır.</span>
        </div>
      </form>
    </section>
  );
}
