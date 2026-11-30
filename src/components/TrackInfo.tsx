import { TRACKS, type Track } from '../content/program';

/** What one track (Fellowship or Stajyer) means: facts, rules and, for fellows, a few sample tasks. */
export default function TrackInfo({ track }: { track: Track }) {
  const t = TRACKS[track];
  return (
    <section className="track-info" style={{ ['--c' as string]: t.color }} aria-label={t.title}>
      <dl className="facts-grid">
        {t.facts.map(f => (
          <div key={f.k}>
            <dt>{f.k}</dt>
            <dd>{f.v}</dd>
          </div>
        ))}
      </dl>
      <ul className="track-points">
        {t.points.map(p => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      {t.tasks && (
        <div className="track-tasks">
          <span className="mono">Örnek görevler</span>
          <div>
            {t.tasks.map(x => (
              <span key={x} className="task-chip">
                {x}
              </span>
            ))}
            <span className="task-chip more">ve benzerleri</span>
          </div>
        </div>
      )}
      <p className="program-note">{t.note}</p>
    </section>
  );
}
