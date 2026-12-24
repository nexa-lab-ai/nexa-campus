import { STOPS } from '../maket/plan';
import { WORKS } from '../content/home';
import { PEOPLE, firstName } from '../content/team';

const GROUPS: Record<string, string> = {
  giris: 'Maket',
  isler: 'İşler',
  ekip: 'Ekip',
  bench: 'Bench',
  hafta: 'Hafta',
  basvur: 'Başvuru',
  iletisim: 'İletişim'
};
const nameOf = (id: string) => {
  const w = WORKS.find(x => x.id === id),
    p = PEOPLE.find(x => x.id === id),
    s = STOPS.find(x => x.id === id)!;
  return w?.name ?? (p ? firstName(p) : GROUPS[s.group]);
};

/** The mat's printed ruler, used as the page's table of contents: one tick per stop, a long tick where a part begins. */
export default function Ruler({ here, onGo }: { here: number; onGo: (id: string) => void }) {
  return (
    <nav className="ruler" aria-label="Maket durakları">
      <ol>
        {STOPS.map((s, i) => {
          const first = i === 0 || STOPS[i - 1].group !== s.group;
          return (
            <li key={s.id} className={(first ? 'first' : '') + (i === here ? ' here' : '') + (i ? '' : ' start')}>
              <button type="button" onClick={() => onGo(s.id)} aria-current={i === here ? 'step' : undefined}>
                <span className="ruler-name">{i === here ? nameOf(s.id) : first ? GROUPS[s.group] : nameOf(s.id)}</span>
                <i aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
