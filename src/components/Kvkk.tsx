import { useState } from 'react';
import { CONTACT } from '../content/site';

/** Required consent checkbox with a short, expandable privacy notice (KVKK aydınlatma metni). */
export default function Kvkk({
  purpose,
  data = 'bu formda verdiğin ad soyad, iletişim bilgileri ve mesajın'
}: {
  purpose: string;
  data?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="kvkk">
      <label className="check">
        <input type="checkbox" name="kvkk" required />
        <span>
          Kişisel verilerimin {purpose} amacıyla işlenmesini ve bu amaçla form iletim hizmeti aracılığıyla NEXA'ya
          iletilmesini kabul ediyorum. *{' '}
          <button type="button" className="linklike" onClick={() => setOpen(v => !v)} aria-expanded={open}>
            Aydınlatma metni
          </button>
        </span>
      </label>
      {open && (
        <div className="kvkk-text">
          <p>
            <b>Veri sorumlusu:</b> NEXA ({CONTACT.email}).
          </p>
          <p>
            <b>İşlenen veriler:</b> {data}.
          </p>
          <p>
            <b>Amaç:</b> {purpose}. Başka bir amaçla kullanılmaz, üçüncü kişilerle paylaşılmaz.
          </p>
          <p>
            <b>Aktarım:</b> form, yurt dışında bulunan bir form iletim hizmeti (Web3Forms) üzerinden NEXA'nın e-posta
            adresine iletilir.
          </p>
          <p>
            <b>Saklama:</b> işlem tamamlandıktan sonra en fazla 6 ay saklanır, sonra silinir.
          </p>
          <p>
            <b>Hakların:</b> verilerine erişmek, düzeltilmesini ya da silinmesini istemek için {CONTACT.email} adresine
            yazabilirsin.
          </p>
        </div>
      )}
    </div>
  );
}
