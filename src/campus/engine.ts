// NEXA Campus simulation engine: walkable grid + A*, activities, meetings and depth sorting.
// Pure TypeScript, no React. The UI calls tick() on an interval and reads the state.
import RAW from './data.json';
import TEAM from '../content/team.json';
import { clockNow, istanbul } from './clock';
import { ACTION_EMOJI, ACTION_TEXT, isFresh, type LiveSnapshot, type LiveStatus } from './live';

type Pt = [number, number];
type Spot = { pt: Pt; app: Pt; sit: { elev: number; back: boolean } | null; kind: string; zone: string };
type Zone = { name: string; color: string; r: [number, number, number, number]; c: [number, number]; w: number };
export type Kind = 'human' | 'agent';
/** Campus groups: Görkem and his agents, each NEXA Partner with their assistant, the stajyer room, the fellowship office. */
export type Group = 'gorkem' | 'mehmet' | 'emirhan' | 'talha' | 'partner1' | 'partner2' | 'partner3' | 'nexa' | 'genel';
export type Member = {
  id: string;
  name: string;
  role: string;
  group: Group;
  color: string;
  kind: Kind;
  owner: string;
  mode: 'live' | 'commit';
};
export type Look = { skin: string; hair: string; style: string; acc: string };
export type Agent = {
  id: string;
  spot: string;
  act: string;
  x: number;
  y: number;
  path: Pt[];
  until: number;
  carry?: 'cup' | 'laptop' | null;
  group?: string | null;
  room?: string;
  wait?: number;
};
/** Robot vacuums (Pırıl, Işıl, Şimşek): each cleans its own part of the office and returns to its dock. */
export type Bot = { id: string; x: number; y: number; path: Pt[]; until: number; dir: 1 | -1 };
/** Office cats (Tarçın, Pamuk, Fıstık): nap at home, wander their favourite spots, drop by people's desks. */
export type Cat = {
  id: string;
  x: number;
  y: number;
  path: Pt[];
  until: number;
  dir: 1 | -1;
  spot: string | null;
  pose: 'walk' | 'sit' | 'sleep';
  /** whose desk it is walking to */
  visit?: string | null;
};
/** A paper plane Yaver sends to someone's desk: a new task (simulation). */
export type Plane = {
  id: string;
  from: Pt;
  to: Pt;
  target: string;
  at: number;
  dur: number;
  landed?: boolean;
  /** live: an agent finished a real task and reports back (flies the other way, green) */
  done?: boolean;
};
export type FeedItem = { id: string; time: string; who: string; text: string; color: string };
export type Meeting = { id: string; room: string; title: string; color: string; end: number };
export type Banner = { title: string; text: string; color: string; at: number } | null;

const DATA = RAW as unknown as {
  origin: [number, number];
  stage: [number, number];
  map: [number, number];
  mini: { w: number; h: number; s: number; zones: { pts: Pt[]; color: string; base?: boolean }[] };
  obst: [number, number, number, number][];
  big: [number, number, number, number, number][];
  spots: Record<string, Spot>;
  roster: [string, string, string, Group, string, Kind, string, 'live' | 'commit'][];
  home: Record<string, string>;
  look: Record<string, Look>;
  zones: Zone[];
  windows: [number, number][];
  sceneVersion: string;
  pets: {
    bots: { id: string; name: string; led: string }[];
    cats: {
      id: string;
      name: string;
      color: string;
      dark: string;
      belly: string;
      home: string;
      spots: string[];
      desks: boolean;
    }[];
  };
};

export const TW = 32,
  TH = 16;
export const [OX, OY] = DATA.origin;
export const [SW, SH] = DATA.stage;
export const MINI = DATA.mini;
export const ZONES = DATA.zones;
/** Changes whenever the generated scene changes; the scene is fetched as scene.json?v=<this>. */
export const SCENE_VERSION = DATA.sceneVersion;
export const SPOTS = DATA.spots;
export const HOME = DATA.home;
export const LOOK = DATA.look;
/** Skyline windows on the back wall: [x1, x2] in tiles, glass from height 44 to 120. */
export const WINDOWS = DATA.windows;
export const BOTS = DATA.pets.bots;
export const CATS = DATA.pets.cats;
const BOT_OF = Object.fromEntries(BOTS.map(b => [b.id, b]));
const CAT_OF = Object.fromEntries(CATS.map(c => [c.id, c]));
const HANGOUT: Record<string, string> = {
  kafe: 'coffee',
  oyun: 'play',
  spor: 'gym',
  kutuphane: 'lounge',
  lounge: 'lounge',
  war: 'war'
};
const FAV: Record<string, string> = {};
export function iso(x: number, y: number) {
  return { X: OX + (x - y) * TW, Y: OY + (x + y) * TH };
}

export const NAMES: Record<string, Member> = {};
export const ORDER: string[] = [];
export const OWNED: Record<string, string[]> = {};
for (const r of DATA.roster) {
  NAMES[r[0]] = { id: r[0], name: r[1], role: r[2], group: r[3], color: r[4], kind: r[5], owner: r[6], mode: r[7] };
  ORDER.push(r[0]);
  if (r[5] === 'agent' && r[6] !== r[0]) (OWNED[r[6]] = OWNED[r[6]] || []).push(r[0]);
}
// Form answers in team.json personalise the campus: character look, colour, favourite break spot, assistant name.
type TeamEntry = {
  id: string;
  team?: string;
  name?: string;
  consent?: boolean;
  avatar?: { style?: string; acc?: string; color?: string };
  hangout?: string;
  assistant?: string;
  assistantName?: string;
};
const TEAM_OF: Record<string, string> = {};
for (const p of (TEAM as { people: TeamEntry[] }).people) {
  if (p.team) TEAM_OF[p.id] = p.team;
  if (!NAMES[p.id] || !p.consent) continue;
  if (p.name) NAMES[p.id].name = p.name;
  const a = p.avatar || {};
  if (a.style || a.acc)
    LOOK[p.id] = { ...LOOK[p.id], ...(a.style ? { style: a.style } : {}), ...(a.acc ? { acc: a.acc } : {}) };
  if (a.color && /^#[0-9a-f]{6}$/i.test(a.color)) NAMES[p.id].color = a.color;
  if (p.hangout && HANGOUT[p.hangout]) FAV[p.id] = HANGOUT[p.hangout];
  if (p.assistant && p.assistantName && NAMES[p.assistant]) NAMES[p.assistant].name = p.assistantName;
}
export type Category = 'ekip' | 'partner' | 'stajyer' | 'fellow' | 'asistan';
/** Site-level grouping used by the filters: NEXA Ekip, Partner, Stajyer, Fellow, Asistanlar (team.json decides). */
export function category(id: string): Category {
  const m = NAMES[id];
  if (m.kind === 'agent') return 'asistan';
  const t = TEAM_OF[id];
  if (t === 'ekip' || t === 'partner' || t === 'stajyer' || t === 'fellow') return t;
  return m.group === 'nexa' ? 'stajyer' : m.group === 'genel' ? 'fellow' : m.group === 'gorkem' ? 'ekip' : 'partner';
}
// Live office: the latest snapshot of live_status (shared by every engine on the page).
let LIVE: LiveSnapshot = {};
/** Fresh live status of a roster agent (updated_at < 2 min, not offline), else null. Real time, not the campus clock. */
export function liveOf(id: string, real = Date.now()): LiveStatus | null {
  const s = LIVE[id];
  return NAMES[id]?.kind === 'agent' && isFresh(s, real) ? s : null;
}
/** Name to show: while an agent is live its live_slots.display_name (e.g. Friday) replaces the roster name. */
export function displayName(id: string) {
  return liveOf(id)?.name || NAMES[id].name;
}
export function shortName(id: string) {
  const m = NAMES[id];
  if (m.kind === 'agent') return displayName(id);
  // "Partner 1" stays whole: its second word is the number that tells the partners apart
  return /^\S+ \D/.test(m.name) ? m.name.split(' ')[0] : m.name;
}
/** Partner rooms carry the partner's name: the campus room list shows them as one "NEXA Partner" wing instead. */
export const PARTNER_ZONES = new Set(
  Object.keys(NAMES)
    .filter(id => NAMES[id].kind === 'human' && category(id) === 'partner')
    .map(id => NAMES[id].name)
);
const wingZones = ZONES.filter(z => PARTNER_ZONES.has(z.name));
const wingRect = [0, 1, 2, 3].map(k => (k < 2 ? Math.min : Math.max)(...wingZones.map(z => z.r[k])));
export const PARTNER_WING = {
  name: 'NEXA Partner',
  color: wingZones[0]?.color || '#ff8fb1',
  /** stage point the camera centres on: the middle of the wing's rooms */
  c: [0, 1].map(k => wingZones.reduce((s, z) => s + z.c[k], 0) / Math.max(1, wingZones.length)) as [number, number],
  w: (wingRect[2] - wingRect[0] + wingRect[3] - wingRect[1]) * 32,
  zones: ZONES.flatMap((z, i) => (PARTNER_ZONES.has(z.name) ? [i] : []))
};

// ---------- walkable grid + A* (binary heap) ----------
const CELL = 0.25,
  PAD = 0.2;
const [MAPW, MAPH] = DATA.map;
export const GW = Math.ceil(MAPW / CELL),
  GH = Math.ceil(MAPH / CELL);
export const BLOCK = new Uint8Array(GW * GH);
for (let gy = 0; gy < GH; gy++)
  for (let gx = 0; gx < GW; gx++) {
    const cx = (gx + 0.5) * CELL,
      cy = (gy + 0.5) * CELL;
    if (cx < 0.25 || cy < 0.25 || cx > MAPW - 0.25 || cy > MAPH - 0.25) BLOCK[gy * GW + gx] = 1;
  }
for (const o of DATA.obst) {
  const x1 = Math.max(0, Math.floor((o[0] - PAD) / CELL)),
    x2 = Math.min(GW - 1, Math.floor((o[2] + PAD) / CELL));
  const y1 = Math.max(0, Math.floor((o[1] - PAD) / CELL)),
    y2 = Math.min(GH - 1, Math.floor((o[3] + PAD) / CELL));
  for (let gy = y1; gy <= y2; gy++)
    for (let gx = x1; gx <= x2; gx++) {
      const cx = (gx + 0.5) * CELL,
        cy = (gy + 0.5) * CELL;
      if (cx > o[0] - PAD && cx < o[2] + PAD && cy > o[1] - PAD && cy < o[3] + PAD) BLOCK[gy * GW + gx] = 1;
    }
}
export function cellOf(p: Pt): Pt {
  return [
    Math.max(0, Math.min(GW - 1, Math.floor(p[0] / CELL))),
    Math.max(0, Math.min(GH - 1, Math.floor(p[1] / CELL)))
  ];
}
function centerOf(i: number): Pt {
  return [((i % GW) + 0.5) * CELL, (Math.floor(i / GW) + 0.5) * CELL];
}
function nearestFree(c: Pt): Pt {
  if (!BLOCK[c[1] * GW + c[0]]) return c;
  for (let r = 1; r < 10; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const x = c[0] + dx,
          y = c[1] + dy;
        if (x >= 0 && y >= 0 && x < GW && y < GH && !BLOCK[y * GW + x]) return [x, y];
      }
  return c;
}
// Smoothing samples thousands of points on a long route. Index the static
// footprints once, including the largest clearance used by the simulation.
const BUCKET = 2;
const bucketCols = Math.ceil(MAPW / BUCKET);
const footprintBuckets = new Map<number, typeof DATA.obst>();
for (const obstacle of DATA.obst) {
  const [left, top, right, bottom] = obstacle;
  for (let y = Math.max(0, Math.floor((top - PAD) / BUCKET)); y <= Math.floor((bottom + PAD) / BUCKET); y++)
    for (
      let x = Math.max(0, Math.floor((left - PAD) / BUCKET));
      x <= Math.min(bucketCols - 1, Math.floor((right + PAD) / BUCKET));
      x++
    ) {
      const key = y * bucketCols + x;
      const bucket = footprintBuckets.get(key);
      if (bucket) bucket.push(obstacle);
      else footprintBuckets.set(key, [obstacle]);
    }
}
export function clearPt(p: Pt, m: number) {
  if (p[0] < 0.2 || p[1] < 0.2 || p[0] > MAPW - 0.2 || p[1] > MAPH - 0.2) return false;
  const key = Math.floor(p[1] / BUCKET) * bucketCols + Math.floor(p[0] / BUCKET);
  const obstacles = m <= PAD ? footprintBuckets.get(key) : DATA.obst;
  if (!obstacles) return true;
  for (const o of obstacles) if (p[0] > o[0] - m && p[0] < o[2] + m && p[1] > o[1] - m && p[1] < o[3] + m) return false;
  return true;
}
function lineFree(a: Pt, b: Pt) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (!clearPt([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], 0.1)) return false;
  }
  return true;
}
const G = new Float64Array(GW * GH),
  FROM = new Int32Array(GW * GH),
  SEEN = new Int32Array(GW * GH),
  CLOSED = new Int32Array(GW * GH);
let STAMP = 0;
function astar(from: Pt, to: Pt): Pt[] | null {
  const s = nearestFree(cellOf(from)),
    g = nearestFree(cellOf(to)),
    si = s[1] * GW + s[0],
    gi = g[1] * GW + g[0];
  STAMP++;
  const heap: number[] = [],
    hf: number[] = [];
  const push = (i: number, f: number) => {
    heap.push(i);
    hf.push(f);
    let k = heap.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (hf[p] <= hf[k]) break;
      [heap[p], heap[k]] = [heap[k], heap[p]];
      [hf[p], hf[k]] = [hf[k], hf[p]];
      k = p;
    }
  };
  const pop = () => {
    const top = heap[0],
      li = heap.pop()!,
      lf = hf.pop()!;
    if (heap.length) {
      heap[0] = li;
      hf[0] = lf;
      let k = 0;
      const n = heap.length;
      for (;;) {
        const l = 2 * k + 1,
          r = l + 1;
        let m = k;
        if (l < n && hf[l] < hf[m]) m = l;
        if (r < n && hf[r] < hf[m]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]];
        [hf[m], hf[k]] = [hf[k], hf[m]];
        k = m;
      }
    }
    return top;
  };
  SEEN[si] = STAMP;
  G[si] = 0;
  FROM[si] = -1;
  push(si, 0);
  while (heap.length) {
    const cur = pop();
    if (CLOSED[cur] === STAMP) continue;
    CLOSED[cur] = STAMP;
    if (cur === gi) break;
    const cx = cur % GW,
      cy = (cur - cx) / GW,
      cg = G[cur];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx,
          ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const ni = ny * GW + nx;
        if (BLOCK[ni] || CLOSED[ni] === STAMP) continue;
        if (dx && dy && (BLOCK[cy * GW + nx] || BLOCK[ny * GW + cx])) continue;
        const ng = cg + (dx && dy ? 1.4142 : 1);
        if (SEEN[ni] !== STAMP || ng < G[ni] - 1e-6) {
          SEEN[ni] = STAMP;
          G[ni] = ng;
          FROM[ni] = cur;
          const hx = Math.abs(g[0] - nx),
            hy = Math.abs(g[1] - ny);
          push(ni, ng + Math.max(hx, hy) + 0.4142 * Math.min(hx, hy));
        }
      }
  }
  if (SEEN[gi] !== STAMP) return null;
  const out: Pt[] = [];
  let c = gi;
  while (c !== -1) {
    out.push(centerOf(c));
    c = FROM[c];
  }
  return out.reverse();
}
function smooth(pts: Pt[]) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  let i = 0;
  while (i < pts.length - 1) {
    let j = Math.min(pts.length - 1, i + 40);
    while (j > i + 1 && !lineFree(pts[i], pts[j])) j--;
    out.push(pts[j]);
    i = j;
  }
  return out;
}
const STEP = 0.75;
function steps(pts: Pt[]) {
  const out: Pt[] = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i],
      n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP));
    for (let k = 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}
export function routeFrom(pos: Pt | null, fromKey: string | null, toKey: string): Pt[] | null {
  const b = SPOTS[toKey],
    start = fromKey ? SPOTS[fromKey].app : pos!;
  const path = astar(start, b.app);
  if (!path) return null;
  let chain: Pt[] = [fromKey ? SPOTS[fromKey].pt : pos!, start, ...smooth(path), b.app];
  chain = chain.filter((p, i) => i === 0 || Math.hypot(p[0] - chain[i - 1][0], p[1] - chain[i - 1][1]) > 0.01);
  const pts = steps(chain);
  if (Math.hypot(b.pt[0] - b.app[0], b.pt[1] - b.app[1]) > 0.01) pts.push(b.pt);
  return pts;
}

// ---------- activities & meetings ----------
const ACTS: Record<string, { prefix: string[]; label: string; going: string }> = {
  coffee: { prefix: ['coffee:'], label: 'Kafede', going: 'Kafeye gidiyor' },
  lounge: { prefix: ['lounge:', 'lib:', 'cozy:'], label: 'Lounge’da dinleniyor', going: 'Lounge’a gidiyor' },
  play: { prefix: ['play:arcade', 'play:bean', 'play:fish'], label: 'Oyun alanında', going: 'Oyun alanına gidiyor' },
  gym: { prefix: ['gym:'], label: 'Spor salonunda', going: 'Spor salonuna gidiyor' },
  war: { prefix: ['war:'], label: 'War room’da', going: 'War room’a gidiyor' },
  lab: { prefix: ['lab:rack'], label: 'Sunucu odasında', going: 'Laboratuvara gidiyor' },
  walk: { prefix: ['walk:'], label: 'Koridorda yürüyüş', going: 'Yürüyor' }
};
const WEIGHTS: Record<string, Record<string, number>> = {
  base: { work: 50, coffee: 12, lounge: 7, play: 6, gym: 5, walk: 7, war: 3, lab: 2 },
  gorkem: { work: 88, coffee: 6, lounge: 1, play: 0, gym: 0, walk: 1, war: 0, lab: 0 },
  nexa: { war: 6, coffee: 14 },
  genel: { lab: 5, play: 8 },
  human: { coffee: 16, lounge: 9, gym: 7 }
};
const meetingSeats = (room: string) => Object.keys(SPOTS).filter(key => key.startsWith(`meet:${room}:`));
export const ROOMS: Record<string, { name: string; zone: string; seats: string[] }> = Object.fromEntries(
  [
    ['board', 'Boardroom', 'Boardroom'],
    ['t2', 'Toplantı odası', 'Toplantı odası'],
    ['standup', 'Görkem’in ekibi', 'Görkem · ajanlar'],
    ['amfi', 'Amfi', 'Amfi'],
    ['focus', 'Araştırma okuma saati', 'Kütüphane'],
    ['nexa', 'Stajyer toplantısı', 'NEXA stajyer odası'],
    ['fellow', 'Fellowship köşesi', 'Fellowship & genel'],
    ['mehmet', 'Mehmet’in odası', 'Mehmet Sağdıç'],
    ['emirhan', 'Emirhan’ın odası', 'Emirhan Kocaker'],
    ['talha', 'Talha’nın odası', 'Talha İşler']
  ].map(([id, name, zone]) => [id, { name, zone, seats: meetingSeats(id) }])
);
const ofGroup = (g: Group, kind?: Kind) =>
  ORDER.filter(id => NAMES[id].group === g && (!kind || NAMES[id].kind === kind));
const fellows = () => ofGroup('genel', 'human');
const EVENTS: { title: string; room: string; ids: () => string[]; color: string; rare?: boolean }[] = [
  {
    title: 'NEXA Partner buluşması',
    room: 'board',
    ids: () => ['gorkem', 'yaver', 'mehmet', 'emirhan', 'talha', 'atlas', 'nova'],
    color: '#ff9f6b'
  },
  { title: 'Strateji toplantısı', room: 'standup', ids: () => ofGroup('gorkem'), color: '#ffd166' },
  {
    title: 'Demo günü',
    room: 'amfi',
    ids: () => ['gorkem', 'yaver', ...ofGroup('nexa', 'human'), ...fellows(), 'forge', 'pixel', 'echo'],
    color: '#f4a259',
    rare: true
  },
  { title: 'NEXA stajyer toplantısı', room: 'nexa', ids: () => ofGroup('nexa'), color: '#38d9c0' },
  {
    title: 'NEXA × Görkem',
    room: 't2',
    ids: () => ['gorkem', 'venture', ...ofGroup('nexa')],
    color: '#38d9c0',
    rare: true
  },
  {
    title: 'Fellowship oryantasyonu',
    room: 't2',
    ids: () => [...fellows(), 'tensor', 'forge'],
    color: '#aab3d9'
  },
  { title: 'Genel ofis sync', room: 'board', ids: () => ofGroup('genel', 'agent'), color: '#5b9cff' },
  {
    title: 'Araştırma okuma saati',
    room: 'focus',
    ids: () => ['tensor', 'gradient', 'sigma', 'quark', 'neuron'],
    color: '#7ee0ff'
  },
  { title: 'Mehmet · Atlas brifingi', room: 'mehmet', ids: () => ['mehmet', 'atlas'], color: '#ff8a5b' },
  { title: 'Emirhan · Nova brifingi', room: 'emirhan', ids: () => ['emirhan', 'nova'], color: '#5be3a0' },
  {
    title: 'Fellow mentorluğu',
    room: 'fellow',
    ids: () => {
      const f = fellows();
      return [f[Math.floor(Math.random() * f.length)], 'docker'];
    },
    color: '#aab3d9'
  }
];
/** Weekly rhythm on the real (Istanbul) calendar: Friday is assignment day (Boardroom), Sunday is presentation day (Amfi).
 *  On that day the room hosts the matching meeting much more often and the campus shows a badge. */
export type DayEvent = { title: string; badge: string; day: string; room: string; color: string; ids: () => string[] };
export const DAY_EVENTS: Record<number, DayEvent> = {
  5: {
    title: 'Ödevlendirme',
    badge: 'Ödevlendirme günü',
    day: 'Cuma',
    room: 'board',
    color: '#ffd166',
    ids: () => ['gorkem', 'yaver', ...ofGroup('nexa', 'human'), ...fellows()]
  },
  0: {
    title: 'Sunum günü',
    badge: 'Sunum günü',
    day: 'Pazar',
    room: 'amfi',
    color: '#ff7ec8',
    ids: () => ['gorkem', 'mehmet', 'emirhan', 'talha', ...ofGroup('nexa', 'human'), ...fellows()]
  }
};
export const dayEvent = (t: number): DayEvent | null => DAY_EVENTS[istanbul(t).weekday] || null;

const weightsFor = (id: string) => {
  const m = NAMES[id];
  const w = { ...WEIGHTS.base, ...(WEIGHTS[m.group] || {}), ...(m.kind === 'human' ? WEIGHTS.human : {}) };
  if (FAV[id]) w[FAV[id]] = (w[FAV[id]] || 0) + 20;
  return w;
};
function pickW(w: Record<string, number>) {
  let t = 0;
  for (const k in w) t += w[k];
  let r = Math.random() * t;
  for (const k in w) {
    r -= w[k];
    if (r <= 0) return k;
  }
  return 'work';
}
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pad2 = (n: number) => (n < 10 ? '0' : '') + n;
/** HH:MM in Istanbul time (the campus clock). */
export const hm = (t: number) => {
  const m = Math.floor(istanbul(t).minutes);
  return pad2(Math.floor(m / 60)) + ':' + pad2(m % 60);
};
export function zoneOf(x: number, y: number) {
  for (let i = 0; i < ZONES.length; i++) {
    const z = ZONES[i].r;
    if (x >= z[0] && x <= z[2] && y >= z[1] && y <= z[3]) return i;
  }
  return -1;
}

/** Little speech bubble shown when someone arrives somewhere (☕ at the café, 🏓 at the table …). */
function arrivalEmoji(a: Agent): string | null {
  const k = a.spot;
  switch (a.act) {
    case 'coffee':
      return '☕';
    case 'play':
      return k.includes('ping')
        ? '🏓'
        : k.includes('foo')
          ? '⚽'
          : k.includes('arcade')
            ? '🕹️'
            : k.includes('fish')
              ? '🐠'
              : '🎮';
    case 'gym':
      return k.includes('hoop') ? '🏀' : '💪';
    case 'lounge':
      return k.startsWith('lib:') ? '📖' : '🛋️';
    case 'lab':
      return '🔬';
    case 'war':
      return '📈';
    case 'meeting':
    case 'talk':
      return '💬';
    case 'visit':
      return '🤝';
    case 'work':
      return NAMES[a.id].kind === 'human' ? '💻' : null;
    default:
      return null;
  }
}

const botSpots = (id: string) => Object.keys(SPOTS).filter(k => k.startsWith(`bot:${id}:`));
const CAT_SAYS: Record<string, string> = {
  'cat:tarcin:bed': 'şöminenin önünde kıvrılıp uyudu.',
  'cat:tarcin:tree': 'kedi ağacının tepesine çıktı.',
  'cat:tarcin:bowl': 'mama kabının başında.',
  'cat:pamuk:bed': 'kütüphanenin penceresinde güneşleniyor.',
  'cat:fistik:tree': 'akvaryumun yanındaki kedi ağacına tırmandı.',
  'cat:visit:kafe': 'kafede kendine bir köşe buldu.',
  'cat:visit:lounge': 'lounge’da çam ağacının dibinde dinleniyor.',
  'cat:visit:kutuphane': 'kütüphanede sessizce dolaşıyor.',
  'cat:visit:oyun': 'oyun alanında top peşinde.',
  'cat:visit:spor': 'spor salonunda koşu bantlarını izliyor.'
};

export class CampusEngine {
  agents: Agent[];
  bots: Bot[];
  cats: Cat[];
  /** id -> emoji and until when it shows (purely visual, simulation only) */
  bubbles: Record<string, { e: string; until: number }> = {};
  planes: Plane[] = [];
  /** id -> until when the "task done" sparkle shows (live only) */
  glow: Record<string, number> = {};
  private nextPlane: number;
  feed: FeedItem[];
  meetings: Meeting[] = [];
  banner: Banner = null;
  nextGroup: number;
  nextPair: number;
  private dayKick = true;

  constructor(now = clockNow()) {
    const START: Record<string, string> = {
      echo: 'play:arcade0',
      palette: 'coffee:t0s0',
      kernel: 'coffee:t0s1',
      kutay: 'coffee:t1s0',
      mustafa: 'coffee:t1s1',
      ledger: 'war:stand0',
      sigma: 'lab:rack2',
      socket: 'gym:tread1',
      gozde: 'cozy:0',
      pixel: 'lounge:a2',
      nova: 'coffee:counter0',
      patch: 'play:bean1',
      tuana: 'walk:2',
      sedat: 'gym:tread0'
    };
    this.agents = ORDER.map(id => {
      const key = START[id] || HOME[id],
        p = SPOTS[key].pt;
      let act = 'work';
      if (START[id]) for (const k in ACTS) if (ACTS[k].prefix.some(pf => key.startsWith(pf))) act = k;
      return { id, spot: key, act, x: p[0], y: p[1], path: [], until: now + rand(4000, 40000) };
    });
    this.feed = [
      {
        id: 'f0',
        time: hm(now),
        who: 'Yaver',
        text: 'kampüsü açtı — ' + ORDER.length + ' kişi ve ajan vardiyada.',
        color: '#b3a6ff'
      }
    ];
    this.bots = BOTS.map((b, i) => {
      const p = SPOTS[`bot:${b.id}:dock`].pt;
      return { id: b.id, x: p[0], y: p[1], path: [], until: now + 3000 + i * 2500, dir: 1 };
    });
    this.cats = CATS.map(c => {
      const p = SPOTS[c.home].pt;
      return {
        id: c.id,
        x: p[0],
        y: p[1],
        path: [],
        until: now + rand(12000, 30000),
        dir: 1,
        spot: c.home,
        pose: 'sleep'
      };
    });
    this.nextGroup = now + 7000;
    this.nextPlane = now + 9000;
    this.nextPair = now + 6000;
  }

  private log(who: string, text: string, color: string, now: number) {
    this.feed = [{ id: 'f' + now + Math.random(), time: hm(now), who, text, color }, ...this.feed].slice(0, 6);
  }
  private go(a: Agent, key: string, act: string, until: number): Agent {
    const path = a.path.length ? routeFrom([a.x, a.y], null, key) : routeFrom(null, a.spot, key);
    if (!path) return a;
    const carry =
      act === 'coffee' ? 'cup' : act === 'meeting' || act === 'war' ? 'laptop' : a.act === 'coffee' ? 'cup' : null;
    return { ...a, spot: key, act, path, until, carry };
  }

  tick(now = clockNow()) {
    const used: Record<string, string> = {};
    for (const a of this.agents) used[a.spot] = a.id;
    const freeOf = (act: string) => {
      const c: string[] = [];
      for (const k in SPOTS) if (!used[k] && ACTS[act].prefix.some(pf => k.startsWith(pf))) c.push(k);
      return c.length ? c[Math.floor(Math.random() * c.length)] : null;
    };
    const pos = this.agents.map(a => [a.id, a.x, a.y] as [string, number, number]);
    const crowded = (id: string, p: Pt) => pos.some(q => q[0] !== id && Math.hypot(q[1] - p[0], q[2] - p[1]) < 0.42);

    const real = Date.now();
    const live = (id: string) => !!liveOf(id, real);
    let agents = this.agents.map((a, idx): Agent => {
      // a live agent (real Claude Code session) does not wander: it goes back to its desk and stays there
      if (live(a.id)) {
        const home = HOME[a.id];
        if (a.spot !== home || a.group) {
          used[home] = a.id;
          return this.go({ ...a, group: null, room: undefined }, home, 'work', now + 5000);
        }
        if (!a.path.length) return a.act === 'work' && a.until > now ? a : { ...a, act: 'work', until: now + 5000 };
      }
      if (a.path.length) {
        const p = a.path[0],
          rest = a.path.slice(1);
        if (rest.length && (a.wait || 0) < 3 && crowded(a.id, p)) return { ...a, wait: (a.wait || 0) + 1 };
        pos[idx] = [a.id, p[0], p[1]];
        if (!rest.length) {
          const e = arrivalEmoji(a);
          if (e && Math.random() < 0.8) this.bubbles[a.id] = { e, until: now + 4200 };
        }
        return {
          ...a,
          x: p[0],
          y: p[1],
          path: rest,
          wait: 0,
          carry: rest.length ? a.carry : a.act === 'coffee' ? 'cup' : null
        };
      }
      if (a.until > now || a.group) return a;
      const home = HOME[a.id];
      let act = a.spot !== home && Math.random() < 0.6 ? 'work' : pickW(weightsFor(a.id));
      if (a.id === 'gorkem' || a.id === 'yaver') {
        const r = Math.random();
        act =
          a.spot !== home
            ? 'work'
            : r < 0.5
              ? 'work'
              : r < 0.72
                ? 'talk'
                : r < 0.82
                  ? 'coffee'
                  : r < 0.88
                    ? a.id === 'gorkem'
                      ? 'gym'
                      : 'work'
                    : 'visit';
        if (act === 'talk') {
          const tk = ['mine:talk0', 'mine:talk1', 'mine:talk2', 'mine:talk3'].filter(k => !used[k]);
          if (tk.length) {
            const k3 = tk[Math.floor(Math.random() * tk.length)],
              who = ['scholar', 'chrono', 'coach', 'mentor'][+k3.slice(-1)];
            used[k3] = a.id;
            this.log(shortName(a.id), displayName(who) + '’ın masasına uğradı.', NAMES[a.id].color, now);
            return this.go(a, k3, 'talk', now + rand(12000, 22000));
          }
          act = 'work';
        }
        if (act === 'visit') {
          const k2 = a.id === 'gorkem' ? 'visit:yaver:0' : 'visit:gorkem:0';
          if (!used[k2]) {
            used[k2] = a.id;
            this.log(
              shortName(a.id),
              a.id === 'gorkem' ? shortName('yaver') + '’in odasına geçti.' : 'Görkem’in odasına brifinge gidiyor.',
              NAMES[a.id].color,
              now
            );
            return this.go(a, k2, 'visit', now + rand(15000, 30000));
          }
          act = 'work';
        }
      }
      const focus = NAMES[a.id].group === 'gorkem';
      if (act === 'work') {
        if (a.spot === home) return { ...a, until: now + (focus ? rand(60000, 160000) : rand(20000, 70000)) };
        used[home] = a.id;
        return this.go(a, home, 'work', now + (focus ? rand(70000, 160000) : rand(25000, 80000)));
      }
      const k = freeOf(act);
      if (!k) return { ...a, until: now + 8000 };
      used[k] = a.id;
      if (Math.random() < 0.3) {
        const m = istanbul(now).month,
          cocoa = act === 'coffee' && (m === 12 || m === 1) && Math.random() < 0.5;
        this.log(
          shortName(a.id),
          cocoa ? 'sıcak çikolata almaya gidiyor.' : ACTS[act].going.toLocaleLowerCase('tr') + '.',
          NAMES[a.id].color,
          now
        );
      }
      return this.go(a, k, act, now + (focus ? rand(9000, 18000) : rand(15000, 38000)));
    });

    // meetings, several rooms at once
    const ended = this.meetings.filter(m => now > m.end);
    for (const m of ended) {
      agents = agents.map(a =>
        a.group !== m.id ? a : this.go({ ...a, group: null }, HOME[a.id], 'work', now + rand(20000, 60000))
      );
      this.log(ROOMS[m.room].name, m.title + ' bitti.', m.color, now);
    }
    this.meetings = this.meetings.filter(m => now <= m.end);
    if (now > this.nextGroup && this.meetings.length < 4) {
      const today = dayEvent(now);
      this.nextGroup = now + (today ? rand(7000, 12000) : rand(9000, 17000));
      const busy = new Set(this.meetings.map(m => m.room));
      let cand: { title: string; room: string; ids: () => string[]; color: string }[] = EVENTS.filter(
        e => !busy.has(e.room) && (!e.rare || Math.random() < 0.3)
      );
      if (today && !busy.has(today.room) && (this.dayKick || Math.random() < 0.65)) cand = [today];
      if (today) this.dayKick = false;
      if (cand.length) {
        const ev = cand[Math.floor(Math.random() * cand.length)],
          gid = 'g' + now + Math.floor(Math.random() * 1000);
        const want = new Set(ev.ids()),
          free = ROOMS[ev.room].seats.slice();
        const members = agents.filter(a => want.has(a.id) && !a.group && !live(a.id)).slice(0, free.length);
        if (members.length >= 2) {
          const ids = new Set(members.map(m => m.id));
          agents = agents.map(a =>
            !ids.has(a.id) ? a : { ...this.go(a, free.shift()!, 'meeting', now + 999999), group: gid, room: ev.room }
          );
          this.meetings = [
            ...this.meetings,
            { id: gid, room: ev.room, title: ev.title, color: ev.color, end: now + rand(38000, 62000) }
          ];
          this.banner = {
            title: ROOMS[ev.room].name,
            text: ev.title + ' · ' + members.length + ' kişi',
            color: ev.color,
            at: now
          };
          this.log(ROOMS[ev.room].name, ev.title + ' başladı (' + members.length + ' kişi).', ev.color, now);
        }
      }
    }
    if (this.banner && now - this.banner.at > 9000) this.banner = null;

    // ping-pong / foosball pairs
    if (now > this.nextPair) {
      this.nextPair = now + rand(14000, 26000);
      const game = [
        ['play:pingL', 'play:pingR', 'masa tenisi'],
        ['play:fooA', 'play:fooB', 'langırt'],
        ['play:hockL', 'play:hockR', 'hava hokeyi']
      ][Math.floor(Math.random() * 3)];
      const busy = new Set(agents.map(a => a.spot));
      if (!busy.has(game[0]) && !busy.has(game[1])) {
        const idle = agents.filter(
          a => !a.group && !a.path.length && a.act === 'work' && NAMES[a.id].group !== 'gorkem' && !live(a.id)
        );
        if (idle.length >= 2) {
          const p1 = idle.splice(Math.floor(Math.random() * idle.length), 1)[0],
            p2 = idle[Math.floor(Math.random() * idle.length)],
            until = now + rand(25000, 40000);
          agents = agents.map(a =>
            a.id === p1.id
              ? this.go(a, game[0], 'play', until)
              : a.id === p2.id
                ? this.go(a, game[1], 'play', until)
                : a
          );
          this.log(shortName(p1.id) + ' × ' + shortName(p2.id), game[2] + ' maçına gidiyor.', '#ffb547', now);
        }
      }
    }
    this.agents = agents;
    this.bots = this.bots.map(b => this.moveBot(b, now));
    this.cats = this.cats.map(c => this.moveCat(c, now));
    // now and then an idea pops up at a desk; expired bubbles go away
    for (const a of agents)
      if (!a.path.length && a.act === 'work' && !this.bubbles[a.id] && !live(a.id) && Math.random() < 0.004)
        this.bubbles[a.id] = { e: NAMES[a.id].kind === 'human' ? '🤔' : '💡', until: now + 3600 };
    for (const id in this.bubbles) if (this.bubbles[id].until < now) delete this.bubbles[id];
    for (const id in this.glow) if (this.glow[id] < now) delete this.glow[id];
    this.sendPlanes(now);
  }

  /** Yaver hands out work: every 16–30 s a paper plane flies from Yaver to someone working at their desk. */
  private sendPlanes(now: number) {
    for (const p of this.planes)
      if (!p.landed && now >= p.at + p.dur) {
        p.landed = true;
        this.bubbles[p.target] = { e: '📨', until: now + 3800 };
      }
    this.planes = this.planes.filter(p => now < p.at + p.dur + 1500);
    if (now < this.nextPlane) return;
    this.nextPlane = now + rand(16000, 30000);
    const y = this.agents.find(a => a.id === 'yaver');
    const cand = this.agents.filter(
      a => a.id !== 'yaver' && !a.path.length && a.act === 'work' && a.spot === HOME[a.id] && !a.group
    );
    if (!y || !cand.length) return;
    const t = cand[Math.floor(Math.random() * cand.length)];
    const dist = Math.hypot(t.x - y.x, t.y - y.y);
    this.planes = [
      ...this.planes,
      { id: 'pl' + now, from: [y.x, y.y], to: [t.x, t.y], target: t.id, at: now, dur: Math.round(1600 + dist * 90) }
    ];
    this.log(shortName('yaver'), 'görev uçağı gönderdi → ' + shortName(t.id), '#b3a6ff', now);
  }

  /**
   * New live_status snapshot from Supabase. Fresh agents stay at their desks (see tick); a finished task
   * (done_count went up) sends a green plane back to Yaver (Yaver's own goes to Görkem), shows ✅, a sparkle
   * and a feed line. A new action shows its emoji. Stale/offline rows are ignored: those agents are simulated.
   */
  applyLive(snap: LiveSnapshot, now = clockNow()) {
    const prev = LIVE;
    LIVE = snap;
    const real = Date.now();
    for (const id in snap) {
      const s = liveOf(id, real),
        p = prev[id];
      if (!s || !p) continue;
      if (s.doneCount > p.doneCount) this.liveDone(id, s, now);
      else if (s.action && s.action !== p.action && s.state !== 'done')
        this.bubbles[id] = { e: ACTION_EMOJI[s.action], until: now + 4200 };
    }
  }

  private liveDone(id: string, s: LiveStatus, now: number) {
    const to = id === 'yaver' ? 'gorkem' : 'yaver';
    const a = this.agents.find(q => q.id === id),
      t = this.agents.find(q => q.id === to);
    if (a && t) {
      const dist = Math.hypot(t.x - a.x, t.y - a.y);
      this.planes = [
        ...this.planes,
        {
          id: 'pd' + now + id,
          from: [a.x, a.y],
          to: [t.x, t.y],
          target: to,
          at: now,
          dur: Math.round(1600 + dist * 90),
          done: true
        }
      ];
    }
    this.bubbles[id] = { e: '✅', until: now + 4200 };
    this.glow[id] = now + 2600;
    this.log(shortName(id), 'görevi bitirdi' + (s.task ? ' · ' + s.task : '') + '.', NAMES[id].color, now);
  }

  /** A robot vacuum cleans its own area spot by spot and now and then goes back to its dock. */
  private moveBot(b: Bot, now: number): Bot {
    const name = BOT_OF[b.id].name;
    if (b.path.length) {
      const [x, y] = b.path[0],
        path = b.path.slice(1);
      if (!path.length && Math.random() < 0.2) {
        const z = zoneOf(x, y);
        this.log(name, 'süpürme turu bitti · ' + (z >= 0 ? ZONES[z].name : 'koridor'), BOT_OF[b.id].led, now);
      }
      return { ...b, x, y, path, dir: x - y < b.x - b.y ? -1 : x - y > b.x - b.y ? 1 : b.dir };
    }
    if (b.until > now) return b;
    const keys = botSpots(b.id),
      dock = `bot:${b.id}:dock`,
      area = keys.filter(k => k !== dock),
      to = Math.random() < 0.2 ? dock : area[Math.floor(Math.random() * area.length)],
      path = routeFrom([b.x, b.y], null, to);
    return path
      ? { ...b, path, until: now + (to === dock ? rand(14000, 26000) : rand(5000, 14000)) }
      : { ...b, until: now + 5000 };
  }

  /** A cat wanders between its own spots (bed, cat tree, bowl, café …) and now and then sits by someone's desk. */
  private moveCat(c: Cat, now: number): Cat {
    const info = CAT_OF[c.id];
    if (c.path.length) {
      const [x, y] = c.path[0],
        path = c.path.slice(1);
      const dir = x - y < c.x - c.y ? -1 : x - y > c.x - c.y ? 1 : c.dir;
      if (path.length) return { ...c, x, y, path, dir };
      const sleep = c.spot === info.home || (!!c.spot && c.spot.endsWith(':tree') && Math.random() < 0.5);
      this.bubbles[c.id] = { e: sleep ? '💤' : '🐾', until: now + 4200 };
      if (c.visit) this.bubbles[c.visit] = { e: '😺', until: now + 4200 };
      if (c.spot && CAT_SAYS[c.spot] && Math.random() < 0.3) this.log(info.name, CAT_SAYS[c.spot], info.color, now);
      return { ...c, x, y, path, dir, pose: sleep ? 'sleep' : 'sit' };
    }
    if (c.until > now) return c;
    const taken = new Set(this.cats.filter(o => o.id !== c.id).map(o => o.spot));
    const atDesk = this.agents.filter(
      a => NAMES[a.id].kind === 'human' && !a.path.length && a.act === 'work' && a.spot === HOME[a.id]
    );
    if (info.desks && atDesk.length && Math.random() < 0.3) {
      // visit someone: stop at the approach point next to their chair, not on it
      const t = atDesk[Math.floor(Math.random() * atDesk.length)];
      const path = routeFrom([c.x, c.y], c.spot, t.spot);
      const s = SPOTS[t.spot];
      if (path && Math.hypot(s.pt[0] - s.app[0], s.pt[1] - s.app[1]) > 0.01) path.pop();
      if (path) {
        this.log(info.name, 'bir masaya uğruyor → ' + shortName(t.id), info.color, now);
        return { ...c, path, spot: null, visit: t.id, pose: 'walk', until: now + rand(18000, 40000) };
      }
      return { ...c, until: now + 6000 };
    }
    const keys = info.spots.filter(k => k !== c.spot && !taken.has(k)),
      r = Math.random();
    let spot: string | null =
      r < 0.35 && c.spot !== info.home
        ? info.home
        : r < 0.75 && keys.length
          ? keys[Math.floor(Math.random() * keys.length)]
          : null;
    if (spot && taken.has(spot)) spot = null;
    let path: Pt[] | null;
    if (spot) path = routeFrom([c.x, c.y], c.spot, spot);
    else {
      const w = Object.keys(SPOTS).filter(k => k.startsWith('walk:'));
      path = routeFrom([c.x, c.y], c.spot, w[Math.floor(Math.random() * w.length)]);
    }
    return path
      ? { ...c, path, spot, visit: null, pose: 'walk', until: now + rand(18000, 45000) }
      : { ...c, until: now + 6000 };
  }

  statusOf(a: Agent) {
    const moving = a.path.length > 0;
    const lv = liveOf(a.id);
    if (lv) {
      if (moving) return 'Masasına dönüyor';
      if (lv.state === 'idle') return 'Masasında · boşta';
      if (lv.state === 'done') return 'Görevi bitirdi';
      const verb = lv.state === 'error' ? 'bir hatayla uğraşıyor' : lv.action ? ACTION_TEXT[lv.action] : 'çalışıyor';
      return verb.charAt(0).toLocaleUpperCase('tr') + verb.slice(1) + (lv.tool ? ' · ' + lv.tool : '');
    }
    if (a.act === 'meeting')
      return moving ? 'Toplantıya gidiyor' : (ROOMS[a.room || 'board'] || ROOMS.board).name + ' · toplantıda';
    if (a.act === 'visit')
      return moving
        ? a.id === 'gorkem'
          ? shortName('yaver') + '’in odasına gidiyor'
          : 'Görkem’in odasına gidiyor'
        : 'Birebir görüşmede';
    if (a.act === 'talk') return moving ? 'Ajanlarının masasına gidiyor' : 'Ajanlarıyla konuşuyor';
    if (a.act === 'play')
      return moving
        ? 'Oyun alanına gidiyor'
        : a.spot.includes('ping')
          ? 'Masa tenisi oynuyor'
          : a.spot.includes('foo')
            ? 'Langırt oynuyor'
            : 'Oyun alanında';
    if (a.act === 'work') {
      if (moving) return 'Masasına dönüyor';
      if (HOME[a.id].startsWith('studio')) return 'Stüdyoda çalışıyor';
      return NAMES[a.id].kind === 'human' && /^seat:[a-z]+$/.test(HOME[a.id])
        ? 'Odasında çalışıyor'
        : 'Masasında çalışıyor';
    }
    return moving ? ACTS[a.act].going : ACTS[a.act].label;
  }

  /** Depth for an agent: seats use their spot depth, walkers are clamped against large furniture. */
  zIndex(a: { x: number; y: number }, sit: boolean) {
    let z = Math.round((a.x + a.y) * 20) + (sit ? 6 : 2);
    if (sit) return z;
    let lo = -1e9,
      hi = 1e9;
    const d = a.x - a.y,
      s = a.x + a.y;
    for (const b of DATA.big) {
      if (d < b[0] - b[3] - 0.5 || d > b[2] - b[1] + 0.5) continue;
      if (s < b[0] + b[1] - 2.5 || s > b[2] + b[3] + 1.5) continue;
      if (a.x >= b[2] - 0.02 || a.y >= b[3] - 0.02) {
        if (b[4] > lo) lo = b[4];
      } else if (b[4] < hi) hi = b[4];
    }
    if (z <= lo) z = lo + 1;
    if (z >= hi) z = hi - 1;
    return z;
  }

  occupied() {
    const occ = new Set<string>();
    for (const a of this.agents) if (!a.path.length) occ.add(a.spot);
    return occ;
  }
}
