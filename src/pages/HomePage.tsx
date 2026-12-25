import { useMemo, type CSSProperties } from 'react';
import FormLink from '../components/FormLink';
import { CONTACT } from '../content/site';
import { BENCH, SERVICES, STEPS, WEEK } from '../content/home';
import { PROGRAM, dateTR, isOpen } from '../content/program';
import { TEAM_SIZE, colorOf } from '../content/team';
import { HOME } from '../maket/plan';
import StopSection, { Poke } from '../walk/StopSection';
import { sectionId, useWalk } from '../walk/context';
import Walk from '../walk/Walk';

const Size = TEAM_SIZE.charAt(0).toLocaleUpperCase('tr') + TEAM_SIZE.slice(1);

/** The opening: headline over the whole model. */
function Opening() {
  const { still, go } = useWalk();
  return (
    <section id={sectionId('giris')} data-stop="giris" className="stop hero" aria-labelledby="baslik-giris">
      <h1 id="baslik-giris" className="title">
        İşine özel uygulama, otomasyon ve yapay zekâ ajanı
      </h1>
      <div className="hero-more">
        <p>
          {Size} kişilik bir ekibiz. İşinin nasıl yürüdüğünü birlikte çıkarıyor, yazılımını kuruyor ve her hafta çalışan
          bir parça teslim ediyoruz.
        </p>
        <div className="row">
          <FormLink kind="contact" preset="proje" className="btn">
            Projeni anlat
          </FormLink>
          <button type="button" className="btn ghost" onClick={() => go('uygulama')}>
            Neler yapıyoruz
          </button>
        </div>
      </div>
      {still && (
        <img
          className="stop-still"
          src={`${import.meta.env.BASE_URL}maket/giris.webp`}
          alt="NEXA kampüsünün beyaz maketi: dört iş masası, ekibin masaları, ölçüm odası ve amfi"
          width={1600}
          height={800}
        />
      )}
    </section>
  );
}

/** What NEXA does and how it works. The team has its own page. */
export default function HomePage({ start }: { start?: string }) {
  const open = useMemo(() => isOpen(), []);
  return (
    <Walk stops={HOME} start={start}>
      <Opening />
      {SERVICES.map(w => (
        <StopSection key={w.id} id={w.id}>
          <h2 id={'baslik-' + w.id} className="title">
            {w.name}
          </h2>
          <p>{w.text}</p>
          {w.uses && (
            <p className="fine">
              <b>Kullandıklarımız:</b> {w.uses}
            </p>
          )}
          <div className="row">
            {w.link ? (
              <a className="btn" href={w.link.href}>
                {w.link.label}
              </a>
            ) : (
              <FormLink kind="contact" preset="proje" className="btn">
                Projeni anlat
              </FormLink>
            )}
            <Poke id={w.id}>{w.poke}</Poke>
          </div>
        </StopSection>
      ))}

      <StopSection id="bench" wide>
        <h2 id="baslik-bench" className="title">
          NEXA-Bench
        </h2>
        <p>
          Ekibin açık kaynak ortak işi. Dil, görsel ve video modellerini beş alanda kendi sorularımızla ölçüyoruz. Her
          soru, incelenen bir pull request ile ekleniyor.
        </p>
        <ul className="fields">
          {BENCH.fields.map(f => (
            <li key={f.id} style={{ '--c': colorOf(f.id) } as CSSProperties}>
              {f.field}
            </li>
          ))}
        </ul>
        <div className="row">
          <a className="btn" href={BENCH.url} target="_blank" rel="noreferrer">
            Sorulara bak
          </a>
          <Poke id="bench">Sıradakini ölç</Poke>
        </div>
      </StopSection>

      <StopSection id="hafta" wide>
        <h2 id="baslik-hafta" className="title">
          Cuma görev, pazar demo
        </h2>
        <dl className="week-list">
          {WEEK.map(w => (
            <div key={w.day}>
              <dt>{w.day}</dt>
              <dd>{w.text}</dd>
            </div>
          ))}
        </dl>
        <div className="row">
          <a className="btn ghost" href="#/ekip">
            Ekiple tanış
          </a>
        </div>
      </StopSection>

      <StopSection id="basvur" wide>
        <h2 id="baslik-basvur" className="title">
          Sıradaki masa senin olabilir
        </h2>
        <p>
          {open
            ? `Son başvuru günü ${dateTR(PROGRAM.deadline)}. Sonuçlar ${dateTR(PROGRAM.results)} tarihinde e-postayla gelir.`
            : `${PROGRAM.title} ${dateTR(PROGRAM.deadline)} tarihinde kapandı. Şimdi doldurduğun form bir sonraki döneme alınır.`}
        </p>
        <div className="paths">
          <div>
            <h3>Fellowship</h3>
            <p>Alana yeni girenler için. 3 ay sürer, haftada 12–20 saat ister, ücretsizdir. CV istemiyoruz.</p>
            <FormLink kind="apply" preset="fellow" className="btn small">
              Fellowship’e başvur
            </FormLink>
          </div>
          <div>
            <h3>Staj</h3>
            <p>Sektördeki projelerde çalışırsın, her hafta geri dönüş alırsın. CV linki gerekir.</p>
            <FormLink kind="apply" preset="stajyer" className="btn ghost small">
              Staja başvur
            </FormLink>
          </div>
        </div>
      </StopSection>

      <StopSection id="iletisim" wide>
        <h2 id="baslik-iletisim" className="title">
          Bir proje nasıl ilerliyor
        </h2>
        <ol className="steps">
          {STEPS.map(s => (
            <li key={s.title}>
              <b>{s.title}</b> {s.text}
            </li>
          ))}
        </ol>
        <div className="row">
          <FormLink kind="contact" preset="proje" className="btn">
            Projeni anlat
          </FormLink>
          <Poke id="iletisim">Mektubu at</Poke>
        </div>
        <div className="sponsor">
          <h3>İşbirliği ve sponsorluk</h3>
          <p>
            Etkinlik, donanım ya da proje desteği için formu doldur ya da{' '}
            <a href={`mailto:${CONTACT.email}?subject=${encodeURIComponent('NEXA işbirliği')}`}>{CONTACT.email}</a>{' '}
            adresine yaz.
          </p>
          <div className="row">
            <FormLink kind="contact" preset="sponsorluk" className="btn ghost">
              Sponsorluk
            </FormLink>
            <FormLink kind="contact" preset="isbirligi" className="btn ghost">
              İşbirliği
            </FormLink>
          </div>
        </div>
      </StopSection>
    </Walk>
  );
}
