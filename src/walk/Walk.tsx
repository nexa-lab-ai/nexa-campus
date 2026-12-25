import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Stop } from '../maket/plan';
import { useMedia } from '../lib/useMedia';
import { WalkContext, sectionId } from './context';
import Model, { type ModelHandle } from './Model';
import StopIndex from './StopIndex';

const webgl = (() => {
  let ok: boolean | undefined;
  return () => {
    if (ok === undefined)
      try {
        ok = Boolean(document.createElement('canvas').getContext('webgl2'));
      } catch {
        ok = false;
      }
    return ok;
  };
})();

/** A page that walks through the model: one section per stop, the live 3D view (or photographs) behind them. */
export default function Walk({ stops, start, children }: { stops: Stop[]; start?: string; children: ReactNode }) {
  const calm = useMedia('(prefers-reduced-motion: reduce)');
  const [failed, setFailed] = useState(() => !webgl());
  const still = calm || failed;
  const root = useRef<HTMLDivElement>(null);
  const model = useRef<ModelHandle>(null);
  const [here, setHere] = useState(0);

  /** Position on the walk from the scroll position: 0 at the first stop, 1 at the second, and so on. */
  const measure = useCallback(() => {
    const secs = root.current ? Array.from(root.current.querySelectorAll<HTMLElement>('[data-stop]')) : [];
    const mid = innerHeight / 2;
    const at = secs.map(s => {
      const r = s.getBoundingClientRect();
      return r.top + r.height / 2 - mid;
    });
    if (at[0] >= 0) return 0;
    for (let i = 1; i < at.length; i++) if (at[i] >= 0) return i - 1 + -at[i - 1] / (at[i] - at[i - 1]);
    return at.length - 1;
  }, []);

  /** Lower edge of the opening text, measured from the top of the model's canvas at scroll 0. Phones put the model below it. */
  const opening = useCallback(() => {
    const row = root.current?.querySelector('.hero-more');
    return row ? row.getBoundingClientRect().bottom - (root.current?.getBoundingClientRect().top ?? 0) : 0;
  }, []);

  useEffect(() => {
    let raf = 0;
    const on = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const p = measure();
        model.current?.progress(p);
        model.current?.opening(opening());
        // beside the model there is room for the text only while the model stands still
        const more = root.current?.querySelector<HTMLElement>('.hero-more');
        if (more) {
          const seen = still || innerWidth <= 860 ? 1 : Math.max(0, 1 - p * 5);
          more.style.opacity = String(seen);
          more.style.visibility = seen ? '' : 'hidden';
        }
        setHere(Math.round(p));
      });
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
    };
  }, [measure, opening, still]);

  const go = useCallback(
    (id: string, smooth = true) => {
      const el = document.getElementById(sectionId(id));
      if (!el) return;
      const r = el.getBoundingClientRect();
      // far jumps cut straight there; a smooth scroll past ten rooms would only be a blur
      const near = Math.abs(r.top) < innerHeight * 3.2;
      const nav = document.querySelector('.nav')?.clientHeight ?? 0;
      // phones: start at the top of the section, where the object is; the text follows below
      const over = matchMedia('(max-width: 860px)').matches ? 0 : Math.max(0, (r.height - innerHeight + nav) / 2);
      const top = scrollY + r.top - nav + over;
      window.scrollTo({ top, behavior: smooth && near && !calm ? 'smooth' : 'instant' });
    },
    [calm]
  );
  useEffect(() => {
    if (start) go(start, false);
  }, [start, go]);

  const tools = useMemo(
    () => ({ stops, still, go, poke: (id: string) => model.current?.poke(id) }),
    [stops, still, go]
  );
  return (
    <WalkContext value={tools}>
      <div ref={root} className={'walk' + (still ? ' still' : '')}>
        {!still && (
          <Model
            ref={model}
            stops={stops}
            start={() => ({ at: measure(), opening: opening() })}
            onPick={go}
            onFail={() => setFailed(true)}
          />
        )}
        <StopIndex stops={stops} here={here} onGo={go} />
        {children}
      </div>
    </WalkContext>
  );
}
