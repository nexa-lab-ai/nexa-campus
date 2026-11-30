import { TAAHHUT } from '../content/taahhutname';

/** Full commitment text in a scrollable box plus the required approval checkbox. */
export default function Taahhutname() {
  return (
    <div className="taahhut">
      <div className="taahhut-text" tabIndex={0} aria-label={TAAHHUT.title}>
        <h3>{TAAHHUT.title}</h3>
        <p className="muted">{TAAHHUT.intro}</p>
        <ol>
          {TAAHHUT.items.map(i => (
            <li key={i.t}>
              <b>{i.t}</b> — {i.p}
            </li>
          ))}
        </ol>
      </div>
      <label className="check">
        <input type="checkbox" name="taahhutname" required />
        <span>Gizlilik ve Çalışma Taahhütnamesi'ni okudum ve onaylıyorum. *</span>
      </label>
    </div>
  );
}
