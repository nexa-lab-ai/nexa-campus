import { useState, type FormEvent } from 'react';
import { CONTACT } from '../content/site';
import { PROGRAM, TRACKS, dateTR, isOpen, type Track } from '../content/program';
import { TAAHHUT } from '../content/taahhutname';
import { FORMS_READY, cooldownActive, sendForm } from '../lib/forms';
import Kvkk from './Kvkk';
import ProgramInfo from './ProgramInfo';
import TrackInfo from './TrackInfo';
import Taahhutname from './Taahhutname';

type Status = 'idle' | 'sending' | 'done' | 'error';

const AREAS = ['Frontend', 'Backend', 'Mobil', 'AI & veri', 'Otomasyon', 'Tasarım / UI', 'Araştırma', 'İçerik & video'];
const FELLOW_COMMIT = ['Evet, ayırabilirim', 'Sınav haftalarında zorlanabilirim', 'Hayır'];
const STAJ_HOURS = ['10 saatten az', '10–20 saat', '20–30 saat', '30 saatten fazla'];
const FELLOW_BEFORE = ['Hayır', 'Evet, şu an devam ediyorum', 'Evet, tamamladım'];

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

export default function ApplyForm({
  initial = 'fellow',
  onClose,
  showInfo = true
}: {
  initial?: Track;
  onClose?: () => void;
  showInfo?: boolean;
}) {
  const [track, setTrack] = useState<Track>(initial);
  const [areas, setAreas] = useState<string[]>([]);
  const [paidAi, setPaidAi] = useState<'' | 'evet' | 'hayir'>('');
  const [status, setStatus] = useState<Status>('idle');
  const [sentTrack, setSentTrack] = useState<Track>(initial);
  const [error, setError] = useState('');
  const label = TRACKS[track].title;
  const fellow = track === 'fellow';

  function pick(t: Track) {
    setTrack(t);
    setAreas([]);
    setPaidAi('');
    setError('');
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const get = (k: string) => String(fd.get(k) || '').trim();
    if (get('botcheck')) return; // honeypot
    if (!areas.length) return setError('En az bir alan seç.');
    if (cooldownActive()) return setError('Az önce bir başvuru gönderdin. Bir dakika sonra tekrar dene.');
    const name = get('ad_soyad');
    const common = {
      Dönem: PROGRAM.title,
      Program: label,
      'Ad Soyad': name,
      'E-posta': get('e_posta'),
      Telefon: get('telefon'),
      'Okul / bölüm / sınıf': get('okul')
    };
    const specific = fellow
      ? {
          'LinkedIn / GitHub': get('profil') || '—',
          'İlgi alanları': areas.join(', '),
          'Şu an neyle uğraşıyor': get('ugras'),
          'Neden fellowship': get('neden'),
          '3 ay · haftada 12–20 saat': get('taahhut_saat')
        }
      : {
          LinkedIn: get('linkedin'),
          GitHub: get('github'),
          Portfolyo: get('portfolyo') || '—',
          'CV linki': get('cv'),
          'Ön yazı': get('onyazi') || '—',
          'Şu an neyle uğraşıyor': get('ugras'),
          'Gurur duyduğu proje / rolü': get('proje'),
          'Rahat hissettiği alanlar': areas.join(', '),
          'Diller / framework / araçlar': get('araclar'),
          'Ücretli AI aracı': paidAi === 'evet' ? 'Evet: ' + get('ai_araclar') : 'Hayır',
          'Önceki staj / ekip / hackathon': get('deneyim') || '—',
          'Daha önce NEXA Lab fellowship': get('fellow_once'),
          'Haftalık ayırabileceği süre': get('saat'),
          'Başlayabileceği zaman': get('baslangic'),
          'Neden NEXA staj': get('neden'),
          'Staja alınmazsa fellowship': get('fellow_ok') ? 'Evet, değerlendirilsin' : 'Hayır'
        };
    setStatus('sending');
    setError('');
    try {
      await sendForm(`${PROGRAM.title} · ${label} başvurusu — ${name}`, get('e_posta'), {
        ...common,
        ...specific,
        'Eklemek / sormak istediği': get('ek') || '—',
        'Nereden duydu': get('kaynak') || '—',
        Taahhütname: `Onaylandı · ${TAAHHUT.title} (sürüm ${TAAHHUT.version}) · ${new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })}`,
        'KVKK onayı': 'Evet'
      });
      form.reset();
      setSentTrack(track);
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
        <h2>{TRACKS[sentTrack].title} başvurun bize ulaştı.</h2>
        <p>
          {sentTrack === 'fellow'
            ? 'Teşekkürler! Fellowship başvurularına dönem dönem dönüyoruz; bilgilendirme verdiğin e-posta adresine gelecek.'
            : 'Teşekkürler! Sonucu verdiğin e-posta adresine bildireceğiz. Staja alınırsan her hafta düzenli geri dönüş alacaksın.'}{' '}
          {isOpen() && `Bu dönemin sonuçları ${dateTR(PROGRAM.results)} tarihinde gönderilecek.`} Spam klasörünü de
          kontrol etmeyi unutma.
        </p>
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

  const chips = (
    <fieldset className="interests">
      <legend>{fellow ? 'Hangi alanlar ilgini çekiyor? *' : 'Hangi alanlarda kendini rahat hissediyorsun? *'}</legend>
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
  );

  return (
    <form className="apply-form" onSubmit={submit}>
      {showInfo && <ProgramInfo />}

      <fieldset className="programs">
        <legend>Hangi programa başvuruyorsun? *</legend>
        {(['fellow', 'stajyer'] as Track[]).map(id => {
          const t = TRACKS[id];
          return (
            <label key={id} className={'program' + (track === id ? ' on' : '')} style={{ ['--c' as string]: t.color }}>
              <input type="radio" name="program" value={id} checked={track === id} onChange={() => pick(id)} />
              <span className="mono program-tag">{t.tag}</span>
              <b>{t.title}</b>
              <span>{t.summary}</span>
            </label>
          );
        })}
      </fieldset>
      <TrackInfo track={track} />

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
      <div className="grid2">
        <label>
          Telefon *
          <input
            name="telefon"
            type="tel"
            required
            maxLength={24}
            autoComplete="tel"
            pattern="[0-9+\(\)\s\-]{10,24}"
            placeholder="05xx xxx xx xx"
          />
        </label>
        <label>
          Okul, bölüm ve sınıf *
          <input name="okul" required maxLength={120} placeholder="ör. Yeditepe Üni. · Bilgisayar Müh. · 2. sınıf" />
        </label>
      </div>

      {fellow ? (
        <div className="track-fields" key="fellow">
          <label>
            LinkedIn veya GitHub linkin (varsa)
            <input name="profil" maxLength={160} placeholder="linkedin.com/in/… ya da github.com/…" />
          </label>
          {chips}
          <label>
            Şu an neyle uğraşıyorsun, ne öğreniyorsun? *
            <textarea name="ugras" required maxLength={800} rows={3} placeholder="Birkaç cümle yeterli." />
          </label>
          <label>
            Neden NEXA Lab Fellowship'e katılmak istiyorsun? *
            <textarea name="neden" required maxLength={800} rows={3} />
          </label>
          <Select
            name="taahhut_saat"
            label="3 ay boyunca haftada 12–20 saat ayırabilir misin? *"
            options={FELLOW_COMMIT}
          />
        </div>
      ) : (
        <div className="track-fields" key="stajyer">
          <div className="grid2">
            <label>
              LinkedIn profil linkin *
              <input name="linkedin" required maxLength={160} placeholder="linkedin.com/in/…" />
            </label>
            <label>
              GitHub linkin *
              <input name="github" required maxLength={160} placeholder="github.com/…" />
            </label>
          </div>
          <label>
            Portfolyo / kişisel site
            <input name="portfolyo" maxLength={160} />
          </label>

          <p className="form-sub">CV</p>
          <label>
            CV linki *
            <input
              name="cv"
              required
              maxLength={300}
              placeholder="Google Drive / PDF linki — 'bağlantıya sahip herkes görüntüleyebilir' olsun"
            />
          </label>
          <label>
            Ön yazı (isteğe bağlı)
            <textarea
              name="onyazi"
              maxLength={1500}
              rows={4}
              placeholder="Kimsin, neler yaptın, ekibe ne katmak istersin?"
            />
          </label>

          <p className="form-sub">Deneyimin</p>
          <label>
            Şu an neyle uğraşıyorsun? Yaptığın projeler, öğrendiğin konular… *
            <textarea name="ugras" required maxLength={1200} rows={4} />
          </label>
          <label>
            En gurur duyduğun proje: linki ve projedeki rolün *
            <textarea
              name="proje"
              required
              maxLength={800}
              rows={3}
              placeholder="Link + ne yaptığın: hangi kısmı sen geliştirdin, hangi teknolojileri kullandın?"
            />
          </label>
          {chips}
          <label>
            Kullandığın diller, framework'ler ve araçlar *
            <input name="araclar" required maxLength={200} placeholder="ör. Python, React, Swift, n8n, Docker" />
          </label>
          <fieldset className="radio-row">
            <legend>
              Ücretli bir yapay zekâ aracı (ChatGPT Plus, Claude Pro, Cursor, Copilot vb.) kullanıyor musun? *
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
          <label>
            Daha önce staj, ekip veya hackathon deneyimin
            <textarea name="deneyim" maxLength={800} rows={3} />
          </label>
          <Select name="fellow_once" label="Daha önce NEXA Lab Fellowship'e katıldın mı? *" options={FELLOW_BEFORE} />

          <p className="form-sub">Zaman ve motivasyon</p>
          <div className="grid2">
            <Select name="saat" label="Haftada ne kadar ayırabilirsin? *" options={STAJ_HOURS} />
            <label>
              Ne zaman başlayabilirsin? *
              <input name="baslangic" required maxLength={80} placeholder="ör. hemen, Ocak başı, finallerden sonra" />
            </label>
          </div>
          <label>
            Neden NEXA'da staj yapmak istiyorsun, ekibe ne katarsın? *
            <textarea name="neden" required maxLength={1200} rows={4} />
          </label>
          <label className="check">
            <input type="checkbox" name="fellow_ok" defaultChecked />
            <span>Staja kabul alamazsam başvurumun fellowship için de değerlendirilmesini isterim.</span>
          </label>
        </div>
      )}

      <label>
        Eklemek veya sormak istediğin bir şey
        <textarea name="ek" maxLength={1000} rows={2} />
      </label>
      <label>
        Bizi nereden duydun?
        <input name="kaynak" maxLength={120} />
      </label>

      <input type="checkbox" name="botcheck" className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <Taahhutname />
      <Kvkk purpose="başvurumun değerlendirilmesi ve benimle iletişim kurulması" />

      {error && (
        <p className="apply-error" role="alert">
          {error} {status === 'error' && <a href={mailFallback}>E-postayla başvur →</a>}
        </p>
      )}
      <div className="apply-actions">
        {FORMS_READY ? (
          <button className="btn" type="submit" disabled={status === 'sending'}>
            {status === 'sending' ? 'Gönderiliyor…' : `${fellow ? 'Fellowship' : 'Staj'} başvurumu gönder`}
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
