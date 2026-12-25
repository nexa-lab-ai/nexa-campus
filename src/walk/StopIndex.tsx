import type { Stop } from '../maket/plan';
import { nameOf } from './names';

/** Table of contents of the walk along the right edge: one tick per stop, a longer one where a part begins. */
export default function StopIndex({ stops, here, onGo }: { stops: Stop[]; here: number; onGo: (id: string) => void }) {
  return (
    <nav className={'index' + (here ? '' : ' away')} aria-label="Sayfadaki duraklar">
      <ol>
        {stops.map((s, i) => {
          const first = i === 0 || stops[i - 1].group !== s.group;
          return (
            <li key={s.id} className={(first ? 'first' : '') + (i === here ? ' here' : '')}>
              <button type="button" onClick={() => onGo(s.id)} aria-current={i === here ? 'step' : undefined}>
                <span>{nameOf(s.id)}</span>
                <i aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
