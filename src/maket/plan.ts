// The scale model's plan: where every room, desk and camera stop is. 1 unit is about a metre.
// x runs right, z runs toward the viewer, y is up. The board's top surface is y = 0; the backdrop lies at y = -BOARD_T.
export const BOARD = { w: 44, d: 28 };
export const BOARD_T = 0.6;
export const DESK_H = 0.78;
export const PLINTH_H = 0.7;

/** Plinths in the workshop, one per kind of work. */
export const WORK_AT: Record<string, [number, number]> = {
  uygulama: [-17.6, -8.8],
  otomasyon: [-11.8, -8.8],
  ajan: [-6, -8.8],
  prototip: [-0.2, -8.8]
};
/** Desks of the team, in walking order: two staggered rows, so no desk hides another. */
export const DESK_AT: Record<string, [number, number]> = Object.fromEntries(
  ['gorkem', 'gozde', 'tuana', 'kutay', 'mustafa', 'elif', 'duygu', 'alper', 'kaan', 'sedat'].map((id, i) => [
    id,
    [-18.4 + i * 3, i % 2 ? 2 : -0.6]
  ])
);
export const BENCH_AT: [number, number] = [7.3, -8.8];
export const AMFI_AT: [number, number] = [16.2, -7];
export const EMPTY_AT: [number, number] = [15.6, 3.2];
export const POST_AT: [number, number] = [13.4, 10.4];

type V3 = [number, number, number];
export type Stop = {
  id: string;
  /** part of the walk this stop belongs to: the index shows a longer tick where one begins */
  group: string;
  pos: V3;
  tgt: V3;
  /** which side of the screen the subject sits on (the text card takes the other side) */
  side: -1 | 0 | 1;
  /** how far the subject is pushed to its side, as a share of the viewport width */
  shift?: number;
  /** the opening: the whole model, seen through a long lens like a drawing. On phones it sits below the text. */
  whole?: boolean;
  /** in the overview, this stop's object can be pointed at, and the tour of names passes it */
  tour?: boolean;
  /** overview in which every object on the tour is in colour, not just the current one */
  lit?: boolean;
  /** phones stand much further back: from there, look between the desks straight on instead of from the side */
  straight?: boolean;
  /** how far the subject is pushed down, as a share of the viewport height */
  drop?: number;
  /** vertical field of view in degrees */
  lens?: number;
  /** sun direction in degrees: 0 = from the left, 180 = from the right, negative = from behind the building */
  sun?: number;
  /** height of the sun: lower means longer shadows */
  high?: number;
  /** half size of the area the sun shadow covers */
  cover?: number;
};

const near = (at: [number, number], y: number, side: -1 | 1, k = 1): Pick<Stop, 'pos' | 'tgt' | 'side'> => ({
  // the camera leans in from the text side, so the subject never hides behind its own desk
  pos: [at[0] - side * 2.3 * k, y + 2.5 * k, at[1] + 6.4 * k],
  tgt: [at[0], y + 0.72, at[1]],
  side
});

const day = { sun: 42, high: 44 };
const APPLY: Stop = {
  id: 'basvur',
  group: 'basvur',
  pos: [17.6, 4, 11.8],
  tgt: [15, 0.9, 3.2],
  side: -1,
  sun: 128,
  cover: 9
};

/** The walk on the home page: what NEXA does and how it works. People are introduced on the team page only. */
export const HOME: Stop[] = [
  {
    id: 'giris',
    group: 'giris',
    pos: [-74, 94, 106],
    tgt: [0, 0, 0],
    side: 1,
    shift: 0.14,
    drop: 0.035,
    lens: 12,
    whole: true,
    sun: -38,
    high: 36,
    cover: 28
  },
  { id: 'uygulama', group: 'isler', tour: true, ...near(WORK_AT.uygulama, PLINTH_H, -1), ...day },
  { id: 'otomasyon', group: 'isler', tour: true, ...near(WORK_AT.otomasyon, PLINTH_H, 1), ...day },
  { id: 'ajan', group: 'isler', tour: true, ...near(WORK_AT.ajan, PLINTH_H, -1), ...day },
  { id: 'prototip', group: 'isler', tour: true, ...near(WORK_AT.prototip, PLINTH_H, 1), ...day },
  { id: 'bench', group: 'bench', tour: true, ...near(BENCH_AT, 0.6, -1, 1.42), ...day, cover: 9 },
  {
    id: 'hafta',
    group: 'hafta',
    pos: [11.5, 7.4, 6.2],
    tgt: [16.2, 0.9, -8.2],
    side: 1,
    shift: 0.16,
    sun: 125,
    cover: 13
  },
  APPLY,
  {
    id: 'iletisim',
    group: 'iletisim',
    pos: [9.8, 3.7, 18.8],
    tgt: [13.5, 1.15, 10.4],
    side: 1,
    ...day,
    cover: 11
  }
];

/** The walk on the team page: everyone at once, then desk by desk. */
export const TEAM: Stop[] = [
  {
    id: 'ekip',
    group: 'ekip',
    pos: [-75, 58, 69],
    tgt: [-4.9, 0.6, 0.7],
    side: 1,
    shift: 0.21,
    lens: 14,
    lit: true,
    sun: -38,
    high: 36,
    cover: 20
  },
  ...Object.keys(DESK_AT).map((id, i): Stop => ({
    id,
    group: id === 'gorkem' ? 'kurucu' : id === 'kaan' || id === 'sedat' ? 'stajyer' : 'fellow',
    tour: true,
    ...near(DESK_AT[id], DESK_H, i % 2 ? 1 : -1, 1.12),
    // always from the left: from there no desk of the front row stands in the way of the back row
    pos: [DESK_AT[id][0] - 2.6, DESK_H + 2.8, DESK_AT[id][1] + 7.2],
    shift: i % 2 ? 0.2 : 0.175,
    straight: true,
    ...day
  })),
  APPLY
];

/** NEXA's two-piece N mark, traced from the team's logo, in a 100 x 100 box (y down). */
export const N_MARK: [number, number][][] = [
  [
    [0, 28.5],
    [76, 84],
    [76, 98.5],
    [25.3, 62.5],
    [25.3, 87],
    [0, 101]
  ],
  [
    [15.2, 0.8],
    [76, 43.8],
    [76, 12.5],
    [101, -1.5],
    [101, 90],
    [15.2, 29]
  ]
];
