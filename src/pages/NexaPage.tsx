import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { CONTACT, PROCESS, PRODUCTS, SERVICES } from '../content/site';
import FormLink from '../components/FormLink';
import { ORDER, NAMES, ZONES } from '../campus/engine';
import { useMedia } from '../lib/useMedia';

const Campus = lazy(() => import('../campus/Campus'));
const TOUR = [
  'Görkem · ofis',
  'Yaver',
  'Görkem · ajanlar',
  'Kedi köşesi',
  'Lounge',
  'NEXA stajyer odası',
  'Fellowship & genel',
  'War room',
  'Oyun alanı',
  'Amfi'
]
  .map(name => ZONES.findIndex(z => z.name === name))
  .filter(index => index >= 0);
const humans = ORDER.filter(id => NAMES[id].kind === 'human').length;
const agents = ORDER.length - humans;
// Scroll story: each service flies the campus camera to the room where that kind of work happens.
const STORY: Record<string, { zone: string; label: string }> = {
  '01': { zone: 'NEXA stajyer odası', label: 'Ekip masaları' },
  '02': { zone: 'War room', label: 'War room' },
  '03': { zone: 'Görkem · ajanlar', label: 'Görkem’in ajanları' },
  '04': { zone: 'Araştırma lab', label: 'Araştırma lab' }
};
const zoneIndex = (k: string | null) => (k && STORY[k] ? ZONES.findIndex(z => z.name === STORY[k].zone) : -1);

function HeroCampus({ step }: { step: string | null }) {
  const i = zoneIndex(step),
    sv = SERVICES.find(x => x.k === step);
  return (
    <a className="hero-campus" href="#/lab" aria-label="Canlı kampüse gir">
      <Suspense fallback={<div className="campus-skeleton" />}>
        <Campus variant="preview" tour={TOUR} focus={i >= 0 ? i : null} />
      </Suspense>
      <span className="hero-campus-label">
        <i />
        {sv && i >= 0 ? (
          <span className="story-where" style={{ ['--c' as string]: ZONES[i].color }}>
            {sv.k} · {sv.title} → <b>{STORY[sv.k].label}</b>
          </span>
        ) : (
          <>Canlı ofis · NEXA LAB</>
        )}
        <b>Kampüse gir →</b>
      </span>
    </a>
  );
}

export default function NexaPage() {
  const wide = useMedia('(min-width: 1000px)');
  const [step, setStep] = useState<string | null>(null);
  const storyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = storyRef.current;
    if (!wide || !root) return;
    const steps = Array.from(root.querySelectorAll<HTMLElement>('[data-step]'));
    const io = new IntersectionObserver(
      entries => {
        for (const e of entries) {
          if (e.isIntersecting) setStep(e.target.getAttribute('data-step'));
          else if (e.target === steps[0] && e.boundingClientRect.top > 0) setStep(null);
        }
      },
      { rootMargin: '-45% 0px -45% 0px' }
    );
    steps.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [wide]);

  const heroCopy = (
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
        Hazır kalıplara sığmayan işler için çalışıyoruz. Akışını dinliyor, sana özel ürünü kuruyor ve ekibimizle — insan
        ve ajan — haftalık teslimlerle büyütüyoruz.
      </p>
      <div className="cta">
        <FormLink kind="contact" preset="proje" className="btn">
          Projeni anlat
        </FormLink>
        <a className="btn ghost" href="#/lab">
          Kampüsü gez →
        </a>
      </div>
      <dl className="facts">
        {PRODUCTS.length > 0 && (
          <div>
            <dt>{PRODUCTS.length}</dt>
            <dd>yayında uygulama</dd>
          </div>
        )}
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
  );
  const servicesHead = (
    <header className="section-head">
      <span className="kicker">Ne yapıyoruz</span>
      <h2>Tek bir işe odaklı, sonuna kadar senin.</h2>
    </header>
  );

  return (
    <>
      {wide ? (
        <section className="story wrap" aria-label="NEXA ne yapıyor">
          <div className="story-copy" ref={storyRef}>
            <div className="story-hero">{heroCopy}</div>
            <div className="story-head">{servicesHead}</div>
            {SERVICES.map(sv => (
              <article key={sv.k} data-step={sv.k} className={'story-step' + (step === sv.k ? ' on' : '')}>
                <span className="mono">
                  {sv.k} · kampüste: {STORY[sv.k]?.label}
                </span>
                <h3>{sv.title}</h3>
                <p>{sv.text}</p>
              </article>
            ))}
          </div>
          <div className="story-stage">
            <HeroCampus step={step} />
          </div>
        </section>
      ) : (
        <>
          <section className="hero wrap">
            {heroCopy}
            <HeroCampus step={null} />
          </section>
          <section className="band">
            <div className="wrap">
              {servicesHead}
              <div className="services">
                {SERVICES.map(sv => (
                  <article key={sv.k} className="service">
                    <span className="mono">{sv.k}</span>
                    <h3>{sv.title}</h3>
                    <p>{sv.text}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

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

      {PRODUCTS.length > 0 && (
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
      )}

      <section className="wrap">
        <div className="split-card">
          <div>
            <span className="kicker">NEXA LAB</span>
            <h2>Arkasında bir ekip ve bir kampüs var.</h2>
            <p>
              NEXA LAB, işlerimizin üretildiği yer: kurucu, NEXA Partner'lar, fellow'lar, NEXA stajyer ekibi ve onlarla
              birlikte çalışan ajanlar. Her şeyi canlı bir izometrik ofiste görebilirsin — kim nerede, hangi toplantı
              sürüyor, bir iş ekipte nasıl akıyor.
            </p>
            <div className="cta" style={{ marginTop: 0 }}>
              <a className="btn" href="#/lab">
                NEXA LAB'e geç →
              </a>
              <FormLink kind="apply" className="btn ghost">
                Stajyer / Fellow ol
              </FormLink>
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
            <FormLink kind="contact" preset="sponsorluk" className="btn">
              Sponsorluk için yaz
            </FormLink>
            <FormLink kind="contact" preset="isbirligi" className="btn ghost">
              İşbirliği teklif et
            </FormLink>
          </div>
        </div>
      </section>
    </>
  );
}
