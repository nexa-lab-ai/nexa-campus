// Day cycle for the campus: sky colour, how dark it is, warm sunset tint and how many lights are on,
// all from the real sun times in Istanbul. Weather is a light, deterministic "now and then" roll per hour.
import { istanbul, sunTimes, type LocalTime } from './clock';

export type Weather = 'clear' | 'rain' | 'snow';
export type Daylight = {
  sky: string;
  dark: number; // 0 day … 1 night (night overlay)
  tint: number; // 0 … 1 warm dawn / sunset glow
  lights: number; // 0 … 1 share of city windows, desk and floor lamps that are on
  phase: 'gece' | 'şafak' | 'sabah' | 'gündüz' | 'gün batımı' | 'akşam';
  weather: Weather;
  local: LocalTime;
  rise: number;
  set: number;
};

const NIGHT = '#141c45';
/** December–January: the campus winter theme (tree in the lounge, snow on the windows, hot chocolate). */
export const winterMonth = (m: number) => m === 12 || m === 1;
const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
function mix(a: string, b: string, t: number) {
  const A = hex(a),
    B = hex(b);
  return (
    '#' +
    A.map((v, i) =>
      Math.round(v + (B[i] - v) * t)
        .toString(16)
        .padStart(2, '0')
    ).join('')
  );
}
/** 0 before a, 1 after b, smooth in between. */
function ramp(m: number, a: number, b: number) {
  const t = Math.max(0, Math.min(1, (m - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
function bump(m: number, c: number, w: number) {
  return Math.max(0, 1 - Math.abs(m - c) / w);
}

function override(): Weather | null {
  if (typeof location === 'undefined') return null;
  const w = new URLSearchParams(location.search).get('weather');
  return w === 'rain' || w === 'snow' || w === 'clear' ? w : null;
}
const FORCED = override();

/** Rain roughly one hour in six (snow in December and January). Deterministic per hour, so every visitor
 *  sees the same weather. */
function weatherAt(l: LocalTime): Weather {
  if (FORCED) return FORCED;
  let h = l.year * 372 + l.month * 31 + l.day;
  h = (h * 24 + Math.floor(l.minutes / 60)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  const r = ((h ^ (h >>> 15)) >>> 0) % 100;
  if (r >= 17) return 'clear';
  return winterMonth(l.month) ? 'snow' : 'rain';
}

export function daylight(t?: number): Daylight {
  const local = istanbul(t);
  const { rise, set } = sunTimes(local.doy);
  const m = local.minutes;
  const keys: [number, string][] = [
    [-1, NIGHT],
    [rise - 70, NIGHT],
    [rise - 35, '#2c2f66'],
    [rise, '#e59a86'],
    [rise + 40, '#a9c8ee'],
    [rise + 120, '#8fbaf0'],
    [set - 120, '#8fbaf0'],
    [set - 50, '#f0b66e'],
    [set - 10, '#ec7a52'],
    [set + 25, '#6a4a8c'],
    [set + 60, '#283066'],
    [set + 95, NIGHT],
    [1441, NIGHT]
  ];
  let sky = NIGHT;
  for (let i = 1; i < keys.length; i++)
    if (m <= keys[i][0]) {
      const [a, ca] = keys[i - 1],
        [b, cb] = keys[i];
      sky = mix(ca, cb, (m - a) / (b - a));
      break;
    }
  const noon = (rise + set) / 2;
  const dark = m < noon ? 1 - ramp(m, rise - 30, rise + 30) : ramp(m, set - 10, set + 70);
  const lights = m < noon ? 1 - ramp(m, rise - 20, rise + 45) : ramp(m, set - 40, set + 50);
  const tint = Math.min(1, bump(m, set, 65) + 0.6 * bump(m, rise, 45));
  const weather = weatherAt(local);
  if (weather !== 'clear') sky = mix(sky, weather === 'snow' ? '#c7cfdf' : '#6f7c98', 0.45 * (1 - dark));
  const phase =
    dark > 0.85
      ? 'gece'
      : m < noon
        ? m < rise + 15
          ? 'şafak'
          : m < 690
            ? 'sabah'
            : 'gündüz'
        : m < set - 60
          ? 'gündüz'
          : m < set + 20
            ? 'gün batımı'
            : 'akşam';
  return { sky, dark, tint: weather === 'clear' ? tint : tint * 0.4, lights, phase, weather, local, rise, set };
}
