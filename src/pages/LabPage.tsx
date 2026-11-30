import { lazy, Suspense, useEffect, useState } from 'react';
import { MISSIONS, RHYTHM } from '../content/site';
import FormLink from '../components/FormLink';
import { FELLOW_SEATS, PEOPLE, profile } from '../content/team';
import { NAMES, ORDER, OWNED, shortName, type Category } from '../campus/engine';

const Campus = lazy(() => import('../campus/Campus'));
const FILTERS: { id: Category | 'all'; label: string; color: string }[] = [
  { id: 'all', label: 'Tüm ofis', color: '#e8ebff' },
  { id: 'ekip', label: 'NEXA Ekip', color: '#ffd166' },
  { id: 'stajyer', label: 'NEXA Stajyer', color: '#38d9c0' },
  { id: 'fellow', label: 'NEXA Fellow', color: '#aab3d9' },
  { id: 'asistan', label: 'NEXA Asistanlar', color: '#9d8cff' }
];

function Person({ id, onPick }: { id: string; onPick: (id: string) => void }) {
  const m = NAMES[id],
    p = profile(id),
    assistant = (OWNED[id] || [])[0];
  return (
    <article className="person" style={{ ['--c' as string]: m.color }}>
      <button
        type="button"
        className="person-main"
        onClick={() => onPick(id)}
        aria-label={`${m.name} — kampüste göster`}
      >
        <span className="person-av">
          {m.name
            .split(' ')
            .map(s => s[0])
            .join('')
            .slice(0, 2)}
        </span>
        <span>
          <b>{m.name}</b>
          <small>{p?.role || m.role}</small>
        </span>
      </button>
      {p?.bio && <p>{p.bio}</p>}
      {assistant && id !== 'gorkem' && (
        <button type="button" className="assistant" onClick={() => onPick(assistant)}>
          <i style={{ background: NAMES[assistant].color }} />
          Asistanı: <b>{shortName(assistant)}</b>
        </button>
      )}
      {id === 'gorkem' && (
        <button type="button" className="assistant" onClick={() => onPick('yaver')}>
          <i style={{ background: NAMES.yaver.color }} />
          Yaver + {(OWNED.gorkem || []).length - 1} uzman ajan
        </button>
      )}
    </article>
  );
}

export default function LabPage() {
  const [filter, setFilter] = useState<Category | 'all'>('all');
  // #/lab/<id> opens the campus focused on that person (links from the team page)
  const [selected, setSelected] = useState<string | null>(() => {
    const id = location.hash.split('/')[2];
    return id && NAMES[id] ? id : null;
  });
  useEffect(() => {
    if (selected && location.hash.split('/')[2])
      setTimeout(() => document.getElementById('kampus')?.scrollIntoView({ block: 'start' }), 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [mission, setMission] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const m = MISSIONS.find(x => x.id === mission) || null;

  useEffect(() => {
    if (!playing || !m) return;
    const t = setInterval(
      () =>
        setStep(s => {
          if (s >= m.steps.length - 1) {
            setPlaying(false);
            return s;
          }
          return s + 1;
        }),
      2600
    );
    return () => clearInterval(t);
  }, [playing, m]);

  const show = (id: string) => {
    setSelected(id);
    document.getElementById('kampus')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const leads = PEOPLE.filter(p => p.team === 'ekip')
    .map(p => p.id)
    .filter(id => NAMES[id]);
  const interns = PEOPLE.filter(p => p.team === 'stajyer')
    .map(p => p.id)
    .filter(id => NAMES[id]);
  const fellows = ORDER.filter(id => NAMES[id].group === 'genel' && NAMES[id].kind === 'human');
  const agentsCount = ORDER.filter(id => NAMES[id].kind === 'agent').length;

  return (
    <>
      <section className="lab-hero wrap">
        <div>
          <span className="kicker violet">NEXA LAB · canlı kampüs</span>
          <h1>
            Ekip ve ajanlar
            <br />
            <span className="grad violet">aynı ofiste çalışıyor.</span>
          </h1>
        </div>
        <p className="lead">
          {ORDER.length - agentsCount} kişi, {agentsCount} ajan, 18 alan. Haritayı sürükle, tekerlekle yakınlaştır,
          birine tıkla — ne yaptığını gör, istersen takip et. Toplantılar, kahve molaları ve masa tenisi maçları gerçek
          zamanlı akıyor.
        </p>
      </section>

      <section id="kampus" className="campus-shell">
        <div className="campus-bar wrap-wide">
          <div className="chips" role="group" aria-label="Ekip filtresi">
            {FILTERS.map(f => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                className={filter === f.id ? 'on' : ''}
                onClick={() => setFilter(f.id)}
              >
                <i style={{ background: f.color }} />
                {f.label}
              </button>
            ))}
          </div>
          <button type="button" className="btn small gold" onClick={() => setSelected('gorkem')}>
            ◎ Görkem'i bul
          </button>
        </div>
        <div className="campus-frame wrap-wide">
          <Suspense fallback={<div className="campus-skeleton" />}>
            <Campus
              variant="full"
              filter={filter}
              selected={selected}
              onSelect={setSelected}
              route={m ? { steps: m.steps, current: step, color: m.color } : null}
            />
          </Suspense>
          {m && (
            <div className="route-hud" style={{ ['--c' as string]: m.color }} role="status">
              <span className="mono">
                {m.title} · {step + 1}/{m.steps.length}
              </span>
              <b>
                {NAMES[m.steps[step].id]?.name} <small>— {m.steps[step].label}</small>
              </b>
              <div className="row">
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStep(s => Math.max(0, s - 1));
                  }}
                  aria-label="Önceki adım"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (step >= m.steps.length - 1) setStep(0);
                    setPlaying(p => !p);
                  }}
                >
                  {playing ? 'Duraklat' : 'Oynat'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStep(s => Math.min(m.steps.length - 1, s + 1));
                  }}
                  aria-label="Sonraki adım"
                >
                  →
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMission(null);
                    setPlaying(false);
                  }}
                  aria-label="Rotayı kapat"
                >
                  ×
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="wrap missions">
        <header className="section-head">
          <span className="kicker violet">Görev akışı</span>
          <h2>Bir iş ekipte nasıl akıyor?</h2>
          <p className="muted">
            Bir senaryo seç; rota kampüste kişiden ajana çizilir, kamera adım adım takip eder. Örnek akışlardır — gerçek
            görevler commit ile eklenir.
          </p>
        </header>
        <div className="mission-grid">
          <div className="mission-list">
            {MISSIONS.map(x => (
              <button
                key={x.id}
                type="button"
                className={'mission' + (mission === x.id ? ' on' : '')}
                style={{ ['--c' as string]: x.color }}
                onClick={() => {
                  setMission(x.id);
                  setStep(0);
                  setPlaying(true);
                  document.getElementById('kampus')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                <span className="mono">{x.steps.length} adım</span>
                <b>{x.title}</b>
              </button>
            ))}
          </div>
          <div className="mission-detail">
            {m ? (
              <>
                <ol className="timeline">
                  {m.steps.map((s, i) => (
                    <li
                      key={i}
                      className={i < step ? 'past' : i === step ? 'now' : ''}
                      style={{ ['--c' as string]: m.color }}
                    >
                      <i />
                      <button
                        type="button"
                        onClick={() => {
                          setStep(i);
                          setPlaying(false);
                        }}
                      >
                        <b>{NAMES[s.id]?.name || s.id}</b>
                        <small>{s.label}</small>
                      </button>
                    </li>
                  ))}
                </ol>
                <div className="row">
                  <button type="button" className="btn small ghost" onClick={() => setStep(s => Math.max(0, s - 1))}>
                    ← Geri
                  </button>
                  <button
                    type="button"
                    className="btn small"
                    onClick={() => {
                      if (step >= m.steps.length - 1) setStep(0);
                      setPlaying(p => !p);
                    }}
                  >
                    {playing ? 'Duraklat' : 'Oynat'}
                  </button>
                  <button
                    type="button"
                    className="btn small ghost"
                    onClick={() => setStep(s => Math.min(m.steps.length - 1, s + 1))}
                  >
                    İleri →
                  </button>
                  <button
                    type="button"
                    className="btn small ghost"
                    onClick={() => {
                      setMission(null);
                      setPlaying(false);
                    }}
                  >
                    Kapat
                  </button>
                </div>
              </>
            ) : (
              <p className="muted">Soldan bir senaryo seç.</p>
            )}
          </div>
        </div>
      </section>

      <section className="wrap">
        <header className="section-head">
          <span className="kicker violet">Ekip</span>
          <h2>Kampüsün sakinleri.</h2>
          <p className="muted">
            Bir karta tıkla, kampüste o kişiye gidelim. LinkedIn, GitHub ve portföyler için{' '}
            <a href="#/ekip">Ekip & Stajyerler sayfası →</a>
          </p>
        </header>
        <h3 className="group-title">
          <i style={{ background: '#ffd166' }} />
          NEXA Ekip
        </h3>
        <div className="people">
          {leads.map(id => (
            <Person key={id} id={id} onPick={show} />
          ))}
        </div>
        <h3 className="group-title">
          <i style={{ background: '#38d9c0' }} />
          NEXA Stajyer
        </h3>
        <div className="people interns">
          {interns.map(id => (
            <Person key={id} id={id} onPick={show} />
          ))}
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <header className="section-head">
            <span className="kicker violet">Haftalık ritim</span>
            <h2>Her hafta aynı döngü, her hafta görünür iş.</h2>
          </header>
          <div className="rhythm">
            {RHYTHM.map(r => (
              <article key={r.title}>
                <span className="mono">{r.day}</span>
                <h3>{r.title}</h3>
                <p>{r.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap" id="fellowship">
        <div className="fellow">
          <div>
            <span className="kicker violet">Fellowship</span>
            <h2>Kampüste senin için boş masa var.</h2>
            <p>
              Fellowship, alana yeni girenler için staj öncesi hazırlık dönemi. 3 ay boyunca haftada 12–20 saatlik
              görevlerle (makale okuma, repo inceleme, ürün testi, AI incelemesi…) sektöre ısınırsın. Staja kabul
              alamayanlar da fellowship için kabul alabilir.
            </p>
            <FormLink kind="apply" preset="fellow" className="btn">
              Fellowship'e başvur →
            </FormLink>
          </div>
          <div className="seats" aria-label={`${FELLOW_SEATS} fellowship masası`}>
            {Array.from({ length: FELLOW_SEATS }).map((_, i) => (
              <button key={i} type="button" className="seat" onClick={() => show(fellows[i] || fellows[0])}>
                <span className="mono">Masa {i + 1}</span>
                <b>{fellows[i] ? 'Fellow ' + (i + 1) : 'Boş'}</b>
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
