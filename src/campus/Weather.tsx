// Weather on the skyline windows: rain drops sliding down the glass (and, in winter, snow).
// Drawn as one light SVG over the back wall, clipped to each window; only mounted when it is not clear.
import { memo } from 'react';
import { OX, OY, WINDOWS } from './engine';
import type { Weather } from './daylight';

const W0 = 44,
  W1 = 120; // window glass, height above the floor
const at = (x: number, h: number) => [OX + x * 32, OY + x * 16 - h] as const; // back wall: y = 0

/** Small deterministic PRNG so every render (and every visitor) gets the same drops. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

const WindowWeather = memo(function WindowWeather({
  kind,
  width,
  height
}: {
  kind: Weather;
  width: number;
  height: number;
}) {
  if (kind === 'clear') return null;
  const r = rng(kind === 'rain' ? 11 : 29);
  return (
    <svg className={'campus-weather is-' + kind} width={width} height={height} aria-hidden="true">
      <defs>
        {WINDOWS.map(([x1, x2], i) => (
          <clipPath id={'cw' + i} key={i}>
            <polygon points={[at(x1, W0), at(x2, W0), at(x2, W1), at(x1, W1)].map(p => p.join(',')).join(' ')} />
          </clipPath>
        ))}
      </defs>
      {WINDOWS.map(([x1, x2], i) => {
        const n = Math.round((x2 - x1) * (kind === 'rain' ? 5 : 4));
        return (
          <g key={i} clipPath={`url(#cw${i})`}>
            <polygon
              className="wx-glass"
              points={[at(x1, W0), at(x2, W0), at(x2, W1), at(x1, W1)].map(p => p.join(',')).join(' ')}
            />
            {Array.from({ length: n }).map((_, k) => {
              const u = x1 + 0.1 + (x2 - x1 - 0.2) * r(),
                [X, Y] = at(u, W0 + 8 + (W1 - W0 - 8) * r());
              const style = {
                animationDuration: (1.4 + r() * 1.6).toFixed(2) + 's',
                animationDelay: (-r() * 3).toFixed(2) + 's'
              };
              return kind === 'rain' ? (
                <g key={k}>
                  <line className="wx-drop" x1={X} y1={Y} x2={X - 0.6} y2={Y + 10} style={style} />
                  <circle className="wx-bead" cx={X + 6 * (r() - 0.5)} cy={Y + 10 + 20 * r()} r={0.9 + r() * 0.8} />
                </g>
              ) : (
                <circle key={k} className="wx-flake" cx={X} cy={Y} r={1 + r() * 1.2} style={style} />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
});
export default WindowWeather;
