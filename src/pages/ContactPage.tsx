import ContactForm from '../components/ContactForm';
import Kesim from '../components/Kesim';
import type { Topic } from '../lib/forms';

export default function ContactPage() {
  const initial = (location.hash.split('/')[2] || 'proje') as Topic;
  return (
    <section className="apply wrap">
      <header className="apply-head with-photo">
        <Kesim as="h1" max={104} lines={['Ne lazım,', 'bize yaz']} />
        <p className="lead">
          Proje, işbirliği, sponsorluk ya da hata bildirimi. Form doğrudan ekibin e-postasına düşer.
        </p>
        <img
          src={import.meta.env.BASE_URL + 'maket/iletisim.webp'}
          alt="Maketin önündeki sarı posta kutusu"
          width={1200}
          height={900}
        />
      </header>
      <ContactForm initial={initial} />
    </section>
  );
}
