import { newYear } from '../lib/season';

const HAT = newYear().on;

export default function Logo({ lab = false }: { lab?: boolean }) {
  return (
    <span className="logo">
      <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7cf2d0" />
            <stop offset="1" stopColor="#9d8cff" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="#0f1528" stroke="#273056" />
        <path d="M18 46V18h7l14 18V18h7v28h-7L25 28v18z" fill="url(#lg)" />
        {HAT && (
          <g className="logo-hat">
            <path d="M34 8 Q46 -14 66 -4 L60 10 Z" fill="#e05050" />
            <rect x="31" y="5" width="32" height="8" rx="4" fill="#f4f6ff" transform="rotate(12 47 9)" />
            <circle cx="66" cy="-4" r="4.5" fill="#f4f6ff" />
          </g>
        )}
      </svg>
      <b>NEXA</b>
      {lab && <em>LAB</em>}
    </span>
  );
}
