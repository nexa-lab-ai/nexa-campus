import { lazy, Suspense } from 'react';
import { CONTACT, PROCESS, PRODUCTS, SERVICES } from '../content/site';
import { ORDER, NAMES } from '../campus/engine';

const Campus = lazy(() => import('../campus/Campus'));
const TOUR = [3, 1, 6, 7, 8, 2, 10, 13, 15];
const humans = ORDER.filter(id => NAMES[id].kind === 'human').length;
const agents = ORDER.length - humans;

export default function NexaPage() {
  return (
    <>
      <section className="hero wrap">
        <div className="hero-copy">
          <span className="kicker">NEXA · İstanbul</span>
          <h1>
            İşine özel
            <br />
            <span className="grad">uygulama, otomasyon</span>
            <br />
            ve AI ajanı.
          </h1>
          <p className="lead">
            Hazır kalıplara sığmayan işler için çalışıyoruz. Akışını dinliyor, sana özel ürünü kuruyor ve ekibimizle —
            insan ve ajan — haftalık teslimlerle büyütüyoruz.
          </p>
          <div className="cta">
            <a className="btn" href={'mailto:' + CONTACT.email + '?subject=NEXA proje'}>
              Projeni anlat
            </a>
            <a className="btn ghost" href="#/lab">
              Kampüsü gez →
            </a>
          </div>
          <dl className="facts">
            <div>
              <dt>{PRODUCTS.length}</dt>
              <dd>yayında uygulama</dd>
            </div>
            <div>
              <dt>{humans}</dt>
              <dd>kişi kampüste</dd>
            </div>
            <div>
              <dt>{agents}</dt>
              <dd>ajan vardiyada</dd>
            </div>
          </dl>
        </div>
        <a className="hero-campus" href="#/lab" aria-label="Canlı kampüse gir">
          <Suspense fallback={<div className="campus-skeleton" />}>
            <Campus variant="preview" tour={TOUR} />
          </Suspense>
          <span className="hero-campus-label">
            <i />
            Canlı ofis · NEXA LAB<b>Kampüse gir →</b>
          </span>
        </a>
      </section>

      <section className="band">
        <div className="wrap">
          <header className="section-head">
            <span className="kicker">Ne yapıyoruz</span>
            <h2>Tek bir işe odaklı, sonuna kadar senin.</h2>
          </header>
          <div className="services">
            {SERVICES.map(s => (
              <article key={s.k} className="service">
                <span className="mono">{s.k}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap">
        <header className="section-head">
          <span className="kicker">Nasıl çalışıyoruz</span>
          <h2>Keşiften teslime, her hafta görünür ilerleme.</h2>
        </header>
        <ol className="process">
          {PROCESS.map((p, i) => (
            <li key={p.title}>
              <span className="mono">0{i + 1}</span>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap">
        <header className="section-head">
          <span className="kicker">Ürünler</span>
          <h2>NEXA çatısı altında yayına aldıklarımız.</h2>
        </header>
        <div className="products">
          {PRODUCTS.map(p => (
            <article key={p.name} className="product" style={{ ['--c' as string]: p.color }}>
              <div className="product-mark">{p.name.charAt(0)}</div>
              <div>
                <h3>{p.name}</h3>
                {p.text && <p>{p.text}</p>}
                <span className="pill">Yayında</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="wrap">
        <div className="split-card">
          <div>
            <span className="kicker">NEXA LAB</span>
            <h2>Arkasında bir ekip ve bir kampüs var.</h2>
            <p>
              NEXA LAB, işlerimizin üretildiği yer: kurucu, ekip, NEXA stajyer ekibi, fellow'lar ve onlarla birlikte
              çalışan ajanlar. Her şeyi canlı bir izometrik ofiste görebilirsin — kim nerede, hangi toplantı sürüyor,
              bir iş ekipte nasıl akıyor.
            </p>
            <div className="cta" style={{ marginTop: 0 }}>
              <a className="btn" href="#/lab">
                NEXA LAB'e geç →
              </a>
              <a className="btn ghost" href="#/basvur">
                Stajyer / Fellow ol
              </a>
            </div>
          </div>
          <ul className="lab-list">
            <li>
              <b>Canlı kampüs</b>
              <span>Sürükle, yakınlaştır, herkesi takip et.</span>
            </li>
            <li>
              <b>Görev akışı</b>
              <span>Bir iş kişiden ajana nasıl geçiyor, haritada izle.</span>
            </li>
            <li>
              <b>Fellowship</b>
              <span>Yeni katılanlar için açık masalar.</span>
            </li>
          </ul>
        </div>
      </section>

      <section className="wrap">
        <div className="sponsor">
          <div>
            <span className="kicker">İşbirliği & sponsorluk</span>
            <h2>Genç bir ekibin büyümesine ortak ol.</h2>
            <p>
              NEXA stajyer ekibi ve fellowship programı sponsorlarla büyüyor. İşbirliği, etkinlik, donanım ya da proje
              desteği için yaz: <b>{CONTACT.email}</b>
            </p>
          </div>
          <div className="cta">
            {CONTACT.email ? (
              <a className="btn" href={'mailto:' + CONTACT.email + '?subject=NEXA sponsorluk'}>
                Sponsorluk için yaz
              </a>
            ) : null}
            {CONTACT.email ? (
              <a className="btn ghost" href={'mailto:' + CONTACT.email + '?subject=NEXA işbirliği'}>
                İşbirliği teklif et
              </a>
            ) : (
              <a className="btn" href={CONTACT.github} target="_blank" rel="noreferrer">
                GitHub'dan ulaş
              </a>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
