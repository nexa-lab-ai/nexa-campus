// The campus character drawing, shared by the map sprites and the team page cards (same look everywhere).
import { LOOK, NAMES } from './engine';

// Very dark hair disappears against the night-blue floor; lift it a little so the head never reads as bald.
export function readableHair(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255;
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  if (lum >= 0.2) return hex;
  const k = 0.4; // mix toward a warm grey
  const mix = (c: number, t: number) => Math.round(c + (t - c) * k);
  return '#' + [mix(r, 120), mix(g, 104), mix(b, 112)].map(v => v.toString(16).padStart(2, '0')).join('');
}

type Props = {
  id: string;
  sit?: boolean;
  back?: boolean;
  cup?: boolean;
  laptop?: boolean;
  cocoa?: boolean;
  width?: number;
  height?: number;
  className?: string;
};

export default function CharacterSvg({
  id,
  sit = false,
  back = false,
  cup = false,
  laptop = false,
  cocoa = false,
  width = 28,
  height = 46,
  className
}: Props) {
  const m = NAMES[id],
    lk = LOOK[id],
    hair = readableHair(lk.hair),
    style = lk.style,
    human = m.kind === 'human';
  return (
    <svg width={width} height={height} viewBox="0 0 28 46" aria-hidden="true" className={className}>
      {sit ? (
        <>
          <rect x="6" y="19" width="16" height="16" rx="6" fill={m.color} />
          <rect x="7" y="31" width="14" height="4" rx="2" fill="#000" opacity="0.25" />
        </>
      ) : (
        <>
          <ellipse cx="14" cy="43" rx="10" ry="3.5" fill="#000" opacity="0.4" />
          <rect x="8.5" y="34" width="4.5" height="9" rx="2" fill="#262a40" />
          <rect x="15" y="34" width="4.5" height="9" rx="2" fill="#262a40" />
          <rect x="6" y="19" width="16" height="19" rx="7" fill={m.color} />
        </>
      )}
      {!back ? (
        <>
          <rect x="10" y="20" width="8" height="3" rx="1.5" fill="#fff" opacity="0.35" />
          <circle cx="14" cy="12" r="7.5" fill={lk.skin} />
          <circle cx="11.4" cy="12.8" r="0.95" fill="#2a1a12" />
          <circle cx="16.6" cy="12.8" r="0.95" fill="#2a1a12" />
          {style === 'long' && (
            // one hood-shaped piece: covers the crown and falls down both sides of the face
            <path
              d="M5.2 21.5 V11 C5.2 1.8 22.8 1.8 22.8 11 V21.5 H19.6 V11.6 C17.6 9 10.4 9 8.4 11.6 V21.5 Z"
              fill={hair}
              stroke="#ffffff"
              strokeOpacity={0.28}
              strokeWidth={0.7}
            />
          )}
          {style === 'curly' &&
            [
              [8, 8, 3],
              [11, 5.2, 3.2],
              [14.6, 4.4, 3.3],
              [18, 5.4, 3.1],
              [20.4, 8.4, 2.8]
            ].map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} fill={hair} />)}
          {(style === 'short' || style === 'bun') && (
            // crown reaches the top of the head (y 4.5) so it never looks bald
            <path
              d="M6.4 11 C6 2.2 22 2.2 21.6 11 C18 8.6 10 8.6 6.4 11 Z"
              fill={hair}
              stroke="#ffffff"
              strokeOpacity={0.28}
              strokeWidth={0.7}
            />
          )}
          {style === 'bun' && <circle cx="14" cy="3.6" r="3.2" fill={hair} />}
          {style !== 'cap' && (
            <path
              d="M10.2 6.4 Q14 4.7 17.8 6.4"
              fill="none"
              stroke="#ffffff"
              strokeOpacity={0.3}
              strokeWidth={0.9}
              strokeLinecap="round"
            />
          )}
          {style === 'cap' && (
            <>
              <path d="M6.4 10 C7 3.6 21 3.6 21.6 10 Z" fill={m.color} />
              <rect x="12" y="8.6" width="12" height="2.2" rx="1.1" fill={m.color} />
            </>
          )}
          {lk.acc === 'glasses' && (
            <>
              <circle cx="11.2" cy="12.6" r="2.3" fill="none" stroke="#14151c" />
              <circle cx="16.8" cy="12.6" r="2.3" fill="none" stroke="#14151c" />
              <line x1="13.5" y1="12.6" x2="14.5" y2="12.6" stroke="#14151c" />
            </>
          )}
        </>
      ) : (
        <>
          <circle cx="14" cy="12" r="7.5" fill={hair} stroke="#ffffff" strokeOpacity={0.22} strokeWidth={0.7} />
          <rect x="12" y="18" width="4" height="2" fill={lk.skin} />
          {style === 'long' && <rect x="7" y="12" width="14" height="10" rx="4" fill={hair} />}
          {style === 'bun' && <circle cx="14" cy="4" r="3.2" fill={hair} />}
          {style === 'cap' && <path d="M6.4 11 C7 3.4 21 3.4 21.6 11 Z" fill={m.color} />}
        </>
      )}
      {lk.acc === 'phones' && (
        <>
          <path d="M5.6 12 A8.6 8.6 0 0 1 22.4 12" fill="none" stroke="#14151c" strokeWidth="1.8" />
          <rect x="3.6" y="10" width="3.4" height="5.4" rx="1.5" fill="#14151c" />
          <rect x="21" y="10" width="3.4" height="5.4" rx="1.5" fill="#14151c" />
        </>
      )}
      {cup && (
        <>
          <rect x="20" y="25" width="6" height="7" rx="1.5" fill={cocoa ? '#8a4f2e' : '#f4f1ea'} />
          <rect x="20" y="25" width="6" height="2" fill={cocoa ? '#fff4e6' : '#5a3a24'} />
          <path
            className="yhq-steam"
            d="M22 22 q1.5 -2 0 -4 M24.5 22 q1.5 -2 0 -4"
            stroke="#fff"
            strokeWidth="0.8"
            fill="none"
          />
        </>
      )}
      {laptop && (
        <>
          <rect x="1" y="26" width="10" height="7" rx="1" fill="#c9cfda" />
          <rect x="2" y="27" width="8" height="5" rx="0.5" fill="#2a3157" />
        </>
      )}
      {human && (
        <path
          d="M14 21.2 l1.1 2.2 2.4 .3 -1.8 1.6 .5 2.4 -2.2 -1.2 -2.2 1.2 .5 -2.4 -1.8 -1.6 2.4 -.3 z"
          fill="#0b0f24"
          opacity="0.7"
        />
      )}
    </svg>
  );
}
