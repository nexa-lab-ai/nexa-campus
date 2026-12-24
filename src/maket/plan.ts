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
/** Desks of the seven people, in walking order. */
export const DESK_AT: Record<string, [number, number]> = {
  gorkem: [-18.6, 0.4],
  gozde: [-14.3, 1.5],
  tuana: [-10, 0.4],
  kutay: [-5.7, 1.5],
  mustafa: [-1.4, 0.4],
  kaan: [2.9, 1.5],
  sedat: [7.2, 0.4]
};
export const BENCH_AT: [number, number] = [7.3, -8.8];
export const AMFI_AT: [number, number] = [16.2, -7];
export const EMPTY_AT: [number, number] = [15.6, 3.2];
export const POST_AT: [number, number] = [13.4, 10.4];

type V3 = [number, number, number];
export type Stop = {
  id: string;
  /** ruler group this stop belongs to */
  group: 'giris' | 'isler' | 'ekip' | 'bench' | 'hafta' | 'basvur' | 'iletisim';
  pos: V3;
  tgt: V3;
  /** which side of the screen the subject sits on (the text card takes the other side) */
  side: -1 | 0 | 1;
  /** how far the subject is pushed to its side, as a share of the viewport width */
  shift?: number;
  /** the opening: the whole model, seen through a long lens like a drawing. On phones it sits below the text. */
  whole?: boolean;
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

export const STOPS: Stop[] = [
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
  { id: 'uygulama', group: 'isler', ...near(WORK_AT.uygulama, PLINTH_H, -1), sun: 42, high: 44 },
  { id: 'otomasyon', group: 'isler', ...near(WORK_AT.otomasyon, PLINTH_H, 1), sun: 42, high: 44 },
  { id: 'ajan', group: 'isler', ...near(WORK_AT.ajan, PLINTH_H, -1), sun: 42, high: 44 },
  { id: 'prototip', group: 'isler', ...near(WORK_AT.prototip, PLINTH_H, 1), sun: 42, high: 44 },
  { id: 'gorkem', group: 'ekip', ...near(DESK_AT.gorkem, DESK_H, -1), sun: 42, high: 44 },
  { id: 'gozde', group: 'ekip', ...near(DESK_AT.gozde, DESK_H, 1), sun: 42, high: 44 },
  { id: 'tuana', group: 'ekip', ...near(DESK_AT.tuana, DESK_H, -1), sun: 42, high: 44 },
  { id: 'kutay', group: 'ekip', ...near(DESK_AT.kutay, DESK_H, 1), sun: 42, high: 44 },
  { id: 'mustafa', group: 'ekip', ...near(DESK_AT.mustafa, DESK_H, -1), sun: 42, high: 44 },
  { id: 'kaan', group: 'ekip', ...near(DESK_AT.kaan, DESK_H, 1), sun: 42, high: 44 },
  { id: 'sedat', group: 'ekip', ...near(DESK_AT.sedat, DESK_H, -1), sun: 42, high: 44 },
  { id: 'bench', group: 'bench', ...near(BENCH_AT, 0.6, 1, 1.42), sun: 42, high: 44, cover: 9 },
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
  {
    id: 'basvur',
    group: 'basvur',
    pos: [17.6, 4, 11.8],
    tgt: [15, 0.9, 3.2],
    side: -1,
    sun: 128,
    cover: 9
  },
  {
    id: 'iletisim',
    group: 'iletisim',
    pos: [9.8, 3.7, 18.8],
    tgt: [13.5, 1.15, 10.4],
    side: 1,
    sun: 42,
    high: 44,
    cover: 11
  }
];
export const stopIndex = (id: string) => STOPS.findIndex(s => s.id === id);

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
