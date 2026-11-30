import { APPLY } from '../content/site';

/** Web3Forms delivers every form on the site to the NEXA inbox. The access key is public by design. */
export const FORMS_READY = Boolean(APPLY.accessKey);
const COOLDOWN_MS = 60_000;
const LAST_KEY = 'nexa-form-last';

export type FormKind = 'apply' | 'contact';
export type Topic = 'proje' | 'isbirligi' | 'sponsorluk' | 'hata' | 'sikayet' | 'geribildirim' | 'diger';
export const TOPICS: { id: Topic; label: string }[] = [
  { id: 'proje', label: 'Proje teklifi' },
  { id: 'isbirligi', label: 'İşbirliği' },
  { id: 'sponsorluk', label: 'Sponsorluk' },
  { id: 'hata', label: 'Hata / bug' },
  { id: 'sikayet', label: 'Şikayet' },
  { id: 'geribildirim', label: 'Geri bildirim' },
  { id: 'diger', label: 'Diğer' }
];

export function cooldownActive() {
  try {
    return Date.now() - Number(localStorage.getItem(LAST_KEY) || 0) < COOLDOWN_MS;
  } catch {
    return false;
  }
}

/** Sends one form; throws on failure. Fields keep their Turkish labels so the e-mail reads well. */
export async function sendForm(subject: string, replyto: string, fields: Record<string, unknown>) {
  const res = await fetch(APPLY.endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      access_key: APPLY.accessKey,
      subject,
      from_name: 'NEXA Campus',
      replyto,
      botcheck: '',
      ...fields
    })
  });
  const json = (await res.json().catch(() => ({}))) as { success?: boolean; message?: string };
  if (!res.ok || !json.success) throw new Error(json.message || 'Gönderilemedi');
  try {
    localStorage.setItem(LAST_KEY, String(Date.now()));
  } catch {
    /* storage may be unavailable */
  }
}

/** Opens a form in the site-wide dialog (App listens for this event). */
export function openForm(kind: FormKind, preset?: string) {
  window.dispatchEvent(new CustomEvent('nexa:form', { detail: { kind, preset } }));
}
