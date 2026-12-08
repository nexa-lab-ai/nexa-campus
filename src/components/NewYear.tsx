// Yılbaşı teması: ekranda hafif kar yağışı ve sayfanın üstünde kapatılabilir bir kutlama şeridi.
import { useState } from 'react';

/** Deterministic PRNG so the flakes are the same on every render. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const r = rng(2027);
const FLAKES = Array.from({ length: 42 }, (_, i) => ({
  left: (r() * 100).toFixed(2) + '%',
  size: (2 + r() * 4).toFixed(1) + 'px',
  dur: (9 + r() * 12).toFixed(1) + 's',
  delay: (-r() * 20).toFixed(1) + 's',
  drift: Math.round(-30 + r() * 60) + 'px',
  op: (0.35 + r() * 0.5).toFixed(2),
  far: i % 2 === 1
}));

export function Snowfall() {
  return (
    <div className="snowfall" aria-hidden="true">
      {FLAKES.map((f, i) => (
        <i
          key={i}
          className={f.far ? 'far' : undefined}
          style={
            {
              left: f.left,
              width: f.size,
              height: f.size,
              opacity: f.op,
              animationDuration: f.dur,
              animationDelay: f.delay,
              '--drift': f.drift
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

const KEY = 'nexa-yilbasi-serit';

export function NewYearRibbon({ year }: { year: number }) {
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(KEY) !== String(year);
    } catch {
      return true;
    }
  });
  if (!open) return null;
  return (
    <div className="ny-ribbon" role="region" aria-label="Yılbaşı duyurusu">
      <span className="ny-ribbon-icon" aria-hidden="true">
        🎄
      </span>
      <p>
        <b>Mutlu yıllar, {year}!</b> Yeni yıla NEXA LAB'de giriyoruz: kampüste yılbaşı ağaçları, şömine ve ofis kedileri
        Tarçın, Pamuk ve Fıstık var.
      </p>
      <a href="#/lab" className="ny-ribbon-link">
        Kampüse bak →
      </a>
      <button
        type="button"
        className="ny-ribbon-close"
        aria-label="Yılbaşı şeridini kapat"
        onClick={() => {
          try {
            localStorage.setItem(KEY, String(year));
          } catch {
            /* private mode: just hide it for this visit */
          }
          setOpen(false);
        }}
      >
        ×
      </button>
    </div>
  );
}
