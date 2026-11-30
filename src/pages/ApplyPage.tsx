import { useState, type FormEvent } from 'react';
import { APPLY, CONTACT } from '../content/site';

type Program = 'stajyer' | 'fellow';
type Status = 'idle' | 'sending' | 'done' | 'error';

const PROGRAMS: { id: Program; title: string; text: string; color: string }[] = [
  {
    id: 'stajyer',
    title: 'NEXA Stajyer',
    text: 'Gerçek müşteri projelerinde ekiple birlikte üret. Haftalık görevler, haftalık sunum.',
    color: '#38d9c0'
  },
  {
    id: 'fellow',
    title: 'NEXA Fellow',
    text: 'Mentorla eşleş, ilk haftanda ortamını kur, kendi projeni NEXA LAB içinde büyüt.',
    color: '#9d8cff'
  }
];
const INTERESTS = ['Yazılım', 'Tasarım', 'AI & araştırma', 'İçerik & video', 'Büyüme & operasyon'];
const HOURS = ['5–10 saat', '10–20 saat', '20+ saat'];
const COOLDOWN_MS = 60_000;
const LAST_KEY = 'nexa-apply-last';

function programFromHash(): Program {
  return location.hash.includes('fellow') ? 'fellow' : 'stajyer';
}

export default function ApplyPage() {
  const [program, setProgram] = useState<Program>(programFromHash);
  const [interests, setInterests] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const [showKvkk, setShowKvkk] = useState(false);
  const ready = Boolean(APPLY.accessKey);
  const label = program === 'fellow' ? 'NEXA Fellow' : 'NEXA Stajyer';

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    if (fd.get('botcheck')) return; // honeypot: bots fill hidden fields
    if (!interests.length) {
      setError('En az bir ilgi alanı seç.');
      return;
    }
    let last = 0;
    try {
      last = Number(localStorage.getItem(LAST_KEY) || 0);
    } catch {
      /* storage may be unavailable */
    }
    if (Date.now() - last < COOLDOWN_MS) {
      setError('Az önce bir başvuru gönderdin. Bir dakika sonra tekrar dene.');
      return;
    }
    const name = String(fd.get('ad_soyad') || '').trim();
    const payload = {
      access_key: APPLY.accessKey,
      subject: `${label} başvurusu — ${name}`,
      from_name: 'NEXA Campus',
      replyto: String(fd.get('e_posta') || ''),
      Program: label,
      'Ad Soyad': name,
      'E-posta': fd.get('e_posta'),
      'Okul / bölüm / sınıf': fd.get('okul'),
      'İlgi alanları': interests.join(', '),
      GitHub: fd.get('github'),
      LinkedIn: fd.get('linkedin'),
      Portföy: fd.get('portfolyo'),
      'Neden NEXA?': fd.get('neden'),
      'Haftalık zaman': fd.get('saat'),
      'Nereden duydun?': fd.get('kaynak'),
      'KVKK onayı': 'Evet',
      botcheck: ''
    };
    setStatus('sending');
    setError('');
    try {
      const res = await fetch(APPLY.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = (await res.json().catch(() => ({}))) as { success?: boolean; message?: string };
      if (!res.ok || !json.success) throw new Error(json.message || 'Gönderilemedi');
      try {
        localStorage.setItem(LAST_KEY, String(Date.now()));
      } catch {
        /* ignore */
      }
      form.reset();
      setInterests([]);
      setStatus('done');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setStatus('error');
      setError('Başvuru gönderilemedi. Bağlantını kontrol edip tekrar dene ya da e-postayla başvur.');
    }
  }

  const mailFallback = `mailto:${CONTACT.email}?subject=${encodeURIComponent(label + ' başvurusu')}&body=${encodeURIComponent(
    'Ad Soyad:\nOkul / bölüm / sınıf:\nİlgi alanları:\nGitHub / LinkedIn / portföy:\nNeden NEXA?:\nHaftalık ayırabileceğim zaman:\n'
  )}`;

  return (
    <section className="apply wrap">
      <header className="apply-head">
        <span className="kicker">Başvuru · NEXA Stajyer & Fellow</span>
        <h1>
          Kampüste bir masa
          <br />
          <span className="grad">seni bekliyor.</span>
        </h1>
        <p className="lead">
          Formu doldur, başvurun doğrudan ekibe ulaşsın. Birkaç gün içinde verdiğin e-postadan dönüş yapıyoruz.
        </p>
      </header>

      {status === 'done' ? (
        <div className="apply-done" role="status">
          <span className="apply-check" aria-hidden="true">
            ✓
          </span>
          <h2>Başvurun bize ulaştı.</h2>
          <p>Teşekkürler! Değerlendirip birkaç gün içinde e-postayla dönüyoruz. Bu arada kampüsü gezebilirsin.</p>
          <div className="cta">
            <a className="btn" href="#/lab">
              Kampüsü gez →
            </a>
            <button type="button" className="btn ghost" onClick={() => setStatus('idle')}>
              Yeni başvuru
            </button>
          </div>
        </div>
      ) : (
        <form className="apply-form" onSubmit={submit} noValidate={false}>
          <fieldset className="programs">
            <legend>Program</legend>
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

          <div className="grid2">
            <label>
              Ad Soyad *
              <input name="ad_soyad" required maxLength={80} autoComplete="name" />
            </label>
            <label>
              E-posta *
              <input name="e_posta" type="email" required maxLength={120} autoComplete="email" />
            </label>
          </div>
          <label>
            Okul, bölüm, sınıf *
            <input
              name="okul"
              required
              maxLength={120}
              placeholder="ör. Yeditepe Üniversitesi · Bilgisayar Müh. · 2. sınıf"
            />
          </label>

          <fieldset className="interests">
            <legend>İlgi alanların * (birden fazla seçebilirsin)</legend>
            {INTERESTS.map(i => {
              const on = interests.includes(i);
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={on}
                  className={on ? 'on' : ''}
                  onClick={() => setInterests(s => (on ? s.filter(x => x !== i) : [...s, i]))}
                >
                  {i}
                </button>
              );
            })}
          </fieldset>

          <div className="grid3">
            <label>
              GitHub
              <input name="github" maxLength={160} placeholder="github.com/…" />
            </label>
            <label>
              LinkedIn
              <input name="linkedin" maxLength={160} placeholder="linkedin.com/in/…" />
            </label>
            <label>
              Portföy / kişisel site
              <input name="portfolyo" maxLength={160} placeholder="https://…" />
            </label>
          </div>

          <label>
            Neden NEXA? *
            <textarea
              name="neden"
              required
              maxLength={800}
              rows={5}
              placeholder="Ne yapmak istiyorsun, şimdiye kadar ne yaptın? Kısa ve net yeterli."
            />
          </label>

          <div className="grid2">
            <label>
              Haftada ayırabileceğin zaman *
              <select name="saat" required defaultValue="">
                <option value="" disabled>
                  Seç
                </option>
                {HOURS.map(h => (
                  <option key={h}>{h}</option>
                ))}
              </select>
            </label>
            <label>
              Bizi nereden duydun?
              <input name="kaynak" maxLength={120} />
            </label>
          </div>

          {/* honeypot */}
          <input type="checkbox" name="botcheck" className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />

          <div className="kvkk">
            <label className="check">
              <input type="checkbox" name="kvkk" required />
              <span>
                Kişisel verilerimin başvurumun değerlendirilmesi ve benimle iletişim kurulması amacıyla işlenmesini ve
                bu amaçla form iletim hizmeti aracılığıyla NEXA'ya iletilmesini kabul ediyorum. *{' '}
                <button
                  type="button"
                  className="linklike"
                  onClick={() => setShowKvkk(v => !v)}
                  aria-expanded={showKvkk}
                >
                  Aydınlatma metni
                </button>
              </span>
            </label>
            {showKvkk && (
              <div className="kvkk-text">
                <p>
                  <b>Veri sorumlusu:</b> NEXA ({CONTACT.email}).
                </p>
                <p>
                  <b>İşlenen veriler:</b> bu formda verdiğin ad soyad, e-posta, okul bilgisi, bağlantılar ve yanıtlar.
                </p>
                <p>
                  <b>Amaç:</b> başvurunun değerlendirilmesi ve sana dönüş yapılması. Başka bir amaçla kullanılmaz,
                  üçüncü kişilerle paylaşılmaz.
                </p>
                <p>
                  <b>Aktarım:</b> form, yurt dışında bulunan bir form iletim hizmeti (Web3Forms) üzerinden NEXA'nın
                  e-posta adresine iletilir.
                </p>
                <p>
                  <b>Saklama:</b> değerlendirme bittikten sonra en fazla 6 ay saklanır, sonra silinir. Kabul edilirsen
                  sitede profilinin yayınlanması için ayrıca onayın istenir.
                </p>
                <p>
                  <b>Hakların:</b> verilerine erişmek, düzeltilmesini ya da silinmesini istemek için {CONTACT.email}{' '}
                  adresine yazabilirsin.
                </p>
              </div>
            )}
          </div>

          {error && (
            <p className="apply-error" role="alert">
              {error} {status === 'error' && <a href={mailFallback}>E-postayla başvur →</a>}
            </p>
          )}

          <div className="apply-actions">
            {ready ? (
              <button className="btn" type="submit" disabled={status === 'sending'}>
                {status === 'sending' ? 'Gönderiliyor…' : `${label} başvurusunu gönder`}
              </button>
            ) : (
              <a className="btn" href={mailFallback}>
                E-postayla başvur
              </a>
            )}
            <span className="muted">Başvurular {CONTACT.email} adresine ulaşır.</span>
          </div>
        </form>
      )}
    </section>
  );
}
