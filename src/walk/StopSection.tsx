import type { CSSProperties, ReactNode } from 'react';
import { sectionId, useWalk } from './context';

/** One stop of the walk: a sheet of paper on the text side, the model (or its photograph) on the other. */
export default function StopSection({
  id,
  children,
  wide = false,
  color
}: {
  id: string;
  children: ReactNode;
  wide?: boolean;
  color?: string;
}) {
  const { stops, still } = useWalk();
  const s = stops.find(x => x.id === id)!;
  return (
    <section
      id={sectionId(id)}
      data-stop={id}
      className={'stop ' + (s.side > 0 ? 'text-left' : 'text-right') + (wide ? ' wide' : '')}
      style={color ? ({ '--c': color } as CSSProperties) : undefined}
      aria-labelledby={'baslik-' + id}
    >
      <div className="sheet">{children}</div>
      {still && (
        <img
          className="stop-still"
          src={`${import.meta.env.BASE_URL}maket/${id}.webp`}
          alt=""
          loading="lazy"
          width={1200}
          height={900}
        />
      )}
    </section>
  );
}

/** Text button that sets the stop's object in motion. */
export function Poke({ id, children }: { id: string; children: ReactNode }) {
  const { still, poke } = useWalk();
  if (still) return null;
  return (
    <button type="button" className="poke" onClick={() => poke(id)}>
      {children}
    </button>
  );
}
