// Yılbaşı teması: aralık ve ocak aylarında (İstanbul saatiyle) site ve kampüs yılbaşı moduna geçer,
// şubatta kendiliğinden kapanır. Önizleme için: ?at=2026-12-20T18:00 (kampüs saatiyle aynı parametre).
import { istanbul } from '../campus/clock';
import { winterMonth } from '../campus/daylight';

export function newYear() {
  const t = istanbul();
  return {
    on: winterMonth(t.month),
    /** the year being welcomed: 2027 from December 2026 through January 2027 */
    year: t.month === 12 ? t.year + 1 : t.year
  };
}
