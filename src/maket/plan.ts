// The scale model's plan: where every room, desk and camera stop is. 1 unit = 1 square on the cutting mat.
// x runs right, z runs toward the viewer, y is up. The board's top surface is y = 0; the mat lies at y = -BOARD_T.
export const BOARD = { w: 44, d: 28 };
export const BOARD_T = 0.6;
export const DESK_H = 0.78;
export const PLINTH_H = 0.7;

export const WORK_AT: Record<string, [number, number]> = {
  dayframe: [-18.4, -8.8],
  spotbox: [-13.6, -8.8],
  digidaze: [-8.8, -8.8],
  solbound: [-4, -8.8],
  findthebest: [0.8, -8.8]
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
  /** the opening: seen whole, below the headline (Stage.setOpening) */
  whole?: boolean;
  /** sun direction in degrees: 0 = from the left, 180 = from the right */
  sun?: number;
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
    pos: [-9.5, 30, 48],
    tgt: [0, 0, 1],
    side: 1,
    shift: 0,
    whole: true,
    sun: 55,
    cover: 27
  },
  { id: 'dayframe', group: 'isler', ...near(WORK_AT.dayframe, PLINTH_H, -1), sun: 50 },
  { id: 'spotbox', group: 'isler', ...near(WORK_AT.spotbox, PLINTH_H, 1), sun: 60 },
  { id: 'digidaze', group: 'isler', ...near(WORK_AT.digidaze, PLINTH_H, -1), sun: 50 },
  { id: 'solbound', group: 'isler', ...near(WORK_AT.solbound, PLINTH_H, 1), sun: 60 },
  { id: 'findthebest', group: 'isler', ...near(WORK_AT.findthebest, PLINTH_H, -1), sun: 50 },
  { id: 'gorkem', group: 'ekip', ...near(DESK_AT.gorkem, DESK_H, -1), sun: 60 },
  { id: 'gozde', group: 'ekip', ...near(DESK_AT.gozde, DESK_H, 1), sun: 60 },
  { id: 'tuana', group: 'ekip', ...near(DESK_AT.tuana, DESK_H, -1), sun: 55 },
  { id: 'kutay', group: 'ekip', ...near(DESK_AT.kutay, DESK_H, 1), sun: 60 },
  { id: 'mustafa', group: 'ekip', ...near(DESK_AT.mustafa, DESK_H, -1), sun: 55 },
  { id: 'kaan', group: 'ekip', ...near(DESK_AT.kaan, DESK_H, 1), sun: 60 },
  { id: 'sedat', group: 'ekip', ...near(DESK_AT.sedat, DESK_H, -1), sun: 55 },
  { id: 'bench', group: 'bench', ...near(BENCH_AT, 0.6, 1, 1.42), sun: 60, cover: 9 },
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
  { id: 'iletisim', group: 'iletisim', pos: [18.2, 3.7, 18.6], tgt: [13.5, 1.15, 10.4], side: 1, sun: 80, cover: 11 }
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
