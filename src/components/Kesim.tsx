import { useLayoutEffect, useRef, type ElementType } from 'react';

/**
 * A headline cut to measure: every line is set to the same width by changing the width of the letters
 * (the font's wdth axis), the way lettering is cut to fit a ruler. Lines that cannot reach the width stay left aligned.
 */
export default function Kesim({
  lines,
  as: Tag = 'h2',
  max = 120,
  vh = 1,
  id,
  className = ''
}: {
  lines: string[];
  as?: ElementType;
  /** largest letter size in px */
  max?: number;
  /** and at most this share of the window height */
  vh?: number;
  id?: string;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const key = lines.join('|');
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const spans = Array.from(el.children) as HTMLElement[];
    const set = (s: HTMLElement, w: number) => (s.style.fontVariationSettings = `"wdth" ${w.toFixed(1)}`);
    let last = 0;
    const fit = () => {
      const W = el.clientWidth;
      if (!W || W === last) return;
      last = W;
      // letter size: the longest line has to fit when its letters are fairly narrow
      el.style.fontSize = '100px';
      let widest = 1;
      for (const s of spans) {
        set(s, 66);
        widest = Math.max(widest, s.getBoundingClientRect().width);
      }
      const size = Math.min(max, innerHeight * vh, (W / widest) * 100);
      el.style.fontSize = size + 'px';
      for (const s of spans) {
        let a = 50,
          b = 150;
        for (let i = 0; i < 9; i++) {
          const m = (a + b) / 2;
          set(s, m);
          if (s.getBoundingClientRect().width > W) b = m;
          else a = m;
        }
        set(s, a);
      }
    };
    const again = () => {
      last = 0;
      fit();
    };
    fit();
    document.fonts?.ready.then(again);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [key, max, vh]);
  return (
    <Tag ref={ref} id={id} className={'kesim ' + className}>
      {lines.map((l, i) => (
        <span key={i}>
          {l}
          {i < lines.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  );
}
