import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import type { Stop } from '../maket/plan';
import type { Stage } from '../maket/stage';
import { PEOPLE, colorOf } from '../content/team';
import { nameOf, objectOf } from './names';

export type ModelHandle = { progress: (p: number) => void; opening: (px: number) => void; poke: (id: string) => void };

/** The line from the label's edge to its object, as on a technical drawing. x and y are canvas pixels. */
function drawLeader(el: HTMLElement | null, id: string, x: number, y: number, settled: number) {
  if (!el) return;
  const card = id && settled > 0 ? document.querySelector(`#durak-${id} .sheet`) : null;
  const box = el.parentElement!.getBoundingClientRect();
  const r = card?.getBoundingClientRect();
  if (!r) {
    el.style.opacity = '0';
    return;
  }
  const [left, right, top, bottom] = [r.left - box.left, r.right - box.left, r.top - box.top, r.bottom - box.top];
  let x0: number, y0: number, clear: boolean;
  if (x > left && x < right) {
    // the label lies below its object (phones): the line drops straight down to it
    x0 = Math.min(Math.max(x, left + 24), right - 24);
    y0 = top;
    clear = top - y > 24;
  } else {
    x0 = left > x ? left : right;
    y0 = Math.min(Math.max(y, top + 26), bottom - 26);
    clear = Math.abs(x - x0) > 24;
  }
  el.style.opacity = clear ? String(settled) : '0';
  el.style.width = Math.hypot(x - x0, y - y0) + 'px';
  el.style.transform = `translate(${x0}px, ${y0}px) rotate(${Math.atan2(y - y0, x - x0)}rad)`;
  el.style.setProperty('--c', getComputedStyle(card!.parentElement!).getPropertyValue('--c') || '#171b1d');
}

/** Opening: the name of the object that is in colour, floating over it. */
function drawTag(el: HTMLElement | null, id: string, x: number, y: number, show: number) {
  if (!el) return;
  el.style.opacity = String(show);
  if (!id || !show) return;
  if (el.dataset.id !== id) {
    el.dataset.id = id;
    el.children[0].textContent = nameOf(id);
    el.children[1].textContent = objectOf(id);
  }
  // never past the edge of the window, nor under a label standing beside the model
  const half = el.offsetWidth / 2 + 8;
  const card = document.querySelector('[data-stop] .sheet')?.getBoundingClientRect();
  const from = card && innerWidth > 860 && card.right < innerWidth * 0.6 && card.top < innerHeight ? card.right : 0;
  x = Math.min(Math.max(x, from + half), innerWidth - half);
  el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
}

/** The live 3D model behind the page. Loaded on demand; `onFail` switches the page to still pictures. */
export default function Model({
  ref,
  stops,
  start,
  onPick,
  onFail
}: {
  ref: Ref<ModelHandle>;
  stops: Stop[];
  /** current position on the walk and the lower edge of the headline, read once the model is ready */
  start: () => { at: number; opening: number };
  onPick: (id: string) => void;
  onFail: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [ready, setReady] = useState(false);
  const line = useRef<HTMLElement>(null);
  const tag = useRef<HTMLParagraphElement>(null);
  const cb = useRef({ start, onPick, onFail });
  useEffect(() => {
    cb.current = { start, onPick, onFail };
  });

  useImperativeHandle(ref, () => ({
    progress: p => stage.current?.setProgress(p),
    opening: px => stage.current?.setOpening(px),
    poke: id => stage.current?.poke(id)
  }));

  useEffect(() => {
    let off = false;
    const el = host.current!;
    const ro = new ResizeObserver(() => stage.current?.resize());
    import('../maket/stage')
      .then(m => {
        if (off) return;
        const low = matchMedia('(max-width: 900px), (pointer: coarse)').matches;
        const s = new m.Stage(el, {
          stops,
          low,
          colors: Object.fromEntries(PEOPLE.map(p => [p.id, colorOf(p.id)])),
          hair: Object.fromEntries(PEOPLE.map(p => [p.id, p.avatar.style])),
          onReady: () => setReady(true),
          onAnchor: (id, x, y, settled) => drawLeader(line.current, id, x, y, settled),
          onTag: (id, x, y, show) => drawTag(tag.current, id, x, y, show),
          onPick: id => cb.current.onPick(id)
        });
        const from = cb.current.start();
        s.setOpening(from.opening);
        s.jump(from.at);
        stage.current = s;
        ro.observe(el);
        if (import.meta.env.DEV || location.search.includes('fps')) (window as unknown as { maket: Stage }).maket = s;
      })
      .catch(() => !off && cb.current.onFail());
    return () => {
      off = true;
      ro.disconnect();
      stage.current?.dispose();
      stage.current = null;
    };
  }, [stops]);

  return (
    <div ref={host} className={'model' + (ready ? ' ready' : '')} aria-hidden="true">
      <i ref={line} className="leader" />
      <p ref={tag} className="tag">
        <b />
        <span />
      </p>
    </div>
  );
}
