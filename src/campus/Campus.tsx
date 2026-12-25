import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  BOTS,
  CATS,
  CampusEngine,
  MINI,
  NAMES,
  OWNED,
  OX,
  OY,
  ROOMS,
  SH,
  SPOTS,
  SW,
  ZONES,
  PROJECT_WING,
  PROJECT_ZONES,
  SCENE_VERSION,
  category,
  DAY_EVENTS,
  displayName,
  iso,
  liveOf,
  shortName,
  zoneOf,
  type Agent,
  type Bot,
  type Cat,
  type Category
} from './engine';
import { notesFor } from '../content/team';
import { ROOM_INFO } from '../content/rooms';
import { clockNow } from './clock';
import { LIVE_ENABLED, subscribeLive } from './live';
import { daylight, winterMonth } from './daylight';
import WindowWeather from './Weather';
import CharacterSvg from './Character';
import { download, snapshotPng } from './snapshot';
import './campus.css';

export type RouteStep = { id: string; label: string };
type Props = {
  variant?: 'full' | 'preview';
  filter?: Category | 'all';
  route?: { steps: RouteStep[]; current: number; color?: string } | null;
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  tour?: number[];
  /** preview only: fly the camera to this zone (index into ZONES) and outline it; null resumes the tour */
  focus?: number | null;
};

const BASE = import.meta.env.BASE_URL;
type Anim = false | 'ease' | 'follow' | 'tour' | 'cine';
const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// The static scene is ~1 MB of SVG; fetch it once and insert it once.
let sceneCache: Promise<string> | null = null;
function loadScene() {
  if (!sceneCache)
    sceneCache = fetch(BASE + 'campus/scene.json?v=' + SCENE_VERSION)
      .then(r => r.json())
      .then(j => j.html as string);
  return sceneCache;
}
const Scene = memo(function Scene({ html }: { html: string }) {
  return <div className="campus-scene" aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
});

const Sprite = memo(function Sprite({
  a,
  engine,
  sel,
  onPick,
  onFocus,
  dim,
  showTag,
  mine,
  cocoa,
  flash,
  bubble,
  glow
}: {
  a: Agent;
  engine: CampusEngine;
  sel: boolean;
  onPick: (id: string) => void;
  onFocus?: (id: string) => void;
  dim: boolean;
  showTag: boolean;
  mine: boolean;
  cocoa: boolean;
  flash: boolean;
  bubble?: string;
  /** live task just finished: short sparkle */
  glow?: boolean;
  /** live state key: re-renders the memoised sprite when the live status changes */
  live?: string;
}) {
  const m = NAMES[a.id],
    p = iso(a.x, a.y),
    moving = a.path.length > 0;
  const sp = SPOTS[a.spot],
    sit = !moving && sp.sit ? sp.sit : null,
    back = !!(sit && sit.back);
  const human = m.kind === 'human';
  // a live agent types only while its real session works; without live data the simulation decides (mode 'live')
  const lv = liveOf(a.id);
  const typing =
    !moving &&
    a.act === 'work' &&
    !human &&
    (lv ? lv.state === 'working' || lv.state === 'thinking' : m.mode === 'live');
  const left = Math.round(p.X - 14),
    top = Math.round(sit ? p.Y - sit.elev - 35 : p.Y - 43);
  return (
    <button
      type="button"
      className={glow ? 'sprite glow' : 'sprite'}
      onClick={() => onPick(a.id)}
      onFocus={() => onFocus?.(a.id)}
      aria-label={`${displayName(a.id)}, ${m.role} — ${engine.statusOf(a)}`}
      style={{ transform: `translate(${left}px,${top}px)`, zIndex: engine.zIndex(a, !!sit), opacity: dim ? 0.2 : 1 }}
    >
      {glow && <span className="sprite-glow" style={{ color: m.color }} aria-hidden="true" />}
      {flash && (
        <>
          <span className="sprite-spot" style={{ borderColor: m.color }} aria-hidden="true" />
          <span className="sprite-arrow" style={{ color: m.color }} aria-hidden="true">
            ▼
          </span>
        </>
      )}
      {bubble && (
        <span className="sprite-bubble" key={bubble} aria-hidden="true">
          {bubble}
        </span>
      )}
      {(showTag || sel || flash) && (
        <span className="sprite-tag" style={{ borderColor: m.color, color: m.color }}>
          {shortName(a.id)}
          {typing && (
            <span className="dots">
              <i />
              <i />
              <i />
            </span>
          )}
        </span>
      )}
      {!showTag && !sel && typing && mine && (
        <span className="sprite-tag dots-only" style={{ borderColor: m.color, color: m.color }}>
          <span className="dots">
            <i />
            <i />
            <i />
          </span>
        </span>
      )}
      {(sel || a.id === 'gorkem') && <span className="sprite-ring" style={{ borderColor: m.color }} />}
      <span className={moving ? 'sprite-body walk' : 'sprite-body'}>
        <CharacterSvg
          id={a.id}
          sit={!!sit}
          back={back}
          cup={a.carry === 'cup' || (a.act === 'coffee' && !moving)}
          laptop={a.carry === 'laptop' && moving}
          cocoa={cocoa}
        />
      </span>
    </button>
  );
});

function Mascot({ engine, b, tag }: { engine: CampusEngine; b: Bot; tag: boolean }) {
  const p = iso(b.x, b.y),
    info = BOTS.find(o => o.id === b.id)!;
  return (
    <div
      className={'mascot' + (b.path.length ? ' moving' : '')}
      style={{
        transform: `translate(${Math.round(p.X - 13)}px,${Math.round(p.Y - 13)}px)`,
        zIndex: engine.zIndex(b, false)
      }}
      aria-hidden="true"
    >
      {tag && <span className="sprite-tag mascot-tag">{info.name}</span>}
      <svg width="26" height="18" viewBox="0 0 26 18">
        <g transform={b.dir < 0 ? 'matrix(-1 0 0 1 26 0)' : undefined}>
          <ellipse cx="13" cy="13" rx="12" ry="4.6" fill="#000" opacity="0.35" />
          <ellipse cx="13" cy="10.6" rx="11" ry="5.4" fill="#2a2f45" />
          <ellipse cx="13" cy="9" rx="10.4" ry="4.9" fill="#eef1f8" />
          <ellipse cx="13" cy="8.2" rx="5.2" ry="2.3" fill="#cfd5e3" />
          <circle cx="16.4" cy="10.6" r="0.95" fill="#0b0f24" />
          <circle cx="19.4" cy="10.2" r="0.95" fill="#0b0f24" />
          <path d="M16.6 12 q1.4 1 2.8 0" stroke="#0b0f24" strokeWidth="0.7" fill="none" strokeLinecap="round" />
          <circle className="mascot-led" cx="10" cy="8.2" r="1.2" fill={info.led} />
        </g>
      </svg>
    </div>
  );
}

/** An office cat (Tarçın, Pamuk, Fıstık): walks, sits, naps (and wears a Santa hat in winter). */
function OfficeCat({ engine, c, tag, winter }: { engine: CampusEngine; c: Cat; tag: boolean; winter: boolean }) {
  const p = iso(c.x, c.y),
    info = CATS.find(o => o.id === c.id)!;
  const sit = c.pose !== 'walk' && c.spot ? SPOTS[c.spot]?.sit : null;
  const lift = sit ? sit.elev : 0;
  const bubble = engine.bubbles[c.id]?.e;
  const body = info.color,
    dark = info.dark,
    belly = info.belly;
  return (
    <div
      className={'office-cat pose-' + c.pose}
      style={{
        transform: `translate(${Math.round(p.X - 14)}px,${Math.round(p.Y - 24 - lift)}px)`,
        zIndex: engine.zIndex(c, !!sit)
      }}
      aria-hidden="true"
    >
      {bubble && (
        <span className="sprite-bubble" key={bubble + c.until}>
          {bubble}
        </span>
      )}
      {tag && <span className="sprite-tag mascot-tag cat-tag">{info.name}</span>}
      <svg width="28" height="26" viewBox="0 0 28 26">
        <ellipse cx="14" cy="23.5" rx={c.pose === 'sleep' ? 11 : 9} ry="2.6" fill="#000" opacity="0.3" />
        <g transform={c.dir < 0 ? 'matrix(-1 0 0 1 28 0)' : undefined}>
          {c.pose === 'sleep' ? (
            <g>
              <ellipse cx="14" cy="18.5" rx="10" ry="5.2" fill={body} />
              <path d="M6 20 q-3 -4 2 -6" stroke={dark} strokeWidth="2.4" fill="none" strokeLinecap="round" />
              <path d="M9 15 q2 -1.6 4 0 M14 14.4 q2 -1.4 4 0.4" stroke={dark} strokeWidth="1.1" fill="none" />
              <circle cx="20" cy="17" r="4.4" fill={body} />
              <path d="M17.2 13.8 l0.6 -3 2.2 2.2 z M21 13.2 l1.6 -2.6 1 3 z" fill={dark} />
              <path d="M18.4 17.2 q1 0.8 2 0 M21 17.2 q1 0.8 2 0" stroke="#3a2418" strokeWidth="0.8" fill="none" />
              {winter && <path d="M17 13.6 l6.4 -0.8 -4 -5.2 z" fill="#e05050" />}
              {winter && <circle cx="19.2" cy="7.8" r="1.2" fill="#fff" />}
              <text className="cat-z" x="24" y="9" fontSize="6" fill="#e8ebff">
                z
              </text>
            </g>
          ) : c.pose === 'sit' ? (
            <g>
              <path
                d="M8 22 q-5 -1 -3 -7"
                stroke={dark}
                strokeWidth="2.4"
                fill="none"
                strokeLinecap="round"
                className="cat-tail"
              />
              <ellipse cx="13" cy="17.5" rx="6" ry="6" fill={body} />
              <ellipse cx="14.5" cy="19" rx="2.6" ry="3.6" fill={belly} />
              <circle cx="15" cy="9.5" r="4.8" fill={body} />
              <path d="M11.4 7 l0.4 -4 3 2.6 z M15.6 5.6 l3 -2.6 0.4 4 z" fill={body} />
              <path d="M12.4 6 l0.2 -1.6 1.2 1 z M16.6 4.8 l1.2 -1 0.2 1.6 z" fill="#ff9fb0" />
              <circle cx="13.4" cy="9.4" r="0.8" fill="#1d2a1a" />
              <circle cx="16.8" cy="9.4" r="0.8" fill="#1d2a1a" />
              <path d="M14.6 11 l0.5 0.5 0.5 -0.5" stroke="#3a2418" strokeWidth="0.6" fill="none" />
              <path d="M9 14 q2 -1 3 0.6 M9.4 17 q2 -1 3 0.6" stroke={dark} strokeWidth="1" fill="none" />
              {winter && <path d="M10.8 6.2 l8.6 -1.4 -5.6 -5 z" fill="#e05050" />}
              {winter && <rect x="10.4" y="5" width="9.4" height="2" rx="1" fill="#fff" transform="rotate(-9 15 6)" />}
            </g>
          ) : (
            <g className="cat-walk">
              <path
                d="M5 13 q-4 -2 -3 -8"
                stroke={dark}
                strokeWidth="2.4"
                fill="none"
                strokeLinecap="round"
                className="cat-tail"
              />
              <rect className="cat-leg a" x="7" y="16" width="2.2" height="6" rx="1" fill={dark} />
              <rect className="cat-leg b" x="17.6" y="16" width="2.2" height="6" rx="1" fill={dark} />
              <ellipse cx="13" cy="15" rx="8.6" ry="4.6" fill={body} />
              <rect className="cat-leg b" x="9.6" y="16" width="2.2" height="6.4" rx="1" fill={body} />
              <rect className="cat-leg a" x="19.6" y="16" width="2.2" height="6.4" rx="1" fill={body} />
              <path d="M10 11.4 v3 M13 11 v3.2 M16 11.4 v3" stroke={dark} strokeWidth="1.2" />
              <circle cx="21.6" cy="10.6" r="4.4" fill={body} />
              <path d="M18.6 8 l0.2 -3.8 2.8 2.2 z M22.4 6.6 l2.8 -2.2 0.4 3.8 z" fill={body} />
              <circle cx="23.2" cy="10.2" r="0.8" fill="#1d2a1a" />
              <path d="M25.6 11.8 l0.6 0.4" stroke="#3a2418" strokeWidth="0.7" />
              {winter && <path d="M18 7.4 l8.4 -1.2 -5.4 -5 z" fill="#e05050" />}
              {winter && <circle cx="21" cy="1.4" r="1.2" fill="#fff" />}
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}

/** Yaver's task planes: an arc from Yaver to the desk, flown with offset-path (one element per plane). */
function Planes({ engine }: { engine: CampusEngine }) {
  const arcs = engine.planes.map(p => {
    const a = iso(p.from[0], p.from[1]),
      b = iso(p.to[0], p.to[1]);
    const ax = a.X,
      ay = a.Y - 42,
      bx = b.X,
      by = b.Y - 34;
    const cx = (ax + bx) / 2,
      cy = Math.min(ay, by) - 90 - Math.hypot(bx - ax, by - ay) * 0.12;
    return {
      p,
      d: `M${ax.toFixed(0)} ${ay.toFixed(0)} Q${cx.toFixed(0)} ${cy.toFixed(0)} ${bx.toFixed(0)} ${by.toFixed(0)}`
    };
  });
  return (
    <>
      <svg className="plane-trails" width={SW} height={SH} aria-hidden="true">
        {arcs.map(({ p, d }) => (
          <path key={p.id} d={d} className={p.done ? 'done' : undefined} style={{ animationDuration: p.dur + 'ms' }} />
        ))}
      </svg>
      {arcs.map(({ p, d }) => (
        <div
          key={p.id}
          className={p.done ? 'plane done' : 'plane'}
          aria-hidden="true"
          style={{ offsetPath: `path('${d}')`, animationDuration: p.dur + 'ms' }}
        >
          <svg width="18" height="14" viewBox="0 0 18 14">
            <path d="M1 7 L17 1 L11 13 L8.5 8.5 Z" fill="#f4f6ff" stroke="#b3a6ff" strokeWidth="0.8" />
            <path d="M8.5 8.5 L17 1" stroke="#b3a6ff" strokeWidth="0.8" />
          </svg>
        </div>
      ))}
    </>
  );
}

/** "az önce", "12 sn önce", "1 dk önce" (real time). */
function agoText(at: number) {
  const s = Math.max(0, Math.round((Date.now() - at) / 1000));
  return s < 5 ? 'az önce' : s < 60 ? s + ' sn önce' : Math.floor(s / 60) + ' dk önce';
}
/** Changes whenever an agent's live status changes (or it goes stale), so its memoised sprite re-renders. */
function liveKey(id: string) {
  const lv = liveOf(id);
  return lv ? lv.state + '|' + lv.action + '|' + lv.tool + '|' + (lv.name || '') : '';
}

function clockText(min: number) {
  const m = Math.floor(min);
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}

export default function Campus({
  variant = 'full',
  filter = 'all',
  route = null,
  selected = null,
  onSelect,
  tour,
  focus = null
}: Props) {
  const full = variant === 'full';
  const [html, setHtml] = useState('');
  const engineRef = useRef<CampusEngine | null>(null);
  if (!engineRef.current) engineRef.current = new CampusEngine();
  const engine = engineRef.current;
  const [, setTick] = useState(0);
  const [names, setNames] = useState(false);
  const [bigZoom, setBigZoom] = useState(false);
  const [follow, setFollow] = useState<string | null>(null);
  const [grab, setGrab] = useState(false);
  const [paused, setPaused] = useState(false);
  const [room, setRoom] = useState<number | null>(null);
  const [kbFocus, setKbFocus] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  // photo mode: UI hidden, optional slow cinematic camera tour, PNG export of the current view
  const [photo, setPhoto] = useState(false);
  const [cine, setCine] = useState(false);
  const [shooting, setShooting] = useState(false);
  const [idle, setIdle] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<HTMLElement>(null);
  const viewRef = useRef<HTMLDivElement>(null),
    stageRef = useRef<HTMLDivElement>(null),
    miniRef = useRef<SVGRectElement>(null);
  const cam = useRef({ x: 0, y: 0, s: 0.5 });
  const camSet = useRef(false);
  // stable callbacks for the memoised sprites (the latest handlers live in a ref)
  const handlers = useRef({ pick: (_id: string) => {}, focusChar: (_id: string) => {} });
  const pickStable = useCallback((id: string) => handlers.current.pick(id), []);
  const focusStable = useCallback((id: string) => handlers.current.focusChar(id), []);
  // performance: scene items outside the view stop animating (class "off"); see cull()
  const items = useRef<{ el: Element; l: number; t: number; r: number; b: number; off: boolean }[]>([]);
  const codeEls = useRef(new Map<string, Element[]>());
  const codeOn = useRef(new Set<string>());
  const [asleep, setAsleep] = useState(false);
  const drag = useRef<{ x: number; y: number; cx: number; cy: number; moved: boolean } | null>(null);
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<number | null>(null);
  const justDragged = useRef(false);
  // day cycle on Istanbul time: recomputed every 30 s, CSS transitions smooth the steps
  const [dl, setDl] = useState(() => daylight(clockNow()));
  useEffect(() => {
    const t = setInterval(() => setDl(daylight(clockNow())), 30000);
    return () => clearInterval(t);
  }, []);
  const tickMs = 900;

  useEffect(() => {
    loadScene().then(setHtml);
  }, []);

  // ---------- camera ----------
  const vsize = () => {
    const v = viewRef.current;
    return v ? { w: v.clientWidth || 1200, h: v.clientHeight || 700 } : { w: 1200, h: 700 };
  };
  /** Scene items outside the (target) view get class "off": their animations stop, nothing visible changes. */
  const cull = useCallback(() => {
    const list = items.current;
    if (!list.length) return;
    const c = cam.current,
      v = vsize(),
      m = 80;
    const x0 = -c.x / c.s - m,
      y0 = -c.y / c.s - m,
      x1 = x0 + v.w / c.s + 2 * m,
      y1 = y0 + v.h / c.s + 2 * m;
    for (const it of list) {
      const off = it.r < x0 || it.l > x1 || it.b < y0 || it.t > y1;
      if (off !== it.off) {
        it.off = off;
        it.el.classList.toggle('off', off);
      }
    }
  }, []);
  const apply = useCallback(
    (anim: Anim = false) => {
      const c = cam.current,
        v = vsize(),
        w = SW * c.s,
        h = SH * c.s,
        m = 160;
      c.x = w + m * 2 < v.w ? (v.w - w) / 2 : Math.min(m, Math.max(v.w - w - m, c.x));
      c.y = h + m * 2 < v.h ? (v.h - h) / 2 : Math.min(m, Math.max(v.h - h - m, c.y));
      const st = stageRef.current;
      if (st) {
        st.style.transition =
          anim === 'follow'
            ? `transform ${tickMs / 1000}s linear`
            : anim === 'tour'
              ? 'transform 2.4s cubic-bezier(.45,.05,.25,1)'
              : anim === 'cine'
                ? 'transform 8s cubic-bezier(.45,.05,.35,1)'
                : anim
                  ? 'transform .55s cubic-bezier(.2,.7,.2,1)'
                  : 'none';
        st.style.transform = `translate(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px) scale(${c.s.toFixed(4)})`;
      }
      const r = miniRef.current;
      if (r) {
        r.setAttribute('x', ((-c.x / c.s) * MINI.s).toFixed(1));
        r.setAttribute('y', ((-c.y / c.s) * MINI.s).toFixed(1));
        r.setAttribute('width', ((v.w / c.s) * MINI.s).toFixed(1));
        r.setAttribute('height', ((v.h / c.s) * MINI.s).toFixed(1));
      }
      setBigZoom(c.s >= 0.95);
      cull();
    },
    [cull]
  );
  const centerOn = useCallback(
    (X: number, Y: number, s?: number, anim: Anim = 'ease') => {
      const v = vsize(),
        c = cam.current;
      camSet.current = true;
      if (s) c.s = s;
      c.x = v.w / 2 - X * c.s;
      c.y = v.h / 2 - Y * c.s;
      apply(anim);
    },
    [apply]
  );
  const fit = useCallback(
    (anim: false | 'ease' = false) => {
      const v = vsize();
      // the list of rooms covers the left edge on wide screens: fit the campus into what is left
      const panel = full && v.w > 1000 ? 210 : 0;
      const s = Math.min((v.w - panel) / SW, v.h / SH) * (full ? 1.02 : 1.12);
      centerOn(SW / 2 - panel / 2 / s, SH / 2 + 10, s, anim);
    },
    [centerOn, full]
  );
  const zoomAt = (px: number, py: number, f: number) => {
    const c = cam.current,
      ns = Math.max(0.25, Math.min(2.4, c.s * f));
    const sx = (px - c.x) / c.s,
      sy = (py - c.y) / c.s;
    c.s = ns;
    c.x = px - sx * ns;
    c.y = py - sy * ns;
    apply();
  };
  const goAgent = (id: string, s?: number) => {
    const a = engine.agents.find(q => q.id === id);
    if (!a) return;
    const p = iso(a.x, a.y);
    centerOn(p.X, p.Y - 20, s || Math.max(cam.current.s, 1.1));
  };

  useEffect(() => {
    const v = viewRef.current;
    if (!v) return;
    // fit the whole campus until something (a deep link, a pick, the user) has placed the camera; after that a
    // resize only re-clamps, so it no longer throws the view back to the overview
    const ro = new ResizeObserver(() => {
      if (camSet.current) return apply();
      fit(false);
      camSet.current = false;
    });
    ro.observe(v);
    if (!full) return () => ro.disconnect();
    const wheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest?.('.campus-scroll')) return;
      e.preventDefault();
      const r = v.getBoundingClientRect();
      if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX))
        zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)));
      else {
        cam.current.x -= e.deltaX;
        apply();
      }
    };
    v.addEventListener('wheel', wheel, { passive: false });
    return () => {
      ro.disconnect();
      v.removeEventListener('wheel', wheel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full]);

  useEffect(() => {
    const st = stageRef.current;
    if (!html || !st) return;
    const num = (v: string | null) => parseFloat(v || '0') || 0;
    items.current = Array.from(st.querySelectorAll<SVGSVGElement>('.campus-scene > svg'))
      .slice(1) // the floor/wall layer is always on screen
      .map(el => {
        const l = num(el.style.left),
          t = num(el.style.top);
        return { el, l, t, r: l + num(el.getAttribute('width')), b: t + num(el.getAttribute('height')), off: false };
      });
    const map = new Map<string, Element[]>();
    st.querySelectorAll('[data-s]').forEach(el => {
      const k = el.getAttribute('data-s')!;
      map.set(k, [...(map.get(k) || []), el]);
    });
    codeEls.current = map;
    codeOn.current = new Set();
    apply();
  }, [html, apply]);
  // off screen, in a background tab or behind another program: no ticks, CSS animations paused.
  // The pointer over the map wakes it, also while another window has the focus.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let seen = true,
      over = false;
    const upd = () => setAsleep(!seen || document.hidden || !(over || document.hasFocus()));
    const enter = () => {
      over = true;
      upd();
    };
    const leave = () => {
      over = false;
      upd();
    };
    const io = new IntersectionObserver(e => {
      seen = e[0].isIntersecting;
      upd();
    });
    io.observe(el);
    document.addEventListener('visibilitychange', upd);
    window.addEventListener('focus', upd);
    window.addEventListener('blur', upd);
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointerleave', leave);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', upd);
      window.removeEventListener('focus', upd);
      window.removeEventListener('blur', upd);
      el.removeEventListener('pointerenter', enter);
      el.removeEventListener('pointerleave', leave);
    };
  }, []);

  // ---------- live office (Supabase, read only) ----------
  // Only while the campus is on screen and the tab is visible; without the build variables this is a no-op.
  useEffect(() => {
    if (asleep) return;
    return subscribeLive(snap => {
      engine.applyLive(snap, clockNow());
      setTick(n => n + 1);
    });
  }, [engine, asleep]);

  // ---------- simulation clock ----------
  useEffect(() => {
    if (paused || asleep) return;
    const t = setInterval(() => {
      engine.tick(clockNow());
      setTick(n => n + 1);
      if (follow) {
        const a = engine.agents.find(q => q.id === follow);
        if (a) {
          const p = iso(a.x, a.y);
          centerOn(p.X, p.Y - 20, undefined, 'follow');
        }
      }
    }, tickMs);
    return () => clearInterval(t);
  }, [engine, follow, paused, asleep, centerOn]);

  // preview: slow tour across zones
  useEffect(() => {
    if (full || !tour?.length || !html || focus !== null) return;
    let i = 0;
    const go = () => {
      const z = ZONES[tour[i % tour.length]];
      centerOn(z.c[0], z.c[1], 0.95, 'tour');
      i++;
    };
    const first = setTimeout(go, 1200),
      t = setInterval(go, 6500);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [full, tour, html, centerOn, focus]);
  useEffect(() => {
    if (full || focus === null || !html) return;
    const z = ZONES[focus];
    centerOn(z.c[0], z.c[1], Math.max(0.8, Math.min(1.25, vsize().w / (z.w + 120))), 'tour');
  }, [full, focus, html, centerOn]);

  // external selection (team cards, buttons) moves the camera; clicks on the map do not
  const internalPick = useRef<string | null>(null);
  useEffect(() => {
    if (!selected || !html || !full) return;
    if (internalPick.current === selected) {
      internalPick.current = null;
      return;
    }
    goAgent(selected, 1.2);
    setFlash(selected);
    const t = setTimeout(() => setFlash(null), 5200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, html]);

  // photo mode
  const enterPhoto = () => {
    setPhoto(true);
    setRoom(null);
    onSelect?.(null);
    setFollow(null);
    setCine(!reducedMotion());
  };
  const exitPhoto = () => {
    setPhoto(false);
    setCine(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  useEffect(() => {
    if (!photo || !cine) return;
    const order = ZONES.map((_, i) => i).sort(() => Math.random() - 0.5);
    let k = 0;
    const go = () => {
      const z = ZONES[order[k++ % order.length]];
      centerOn(z.c[0], z.c[1], Math.max(0.85, Math.min(1.4, (vsize().w / (z.w + 260)) * 1.1)), 'cine');
    };
    go();
    const t = setInterval(go, 8600);
    return () => clearInterval(t);
  }, [photo, cine, centerOn]);
  useEffect(() => {
    if (!photo) return;
    let t = setTimeout(() => setIdle(true), 2600);
    const wake = () => {
      setIdle(false);
      clearTimeout(t);
      t = setTimeout(() => setIdle(true), 2600);
    };
    const el = rootRef.current;
    el?.addEventListener('pointermove', wake);
    el?.addEventListener('keydown', wake);
    return () => {
      clearTimeout(t);
      setIdle(false);
      el?.removeEventListener('pointermove', wake);
      el?.removeEventListener('keydown', wake);
    };
  }, [photo]);
  const savePng = async () => {
    const st = stageRef.current;
    if (!st || shooting) return;
    setShooting(true);
    try {
      const v = vsize(),
        l = dl.local,
        p2 = (n: number) => String(n).padStart(2, '0');
      const stamp = `${l.year}-${p2(l.month)}-${p2(l.day)} ${clockText(l.minutes)}`;
      const blob = await snapshotPng(st, v.w, v.h, { ...cam.current }, `NEXA LAB kampüsü · simülasyon · ${stamp}`);
      download(blob, `nexa-kampus-${stamp.replace(/[ :]/g, '-')}.png`);
    } finally {
      setShooting(false);
    }
  };

  // a selected person replaces an open room card
  useEffect(() => {
    if (selected) setRoom(null);
  }, [selected]);
  const openRoom = (i: number, focus = false) => {
    onSelect?.(null);
    setFollow(null);
    setRoom(i);
    if (focus) setTimeout(() => roomRef.current?.focus({ preventScroll: true }), 0);
  };
  /** Clicking the floor opens the card of the room under the pointer (screen → tile coordinates). */
  const onMapClick = (e: React.MouseEvent) => {
    if (!full || justDragged.current) return;
    if ((e.target as HTMLElement).closest('button, a, aside, .campus-zones, .campus-feed, .campus-mini, .campus-tools'))
      return;
    const r = viewRef.current!.getBoundingClientRect(),
      c = cam.current;
    const sx = (e.clientX - r.left - c.x) / c.s,
      sy = (e.clientY - r.top - c.y) / c.s;
    const d = (sx - OX) / 32,
      s = (sy - OY) / 16;
    const z = zoneOf((d + s) / 2, (s - d) / 2);
    if (z >= 0) openRoom(z);
    else setRoom(null);
  };

  // follow the selected route step
  useEffect(() => {
    if (!route || !full) return;
    const step = route.steps[route.current];
    if (step) goAgent(step.id, Math.max(cam.current.s, 0.85));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route?.current, route?.steps]);

  // ---------- pointer: drag + pinch ----------
  const onDown = (e: React.PointerEvent) => {
    if (!full || (e.pointerType === 'mouse' && e.button !== 0)) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()];
      pinch.current = Math.hypot(a.x - b.x, a.y - b.y);
    }
    drag.current = { x: e.clientX, y: e.clientY, cx: cam.current.x, cy: cam.current.y, moved: false };
  };
  const onMove = (e: React.PointerEvent) => {
    if (!ptrs.current.has(e.pointerId)) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size >= 2 && pinch.current) {
      const [a, b] = [...ptrs.current.values()],
        d = Math.hypot(a.x - b.x, a.y - b.y),
        r = viewRef.current!.getBoundingClientRect();
      zoomAt((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, d / pinch.current);
      pinch.current = d;
      if (drag.current) drag.current.moved = true;
      return;
    }
    const dr = drag.current;
    if (!dr) return;
    const dx = e.clientX - dr.x,
      dy = e.clientY - dr.y;
    if (!dr.moved && Math.hypot(dx, dy) > 5) {
      dr.moved = true;
      viewRef.current?.setPointerCapture(e.pointerId);
      setFollow(null);
      setCine(false);
      setGrab(true);
    }
    if (dr.moved) {
      cam.current.x = dr.cx + dx;
      cam.current.y = dr.cy + dy;
      apply();
    }
  };
  const onUp = (e: React.PointerEvent) => {
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size < 2) pinch.current = null;
    if (drag.current?.moved) {
      justDragged.current = true;
      setTimeout(() => {
        justDragged.current = false;
      }, 50);
    }
    drag.current = null;
    setGrab(false);
  };
  const onMini = (e: React.PointerEvent<SVGSVGElement>) => {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    setFollow(null);
    centerOn(
      (((e.clientX - r.left) / r.width) * MINI.w) / MINI.s,
      (((e.clientY - r.top) / r.height) * MINI.h) / MINI.s,
      Math.max(cam.current.s, 0.8)
    );
  };

  // ---------- derived ----------
  const occ = engine.occupied();
  const rootCls = [
    'campus',
    full ? 'campus-full' : 'campus-preview',
    dl.dark > 0.5 ? 'is-night' : '',
    winterMonth(dl.local.month) ? 'season-winter' : '',
    grab ? 'grabbing' : '',
    bigZoom ? 'lod-near' : '',
    asleep ? 'asleep' : '',
    photo ? 'photo-mode' : '',
    photo && idle ? 'photo-idle' : '',
    occ.has('play:pingL') && occ.has('play:pingR') ? 'ball-on' : '',
    occ.has('gym:bag') ? 'bag-on' : '',
    ...[0, 1, 2].map(k => (occ.has('gym:tread' + k) ? 'belt' + k + '-on' : '')),
    ...[0, 1, 2].map(k => (occ.has('play:arcade' + k) ? 'arc' + k + '-on' : ''))
  ]
    .filter(Boolean)
    .join(' ');
  const inFilter = (id: string) => filter === 'all' || category(id) === filter;
  const stats = { desk: 0, meet: 0, cafe: 0, fun: 0 };
  for (const a of engine.agents)
    if (!a.path.length) {
      if (a.act === 'work') stats.desk++;
      else if (a.act === 'meeting' || a.act === 'visit' || a.act === 'talk') stats.meet++;
      else if (a.act === 'coffee') stats.cafe++;
      else stats.fun++;
    }
  const seen: Record<string, number> = {};
  const routePts = route
    ? route.steps.map(s => {
        const a = engine.agents.find(q => q.id === s.id),
          p = a ? iso(a.x, a.y) : { X: 0, Y: 0 };
        const n = (seen[s.id] = (seen[s.id] ?? -1) + 1); // the same person twice: fan the markers out
        return [p.X + n * 22, p.Y - 22] as [number, number];
      })
    : [];
  const sel = selected ? engine.agents.find(a => a.id === selected) : null;
  const today = DAY_EVENTS[dl.local.weekday] || null;
  const winter = winterMonth(dl.local.month);
  // the day badge opens the room that hosts today's meeting (Friday: Boardroom, Sunday: Amfi)
  const dayZone = today ? ZONES.findIndex(z => z.name === ROOMS[today.room]?.zone) : -1;
  // code scrolls on the screens of desks where someone is working right now
  const busySeats = engine.agents
    .filter(a => !a.path.length && a.act === 'work' && /^(seat|studio):/.test(a.spot))
    .map(a => a.spot)
    .join('|');
  useEffect(() => {
    const now = new Set(busySeats ? busySeats.split('|') : []),
      was = codeOn.current;
    for (const k of was) if (!now.has(k)) codeEls.current.get(k)?.forEach(el => el.classList.remove('on'));
    for (const k of now) if (!was.has(k)) codeEls.current.get(k)?.forEach(el => el.classList.add('on'));
    codeOn.current = now;
  }, [busySeats, html]);
  const pick = (id: string, move = false) => {
    if (justDragged.current) return;
    if (!move) internalPick.current = id;
    onSelect?.(id);
  };
  // keyboard (Tab) focus on a character: keep the overflow box unscrolled and bring the person into view
  const focusChar = (id: string) => {
    const v = viewRef.current;
    if (v) v.scrollTop = v.scrollLeft = 0;
    setKbFocus(id);
    const a = engine.agents.find(q => q.id === id);
    if (!full || !a) return;
    const p = iso(a.x, a.y),
      c = cam.current,
      vs = vsize();
    const sx = c.x + p.X * c.s,
      sy = c.y + p.Y * c.s;
    if (sx < 80 || sy < 80 || sx > vs.w - 80 || sy > vs.h - 80) centerOn(p.X, p.Y - 20);
  };
  handlers.current = { pick, focusChar };

  return (
    <div
      ref={rootRef}
      className={rootCls}
      style={
        {
          '--sky': dl.sky,
          '--dark': dl.dark.toFixed(3),
          '--tint': dl.tint.toFixed(3),
          '--lights': dl.lights.toFixed(3)
        } as React.CSSProperties
      }
    >
      <div
        ref={viewRef}
        className="campus-view"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onClick={onMapClick}
        onKeyDown={e => {
          if ((e.target as HTMLElement).closest('input, textarea')) return;
          const t = e.target as HTMLElement;
          const onMap = full && (t === viewRef.current || t.classList.contains('sprite'));
          if (onMap && !e.ctrlKey && !e.metaKey && !e.altKey) {
            const k = e.key,
              st = e.shiftKey ? 200 : 70,
              v = vsize();
            if (k.startsWith('Arrow')) {
              e.preventDefault();
              setFollow(null);
              setCine(false);
              cam.current.x += k === 'ArrowLeft' ? st : k === 'ArrowRight' ? -st : 0;
              cam.current.y += k === 'ArrowUp' ? st : k === 'ArrowDown' ? -st : 0;
              apply('ease');
              return;
            }
            if (k === '+' || k === '=' || e.code === 'NumpadAdd') {
              e.preventDefault();
              zoomAt(v.w / 2, v.h / 2, 1.25);
              return;
            }
            if (k === '-' || k === '_' || e.code === 'NumpadSubtract') {
              e.preventDefault();
              zoomAt(v.w / 2, v.h / 2, 1 / 1.25);
              return;
            }
            if (k === '0') {
              e.preventDefault();
              setFollow(null);
              fit('ease');
              return;
            }
          }
          if ((e.key === 'h' || e.key === 'H') && full && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            if (photo) exitPhoto();
            else enterPhoto();
            return;
          }
          if (e.key !== 'Escape') return;
          if (photo) exitPhoto();
          else if (room !== null) setRoom(null);
          else if (selected) onSelect?.(null);
        }}
        aria-label="NEXA kampüsü — izometrik ofis haritası"
        {...(full
          ? {
              tabIndex: 0,
              role: 'region',
              'aria-roledescription': 'kampüs haritası',
              'aria-describedby': 'campus-keys'
            }
          : {})}
        onBlur={e => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setKbFocus(null);
        }}
      >
        <div ref={stageRef} className="campus-stage" style={{ width: SW, height: SH }}>
          {html && <Scene html={html} />}
          {html && <WindowWeather kind={dl.weather} width={SW} height={SH} />}
          {(full ? room : focus) !== null && (
            <svg className="campus-roomline" width={SW} height={SH} aria-hidden="true">
              <polygon
                points={(() => {
                  const [x1, y1, x2, y2] = ZONES[(full ? room : focus)!].r;
                  return [iso(x1, y1), iso(x2, y1), iso(x2, y2), iso(x1, y2)].map(p => p.X + ',' + p.Y).join(' ');
                })()}
                stroke={ZONES[(full ? room : focus)!].color}
                fill={ZONES[(full ? room : focus)!].color}
              />
            </svg>
          )}
          {html &&
            engine.agents.map(a => (
              <Sprite
                key={a.id}
                a={a}
                engine={engine}
                sel={selected === a.id}
                onPick={pickStable}
                onFocus={focusStable}
                dim={!inFilter(a.id)}
                mine={NAMES[a.id].group === 'gorkem'}
                cocoa={winter}
                flash={flash === a.id}
                bubble={engine.bubbles[a.id]?.e}
                glow={!!engine.glow[a.id]}
                live={liveKey(a.id)}
                showTag={
                  kbFocus === a.id ||
                  names ||
                  (bigZoom && inFilter(a.id)) ||
                  (NAMES[a.id].kind === 'human' && inFilter(a.id)) ||
                  (filter !== 'all' && inFilter(a.id))
                }
              />
            ))}
          {html && engine.bots.map(b => <Mascot key={b.id} engine={engine} b={b} tag={names || bigZoom} />)}
          {html &&
            engine.cats.map(c => <OfficeCat key={c.id} engine={engine} c={c} tag={names || bigZoom} winter={winter} />)}
          {html && engine.planes.length > 0 && <Planes engine={engine} />}
          {route && routePts.length > 1 && (
            <svg className="campus-route" width={SW} height={SH} aria-hidden="true">
              <polyline
                points={routePts.map(p => p.join(',')).join(' ')}
                fill="none"
                stroke={route.color || '#7cf2d0'}
                strokeWidth="3"
                className="route-dash"
              />
              {routePts.map((p, i) => (
                <g key={i}>
                  <circle
                    cx={p[0]}
                    cy={p[1] - 28}
                    r={i === route.current ? 11 : 8}
                    fill={i <= route.current ? route.color || '#7cf2d0' : '#10162e'}
                    stroke={route.color || '#7cf2d0'}
                    strokeWidth="2"
                    className={i === route.current ? 'route-now' : ''}
                  />
                  <text
                    x={p[0]}
                    y={p[1] - 24}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={i <= route.current ? '#06121a' : '#e8ebff'}
                  >
                    {i + 1}
                  </text>
                </g>
              ))}
            </svg>
          )}
          <div className="campus-tint" />
          <div className="campus-night" />
        </div>
        {!html && <div className="campus-loading">Kampüs yükleniyor…</div>}
        {full && (
          <p className="campus-keys" id="campus-keys">
            <kbd>← ↑ → ↓</kbd> kaydır <kbd>+</kbd>
            <kbd>−</kbd> yakınlaştır <kbd>0</kbd> tümü <kbd>Tab</kbd> karakterler <kbd>Enter</kbd> detay <kbd>H</kbd>{' '}
            fotoğraf <kbd>Esc</kbd> kapat
          </p>
        )}

        {full && (
          <div className="campus-status" aria-label="Kampüs saati">
            <span>
              <i aria-hidden="true">{dl.dark > 0.5 ? '☾' : '☀'}</i>
              {clockText(dl.local.minutes)} · {dl.phase}
              {dl.weather === 'rain' ? ' · yağmurlu' : dl.weather === 'snow' ? ' · karlı' : ''}
              <small> · İstanbul</small>
            </span>
            {today && (
              <button
                type="button"
                className="day-badge"
                style={{ ['--c' as string]: today.color }}
                onClick={() => {
                  if (dayZone < 0) return;
                  const z = ZONES[dayZone];
                  centerOn(z.c[0], z.c[1], Math.max(cam.current.s, 0.95));
                  openRoom(dayZone, true);
                }}
                aria-label={`Bugün ${today.day}: ${today.badge}. ${ROOMS[today.room]?.zone || ''} kartını aç`}
              >
                ★ {today.day} · {today.badge}
              </button>
            )}
          </div>
        )}
        {!full && today && (
          <span className="day-badge preview" style={{ ['--c' as string]: today.color }}>
            ★ {today.day} · {today.badge}
          </span>
        )}

        {full && engine.banner && (
          <div className="campus-banner" role="status" style={{ borderColor: engine.banner.color }}>
            <i style={{ background: engine.banner.color }} />
            <b style={{ color: engine.banner.color }}>{engine.banner.title}</b>
            <span>{engine.banner.text}</span>
          </div>
        )}

        {full && (
          <div className="campus-tools">
            <button
              type="button"
              onClick={() => {
                const v = vsize();
                zoomAt(v.w / 2, v.h / 2, 1.3);
              }}
              aria-label="Yakınlaştır"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => {
                const v = vsize();
                zoomAt(v.w / 2, v.h / 2, 1 / 1.3);
              }}
              aria-label="Uzaklaştır"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => {
                setFollow(null);
                fit('ease');
              }}
              aria-label="Tüm kampüsü göster"
            >
              ⤢
            </button>
            <button
              type="button"
              onClick={() => setNames(n => !n)}
              aria-pressed={names}
              aria-label="İsim etiketleri"
              className={names ? 'on' : ''}
            >
              Aa
            </button>
            <button type="button" onClick={enterPhoto} aria-label="Fotoğraf modu (H)" title="Fotoğraf modu (H)">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M4 7h3l1.6-2h6.8L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zm8 2.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"
                  fill="currentColor"
                />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setPaused(p => !p)}
              aria-pressed={paused}
              aria-label={paused ? 'Devam et' : 'Duraklat'}
            >
              {paused ? '▶' : '❚❚'}
            </button>
          </div>
        )}

        {full && photo && (
          <div className="campus-photo-bar" role="toolbar" aria-label="Fotoğraf modu">
            <span className="mono">Fotoğraf modu</span>
            <button
              type="button"
              aria-pressed={cine}
              disabled={reducedMotion()}
              title={reducedMotion() ? 'Hareket azaltma açık: tur kapalı' : undefined}
              onClick={() => setCine(c => !c)}
            >
              {cine ? 'Turu durdur' : 'Sinematik tur'}
            </button>
            <button type="button" onClick={savePng} disabled={shooting}>
              {shooting ? 'Hazırlanıyor…' : 'PNG indir'}
            </button>
            {typeof document !== 'undefined' && document.fullscreenEnabled && (
              <button
                type="button"
                onClick={() =>
                  document.fullscreenElement
                    ? document.exitFullscreen().catch(() => {})
                    : rootRef.current?.requestFullscreen().catch(() => {})
                }
              >
                Tam ekran
              </button>
            )}
            <button type="button" onClick={exitPhoto} aria-label="Fotoğraf modundan çık (Esc)">
              Çık
            </button>
          </div>
        )}

        {full && (
          <div className="campus-zones campus-scroll">
            <span className="eyebrow">Bölgeye git</span>
            {ZONES.map((z, i) => {
              if (PROJECT_ZONES.has(z.name)) {
                // the project rooms are listed once, as the wing, where its first room would be
                if (i !== PROJECT_WING.zones[0]) return null;
                const here = engine.agents.filter(a => PROJECT_WING.zones.includes(zoneOf(a.x, a.y))).length;
                return (
                  <button
                    type="button"
                    key={PROJECT_WING.name}
                    aria-label={`${PROJECT_WING.name} kanadına git`}
                    aria-current={room !== null && PROJECT_WING.zones.includes(room) ? 'true' : undefined}
                    onClick={() =>
                      centerOn(
                        PROJECT_WING.c[0],
                        PROJECT_WING.c[1],
                        Math.max(0.7, Math.min(1.3, vsize().w / (PROJECT_WING.w + 160)))
                      )
                    }
                  >
                    <i style={{ background: PROJECT_WING.color }} />
                    <span>{PROJECT_WING.name}</span>
                    <small>{here || ''}</small>
                  </button>
                );
              }
              return (
                <button
                  type="button"
                  key={z.name}
                  aria-label={`${z.name} — odaya git, oda kartını aç`}
                  aria-current={room === i ? 'true' : undefined}
                  onClick={e => {
                    centerOn(z.c[0], z.c[1], Math.max(0.9, Math.min(1.3, vsize().w / (z.w + 160))));
                    openRoom(i, e.detail === 0);
                  }}
                >
                  <i style={{ background: z.color }} />
                  <span>{z.name}</span>
                  <small>{engine.agents.filter(a => zoneOf(a.x, a.y) === i).length || ''}</small>
                </button>
              );
            })}
          </div>
        )}

        {full && (
          <div className="campus-feed" role="log" aria-label="Canlı akış">
            <span className="eyebrow">
              Canlı akış · {stats.desk} masada · {stats.meet} toplantıda · {stats.cafe} kafede
            </span>
            {engine.feed.slice(0, 4).map(f => (
              <div key={f.id}>
                <time>{f.time}</time> <b style={{ color: f.color }}>{f.who}</b> {f.text}
              </div>
            ))}
          </div>
        )}

        {full && (
          <div className="campus-mini">
            <svg
              width={MINI.w}
              height={MINI.h}
              viewBox={`0 0 ${MINI.w} ${MINI.h}`}
              onPointerDown={onMini}
              role="img"
              aria-label="Mini harita — tıklayınca oraya gider"
            >
              {MINI.zones.map((z, i) => (
                <polygon
                  key={i}
                  points={z.pts.map(p => p.join(',')).join(' ')}
                  fill={z.base ? '#dfe4d6' : z.color}
                  fillOpacity={z.base ? 1 : 0.4}
                  stroke="#171b1d"
                  strokeOpacity={0.5}
                  strokeWidth="0.8"
                />
              ))}
              {engine.agents.map(a => {
                const p = iso(a.x, a.y),
                  m = NAMES[a.id];
                return (
                  <circle
                    key={a.id}
                    cx={p.X * MINI.s}
                    cy={p.Y * MINI.s}
                    r={a.id === 'gorkem' ? 3 : m.kind === 'human' ? 2.3 : 1.6}
                    fill={m.color}
                    opacity={inFilter(a.id) ? 1 : 0.2}
                  />
                );
              })}
              <rect
                ref={miniRef}
                x="0"
                y="0"
                width="10"
                height="10"
                fill="none"
                stroke="#b92c17"
                strokeWidth="2"
                rx="2"
              />
            </svg>
          </div>
        )}

        {full &&
          room !== null &&
          !sel &&
          (() => {
            const z = ZONES[room];
            const inside = engine.agents.filter(a => zoneOf(a.x, a.y) === room);
            const mt = engine.meetings.find(m => ROOMS[m.room]?.zone === z.name);
            return (
              <aside
                ref={roomRef}
                tabIndex={-1}
                className="campus-detail campus-room campus-scroll"
                aria-labelledby="campus-room-title"
                style={{ ['--c' as string]: z.color }}
              >
                <header>
                  <div className="avatar room-swatch" style={{ background: z.color }} aria-hidden="true">
                    ⌂
                  </div>
                  <div>
                    <h3 id="campus-room-title" style={{ color: z.color }}>
                      {z.name}
                    </h3>
                    <p>Oda kartı</p>
                  </div>
                  <button type="button" onClick={() => setRoom(null)} aria-label="Oda kartını kapat">
                    ×
                  </button>
                </header>
                {ROOM_INFO[z.name] && <p className="note">{ROOM_INFO[z.name]}</p>}
                {today && z.name === 'Boardroom' && (
                  <p className="note day-note" style={{ ['--c' as string]: today.color }}>
                    Bugün {today.day.toLocaleLowerCase('tr')}: {today.badge.toLocaleLowerCase('tr')}. {today.title}{' '}
                    toplantısı burada sık sık başlar.
                  </p>
                )}
                {mt && (
                  <div className="now" role="status">
                    <small>Süren toplantı</small>
                    <span>
                      <i className="room-dot" style={{ background: mt.color }} />
                      {mt.title} · {engine.agents.filter(a => a.group === mt.id).length} katılımcı
                    </span>
                  </div>
                )}
                <div className="chips">
                  <small>Şu an içeride · {inside.length}</small>
                  {inside.length ? (
                    inside.map(a => (
                      <button type="button" key={a.id} onClick={() => pick(a.id, true)}>
                        <i style={{ background: NAMES[a.id].color }} />
                        {shortName(a.id)}
                      </button>
                    ))
                  ) : (
                    <span className="muted">Şu an kimse yok.</span>
                  )}
                </div>
                <div className="row">
                  <button type="button" onClick={() => centerOn(z.c[0], z.c[1], Math.max(cam.current.s, 0.9))}>
                    Kamerayı götür
                  </button>
                </div>
              </aside>
            );
          })()}

        {full &&
          sel &&
          (() => {
            const m = NAMES[sel.id],
              human = m.kind === 'human',
              lv = liveOf(sel.id),
              // with the live layer on, a simulated "live" agent is honestly marked offline
              offline = LIVE_ENABLED && !human && m.mode === 'live' && !lv,
              live = !offline && m.mode === 'live',
              zi = zoneOf(sel.x, sel.y);
            const team = human
              ? OWNED[sel.id] || []
              : NAMES[m.owner] && m.owner !== sel.id && m.owner !== 'gorkem'
                ? [m.owner]
                : [];
            return (
              <aside className="campus-detail campus-scroll" aria-label="Detay">
                <header>
                  <div className="avatar" style={{ background: m.color }}>
                    {displayName(sel.id).charAt(0)}
                  </div>
                  <div>
                    <h3 style={{ color: m.color }}>{displayName(sel.id)}</h3>
                    <p>{m.role}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect?.(null);
                      setFollow(null);
                    }}
                    aria-label="Kapat"
                  >
                    ×
                  </button>
                </header>
                {(lv || offline || live) && (
                  <span className="badge" style={{ borderColor: live ? '#0b6b44' : '#4b6156' }}>
                    {lv ? 'CANLI · Claude Code' : offline ? 'ÇEVRİMDIŞI · simülasyon' : 'CANLI · yerel Yaver'}
                  </span>
                )}
                <div className="now">
                  <small>Şu an · {zi >= 0 ? ZONES[zi].name : 'Koridor'}</small>
                  <span>{engine.statusOf(sel)}</span>
                  {lv && (
                    <small className="live-meta">
                      {lv.task ? lv.task + ' · ' : ''}son aktivite {agoText(lv.at)}
                    </small>
                  )}
                </div>
                {notesFor(sel.id).map((n, i) => (
                  <p key={i} className="note">
                    {n}
                  </p>
                ))}
                {team.length > 0 && (
                  <div className="chips">
                    <small>{human ? 'Asistanı' : 'Sahibi'}</small>
                    {team.map(id => (
                      <button
                        type="button"
                        key={id}
                        onClick={() => {
                          onSelect?.(id);
                          goAgent(id);
                        }}
                      >
                        <i style={{ background: NAMES[id].color }} />
                        {shortName(id)}
                      </button>
                    ))}
                  </div>
                )}
                <div className="row">
                  <button
                    type="button"
                    className={follow === sel.id ? 'primary' : ''}
                    onClick={() => {
                      const on = follow === sel.id;
                      setFollow(on ? null : sel.id);
                      if (!on) goAgent(sel.id);
                    }}
                  >
                    {follow === sel.id ? 'Takibi bırak' : 'Takip et'}
                  </button>
                  <button type="button" onClick={() => goAgent(sel.id)}>
                    Kamerayı götür
                  </button>
                </div>
              </aside>
            );
          })()}
      </div>
    </div>
  );
}
