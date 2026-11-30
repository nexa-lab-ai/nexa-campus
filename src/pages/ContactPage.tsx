import ContactForm from '../components/ContactForm';
import type { Topic } from '../lib/forms';

export default function ContactPage() {
  const initial = (location.hash.split('/')[2] || 'proje') as Topic;
  return (
    <section className="apply wrap">
      <header className="apply-head">
        <span className="kicker">İletişim</span>
        <h1>
          Projeni anlat,
          <br />
          <span className="grad">bize yaz.</span>
        </h1>
        <p className="lead">
          Proje teklifi, işbirliği, sponsorluk ya da bir hata/şikayet — formu doldur, doğrudan ekibe ulaşsın.
        </p>
      </header>
      <ContactForm initial={initial} />
    </section>
  );
}
