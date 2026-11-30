import { useState, type FormEvent } from 'react';
import { CONTACT } from '../content/site';
import { FORMS_READY, TOPICS, cooldownActive, sendForm, type Topic } from '../lib/forms';
import Kvkk from './Kvkk';

type Status = 'idle' | 'sending' | 'done' | 'error';
const BUGGY: Topic[] = ['hata', 'sikayet', 'geribildirim'];
const PLACEHOLDER: Record<Topic, string> = {
  proje: 'Ne yapmak istiyorsun? Kimler kullanacak, şu an nasıl yapıyorsunuz, ne zamana lazım?',
  isbirligi: 'Nasıl bir işbirliği düşünüyorsun?',
  sponsorluk: 'Kurumun ve düşündüğün destek (etkinlik, donanım, proje…)',
  hata: 'Ne yaptın, ne olmasını bekliyordun, ne oldu? Ekran görüntüsü linki varsa ekle.',
  sikayet: 'Neyi yaşadın? Seninle nasıl iletişime geçelim?',
  geribildirim: 'Neyi beğendin, neyi değiştirmemizi istersin?',
  diger: 'Mesajın'
};

export default function ContactForm({ initial = 'proje', onClose }: { initial?: Topic; onClose?: () => void }) {
  const [topic, setTopic] = useState<Topic>(TOPICS.some(t => t.id === initial) ? initial : 'proje');
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const label = TOPICS.find(t => t.id === topic)!.label;
  const page = typeof location !== 'undefined' ? location.href : '';

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    if (fd.get('botcheck')) return;
    if (cooldownActive()) {
      setError('Az önce bir mesaj gönderdin. Bir dakika sonra tekrar dene.');
      return;
    }
    const name = String(fd.get('ad_soyad') || '').trim();
    setStatus('sending');
    setError('');
    try {
      await sendForm(`NEXA · ${label} — ${name}`, String(fd.get('e_posta') || ''), {
        Konu: label,
        'Ad Soyad': name,
        'E-posta': fd.get('e_posta'),
        Telefon: fd.get('telefon'),
        'Kurum / şirket': fd.get('kurum'),
        Mesaj: fd.get('mesaj'),
        ...(BUGGY.includes(topic) ? { 'İlgili sayfa': fd.get('sayfa') } : {}),
        'KVKK onayı': 'Evet'
      });
      form.reset();
      setStatus('done');
    } catch {
      setStatus('error');
      setError('Mesaj gönderilemedi. Bağlantını kontrol edip tekrar dene ya da doğrudan e-posta at.');
    }
  }

  const mail = `mailto:${CONTACT.email}?subject=${encodeURIComponent('NEXA · ' + label)}`;

  if (status === 'done')
    return (
      <div className="apply-done" role="status">
        <span className="apply-check" aria-hidden="true">
          ✓
        </span>
        <h2>Mesajın bize ulaştı.</h2>
        <p>Teşekkürler! Verdiğin e-postadan en kısa sürede dönüyoruz.</p>
        <div className="cta">
          {onClose && (
            <button type="button" className="btn" onClick={onClose}>
              Kapat
            </button>
          )}
          <button type="button" className="btn ghost" onClick={() => setStatus('idle')}>
            Yeni mesaj
          </button>
        </div>
      </div>
    );

  return (
    <form className="apply-form" onSubmit={submit}>
      <fieldset className="interests">
        <legend>Konu *</legend>
        {TOPICS.map(t => (
          <button
            key={t.id}
            type="button"
            aria-pressed={topic === t.id}
            className={topic === t.id ? 'on' : ''}
            onClick={() => setTopic(t.id)}
          >
            {t.label}
          </button>
        ))}
      </fieldset>

      <label>
        Mesajın *
        <textarea name="mesaj" required maxLength={2000} rows={6} placeholder={PLACEHOLDER[topic]} />
      </label>
      {BUGGY.includes(topic) && (
        <label>
          İlgili sayfa
          <input name="sayfa" maxLength={200} defaultValue={page} />
        </label>
      )}

      <p className="form-sub">İletişim bilgilerin</p>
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
      <div className="grid2">
        <label>
          Telefon
          <input name="telefon" type="tel" maxLength={30} autoComplete="tel" />
        </label>
        <label>
          Kurum / şirket
          <input name="kurum" maxLength={120} autoComplete="organization" />
        </label>
      </div>

      <input type="checkbox" name="botcheck" className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <Kvkk purpose="mesajımın yanıtlanması ve benimle iletişim kurulması" />

      {error && (
        <p className="apply-error" role="alert">
          {error} {status === 'error' && <a href={mail}>E-posta at →</a>}
        </p>
      )}
      <div className="apply-actions">
        {FORMS_READY ? (
          <button className="btn" type="submit" disabled={status === 'sending'}>
            {status === 'sending' ? 'Gönderiliyor…' : 'Gönder'}
          </button>
        ) : (
          <a className="btn" href={mail}>
            E-posta at
          </a>
        )}
        <span className="muted">Mesajlar {CONTACT.email} adresine ulaşır.</span>
      </div>
    </form>
  );
}
