import { N_MARK } from '../maket/plan';

const points = N_MARK.map(p => p.map(q => q.join(',')).join(' '));

/** The team's two-piece N mark with the wordmark. */
export default function Logo() {
  return (
    <span className="logo">
      <svg width="27" height="27" viewBox="-1 -3 104 106" aria-hidden="true">
        {points.map(p => (
          <polygon key={p} points={p} fill="currentColor" />
        ))}
      </svg>
      <b>NEXA</b>
    </span>
  );
}
