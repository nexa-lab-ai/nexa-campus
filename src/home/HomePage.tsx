import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import FormLink from '../components/FormLink';
import Kesim from '../components/Kesim';
import { CONTACT } from '../content/site';
import { BENCH, DESKS, STEPS, WEEK, WORKS } from '../content/home';
import { PROGRAM, dateTR, isOpen } from '../content/program';
import { PEOPLE, colorOf, firstName, teamOf } from '../content/team';
import { STOPS, stopIndex } from '../maket/plan';
import { useMedia } from '../lib/useMedia';
import Model, { type ModelHandle } from './Model';
import Ruler from './Ruler';

const webgl = (() => {
  let ok: boolean | undefined;
  return () => {
    if (ok === undefined)
      try {
        ok = Boolean(document.createElement('canvas').getContext('webgl2'));
      } catch {
        ok = false;
      }
    return ok;
  };
})();
const base = import.meta.env.BASE_URL;
const sectionId = (id: string) => 'durak-' + id;

/** One stop of the walk: a sheet of paper on the text side, the model (or its photograph) on the other. */
function StopSection({
  id,
  still,
  children,
  wide = false,
  color
}: {
  id: string;
  still: boolean;
  children: ReactNode;
  wide?: boolean;
  color?: string;
}) {
  const s = STOPS[stopIndex(id)];
  return (
    <section
      id={sectionId(id)}
      data-stop={id}
      className={'stop ' + (s.side > 0 ? 'text-left' : 'text-right') + (wide ? ' wide' : '')}
      style={color ? ({ '--c': color } as CSSProperties) : undefined}
      aria-labelledby={'baslik-' + id}
    >
      <div className="sheet">{children}</div>
      {still && (
        <img className="stop-still" src={`${base}maket/${id}.webp`} alt="" loading="lazy" width={1200} height={900} />
      )}
    </section>
  );
}

export default function HomePage({ start }: { start?: string }) {
  const calm = useMedia('(prefers-reduced-motion: reduce)');
  const narrow = useMedia('(max-width: 860px)');
  const title = narrow ? 62 : 92;
  const [failed, setFailed] = useState(() => !webgl());
  const still = calm || failed;
  const root = useRef<HTMLDivElement>(null);
  const model = useRef<ModelHandle>(null);
  const [here, setHere] = useState(0);
  const open = useMemo(() => isOpen(), []);

  /** Position on the walk from the scroll position: 0 at the first stop, 1 at the second, and so on. */
  const measure = useCallback(() => {
    const secs = root.current ? Array.from(root.current.querySelectorAll<HTMLElement>('[data-stop]')) : [];
    const mid = innerHeight / 2;
    const at = secs.map(s => {
      const r = s.getBoundingClientRect();
      return r.top + r.height / 2 - mid;
    });
    if (at[0] >= 0) return 0;
    for (let i = 1; i < at.length; i++) if (at[i] >= 0) return i - 1 + -at[i - 1] / (at[i] - at[i - 1]);
    return at.length - 1;
  }, []);

  /** Lower edge of the opening text, measured from the top of the model's canvas at scroll 0. */
  const opening = useCallback(() => {
    const row = root.current?.querySelector('.hero-row');
    return row ? row.getBoundingClientRect().bottom - (root.current?.getBoundingClientRect().top ?? 0) : 0;
  }, []);

  useEffect(() => {
    let raf = 0;
    const on = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const p = measure();
        model.current?.progress(p);
        model.current?.opening(opening());
        setHere(Math.round(p));
      });
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
    };
  }, [measure, opening]);

  const go = useCallback(
    (id: string, smooth = true) => {
      const el = document.getElementById(sectionId(id));
      if (!el) return;
      const r = el.getBoundingClientRect();
      // far jumps cut straight there; a smooth scroll past ten rooms would only be a blur
      const near = Math.abs(r.top) < innerHeight * 3.2;
      const nav = document.querySelector('.nav')?.clientHeight ?? 0;
      // phones: start at the top of the section, where the object is; the text follows below
      const over = matchMedia('(max-width: 860px)').matches ? 0 : Math.max(0, (r.height - innerHeight + nav) / 2);
      const top = scrollY + r.top - nav + over;
      window.scrollTo({ top, behavior: smooth && near && !calm ? 'smooth' : 'instant' });
    },
    [calm]
  );
  useEffect(() => {
    if (start) go(start, false);
  }, [start, go]);

  const poke = (id: string, label: string) =>
    still ? null : (
      <button type="button" className="poke" onClick={() => model.current?.poke(id)}>
        {label}
      </button>
    );

  return (
    <div ref={root} className={'walk' + (still ? ' still' : '')}>
      {!still && (
        <Model
          ref={model}
          start={() => ({ at: measure(), opening: opening() })}
          onPick={id => go(DESKS[id] || stopIndex(id) >= 0 ? id : 'giris')}
          onFail={() => setFailed(true)}
        />
      )}
      <Ruler here={here} onGo={go} />

      <section id={sectionId('giris')} data-stop="giris" className="stop hero" aria-labelledby="baslik-giris">
        <Kesim
          as="h1"
          id="baslik-giris"
          max={narrow ? 96 : 176}
          vh={narrow ? 0.07 : 0.118}
          lines={
            narrow
              ? ['Uygulama,', 'otomasyon ve', 'yapay zekâ', 'ajanı yapıyoruz']
              : ['Uygulama, otomasyon ve', 'yapay zekâ ajanı yapıyoruz']
          }
        />
        <div className="hero-row">
          <p className="hero-lead">
            NEXA yedi kişilik bir ekip. Kendi ürünlerimizi çıkarıyor, senin işin için yazılım geliştiriyoruz.
          </p>
          <p className="legend">
            <i aria-hidden="true" />
            Aşağıdaki maketin beyazı mimari, renkleri gerçek: yaptığımız işler ve onları yapan insanlar.
          </p>
          <div className="row">
            <FormLink kind="contact" preset="proje" className="btn">
              Projeni anlat
            </FormLink>
            <button type="button" className="btn ghost" onClick={() => go('dayframe')}>
              Makete gir
            </button>
          </div>
        </div>
        {still && (
          <img
            className="stop-still"
            src={`${base}maket/giris.webp`}
            alt="NEXA kampüsünün maketi"
            width={1600}
            height={800}
          />
        )}
      </section>

      {WORKS.map(w => (
        <StopSection key={w.id} id={w.id} still={still}>
          <p className="sheet-top">
            <span>{w.kind}</span>
            <span className={'state' + (w.live ? ' live' : '')}>{w.status}</span>
          </p>
          <Kesim id={'baslik-' + w.id} max={title} lines={[w.name]} />
          {w.shot && (
            <img
              className="shot"
              src={`${base}isler/${w.id}.webp`}
              alt={w.shot}
              width={960}
              height={442}
              loading="lazy"
            />
          )}
          <p>{w.text}</p>
          {w.note && <p className="fine">{w.note}</p>}
          <div className="row">
            {w.link && (
              <a className="btn ink" href={w.link.href} target="_blank" rel="noreferrer">
                {w.link.label}
              </a>
            )}
            {poke(w.id, w.poke)}
          </div>
        </StopSection>
      ))}

      {PEOPLE.map(p => {
        const d = DESKS[p.id];
        return (
          <StopSection key={p.id} id={p.id} still={still} color={colorOf(p.id)}>
            <p className="sheet-top">
              <span className="who">{p.role || teamOf(p.team).one}</span>
              <span>{p.school.split(' · ')[0]}</span>
            </p>
            <Kesim id={'baslik-' + p.id} max={title} lines={[firstName(p)]} />
            <p>{d.text}</p>
            <p className="on-desk">
              <span>Masasında</span> {d.object}
            </p>
            <div className="row">
              <a className="btn ink" href={'#/ekip/' + p.id}>
                {firstName(p)} hakkında
              </a>
              {poke(p.id, d.poke)}
            </div>
          </StopSection>
        );
      })}

      <StopSection id="bench" still={still} wide>
        <p className="sheet-top">
          <span>Ortak iş, açık kaynak</span>
          <span className="state live">GitHub’da</span>
        </p>
        <Kesim id="baslik-bench" max={title} lines={['NEXA-Bench']} />
        <p>
          Dil, görsel ve video modellerini kendi sorularımızla ölçüyoruz. Beş kişi beş alan yazıyor; her soru, incelenen
          bir pull request ile ekleniyor.
        </p>
        <ul className="fields">
          {BENCH.fields.map(f => (
            <li key={f.id} style={{ '--c': colorOf(f.id) } as CSSProperties}>
              <b>{firstName(PEOPLE.find(p => p.id === f.id)!)}</b>
              <span>{f.field}</span>
            </li>
          ))}
        </ul>
        <div className="row">
          <a className="btn ink" href={BENCH.url} target="_blank" rel="noreferrer">
            Sorulara bak
          </a>
          {poke('bench', 'Sıradakini ölç')}
        </div>
      </StopSection>

      <StopSection id="hafta" still={still} wide>
        <p className="sheet-top">
          <span>Nasıl çalışıyoruz</span>
        </p>
        <Kesim id="baslik-hafta" max={narrow ? 58 : 84} lines={['Cuma görev,', 'pazar demo']} />
        <dl className="week-list">
          {WEEK.map(w => (
            <div key={w.day}>
              <dt>{w.day}</dt>
              <dd>{w.text}</dd>
            </div>
          ))}
        </dl>
      </StopSection>

      <StopSection id="basvur" still={still} wide>
        <p className="sheet-top">
          <span>Başvuru</span>
          <span className={'state' + (open ? ' live' : '')}>{open ? 'Açık' : 'Sıradaki dönem için'}</span>
        </p>
        <Kesim id="baslik-basvur" max={title} lines={['Bu masa boş']} />
        <p>
          {open
            ? `Son başvuru günü ${dateTR(PROGRAM.deadline)}. Sonuçlar ${dateTR(PROGRAM.results)} tarihinde e-postayla gelir.`
            : `${PROGRAM.title} ${dateTR(PROGRAM.deadline)} tarihinde kapandı. Şimdi doldurduğun form bir sonraki döneme alınır.`}
        </p>
        <div className="paths">
          <div>
            <h3>Fellowship</h3>
            <p>Alana yeni girenler için. 3 ay sürer, haftada 12–20 saat ister, ücretsizdir. CV istemiyoruz.</p>
            <FormLink kind="apply" preset="fellow" className="btn">
              Fellowship’e başvur
            </FormLink>
          </div>
          <div>
            <h3>Staj</h3>
            <p>Sektördeki projelerde çalışırsın, her hafta geri dönüş alırsın. CV linki gerekir.</p>
            <FormLink kind="apply" preset="stajyer" className="btn">
              Staja başvur
            </FormLink>
          </div>
        </div>
      </StopSection>

      <StopSection id="iletisim" still={still} wide>
        <p className="sheet-top">
          <span>İletişim</span>
        </p>
        <Kesim id="baslik-iletisim" max={narrow ? 58 : 84} lines={['Ne lazım,', 'bize yaz']} />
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
          {poke('iletisim', 'Mektubu at')}
        </div>
        <div className="sponsor">
          <h3>İşbirliği ve sponsorluk</h3>
          <p>
            Etkinlik, donanım ya da proje desteği için formu doldur ya da{' '}
            <a href={`mailto:${CONTACT.email}?subject=${encodeURIComponent('NEXA işbirliği')}`}>{CONTACT.email}</a>{' '}
            adresine yaz.
          </p>
          <div className="row">
            <FormLink kind="contact" preset="sponsorluk" className="btn ink">
              Sponsorluk
            </FormLink>
            <FormLink kind="contact" preset="isbirligi" className="btn ink">
              İşbirliği
            </FormLink>
          </div>
        </div>
      </StopSection>
    </div>
  );
}
