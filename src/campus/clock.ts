// Campus clock: the campus lives on Istanbul time (Europe/Istanbul, UTC+3 all year).
// For reviews and screenshots the clock can be pinned with ?at=2026-12-05T18:30 (Istanbul local time).
const TZ = 'Europe/Istanbul';

function pinnedOffset() {
  if (typeof location === 'undefined') return 0;
  const q = new URLSearchParams(location.search).get('at');
  if (!q) return 0;
  const t = Date.parse(/(z|[+-]\d\d:?\d\d)$/i.test(q) ? q : q + '+03:00');
  return Number.isFinite(t) ? t - Date.now() : 0;
}
const OFFSET = pinnedOffset();
export const clockNow = () => Date.now() + OFFSET;
export const clockPinned = OFFSET !== 0;

export type LocalTime = {
  year: number;
  month: number; // 1-12
  day: number;
  weekday: number; // 0 = Sunday … 6 = Saturday
  minutes: number; // minutes since local midnight, fractional
  doy: number; // day of year, 1-366
};

const FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  weekday: 'short',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
  hourCycle: 'h23'
});
const WD: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function istanbul(t = clockNow()): LocalTime {
  const p: Record<string, string> = {};
  for (const x of FMT.formatToParts(new Date(t))) p[x.type] = x.value;
  const year = +p.year,
    month = +p.month,
    day = +p.day;
  return {
    year,
    month,
    day,
    weekday: WD[p.weekday] ?? 0,
    minutes: +p.hour * 60 + +p.minute + +p.second / 60,
    doy: Math.round((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 0)) / 864e5)
  };
}

/** Sunrise and sunset in Istanbul (minutes since local midnight), NOAA-style approximation, ±5 min. */
export function sunTimes(doy: number) {
  const rad = Math.PI / 180,
    lat = 41.01,
    lon = 28.98;
  const decl = 23.44 * Math.sin(((2 * Math.PI) / 365) * (284 + doy));
  const cosH =
    (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(decl * rad)) /
    (Math.cos(lat * rad) * Math.cos(decl * rad));
  const half = (Math.acos(Math.max(-1, Math.min(1, cosH))) / rad / 15) * 60;
  const b = ((2 * Math.PI) / 364) * (doy - 81);
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const noon = 720 + (45 - lon) * 4 - eot; // UTC+3 → meridian 45°E
  return { rise: noon - half, set: noon + half };
}
