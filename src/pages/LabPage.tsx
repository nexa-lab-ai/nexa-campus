import { lazy, Suspense, useEffect, useState } from 'react';
import Kesim from '../components/Kesim';
import { MISSIONS } from '../content/site';
import { TEAMS } from '../content/team';
import { NAMES, ORDER, ZONES, type Category } from '../campus/engine';

const Campus = lazy(() => import('../campus/Campus'));
const FILTERS: { id: Category | 'all'; label: string; color: string }[] = [
  { id: 'all', label: 'Tüm ofis', color: '#ffffff' },
  ...TEAMS.map(t => ({ id: t.id, label: t.label, color: t.color })),
  { id: 'asistan', label: 'Ajanlar', color: '#9d8cff' }
];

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

  const agentsCount = ORDER.filter(id => NAMES[id].kind === 'agent').length;

  return (
    <>
      <section className="wrap page-head lab-head">
        <Kesim as="h1" max={104} lines={['Canlı ofis']} />
        <p className="lead">
          {ORDER.length - agentsCount} kişi, {agentsCount} ajan ve {ZONES.length} oda. Haritayı sürükle, tekerlekle
          yakınlaştır, birine tıkla. Buradaki yürüyüşler ve toplantılar simülasyondur; “canlı” etiketi görünen ajan o
          sırada gerçekten çalışıyordur.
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
          <button type="button" className="btn small" onClick={() => setSelected('gorkem')}>
            Görkem’i bul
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
                {NAMES[m.steps[step].id]?.name} <small>{m.steps[step].label}</small>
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
        <h2>Örnek bir iş nasıl dolaşır?</h2>
        <p className="lead">
          Bir senaryo seç: iş, ofiste kişiden ajana adım adım çizilir. Bunlar örnektir, gerçek görev kaydı değildir.
        </p>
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
                    Geri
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
                    İleri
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
    </>
  );
}
