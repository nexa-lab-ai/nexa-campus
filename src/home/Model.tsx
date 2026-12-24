import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import type { Stage } from '../maket/stage';
import { PEOPLE, colorOf } from '../content/team';

export type ModelHandle = { progress: (p: number) => void; opening: (px: number) => void; poke: (id: string) => void };

/** The live 3D model behind the page. Loaded on demand; `onFail` switches the page to still pictures. */
export default function Model({
  ref,
  start,
  onPick,
  onFail
}: {
  ref: Ref<ModelHandle>;
  /** current position on the walk and the lower edge of the headline, read once the model is ready */
  start: () => { at: number; opening: number };
  onPick: (id: string) => void;
  onFail: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [ready, setReady] = useState(false);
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
          low,
          colors: Object.fromEntries(PEOPLE.map(p => [p.id, colorOf(p.id)])),
          looks: Object.fromEntries(PEOPLE.map(p => [p.id, p.avatar])),
          onReady: () => setReady(true),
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
  }, []);

  return <div ref={host} className={'model' + (ready ? ' ready' : '')} aria-hidden="true" />;
}
