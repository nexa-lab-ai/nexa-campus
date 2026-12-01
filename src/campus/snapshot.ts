// PNG export for the photo mode, without extra dependencies: the visible part of the stage (scene SVGs,
// characters, mascot, weather, night/tint overlays) is recomposed into one SVG and drawn on a canvas.
type Cam = { x: number; y: number; s: number };

const PAINT = ['fill', 'stroke', 'opacity', 'fill-opacity', 'stroke-opacity', 'stroke-width', 'stroke-dasharray'];

/** Copy CSS-driven paint (class rules, variables, current animation values) onto inline styles. */
function inlinePaint(src: Element, dst: Element) {
  const a = src.querySelectorAll('[class]'),
    b = dst.querySelectorAll('[class]');
  for (let i = 0; i < a.length; i++) {
    const cs = getComputedStyle(a[i]);
    (b[i] as SVGElement).setAttribute('style', PAINT.map(p => `${p}:${cs.getPropertyValue(p)}`).join(';'));
    b[i].removeAttribute('class');
  }
}

function nested(svg: SVGSVGElement, x: number, y: number, opacity = 1) {
  const c = svg.cloneNode(true) as SVGSVGElement;
  inlinePaint(svg, c);
  c.removeAttribute('style');
  c.removeAttribute('class');
  c.setAttribute('x', String(x));
  c.setAttribute('y', String(y));
  c.setAttribute('overflow', 'visible');
  if (opacity < 1) c.setAttribute('opacity', String(opacity));
  return new XMLSerializer().serializeToString(c);
}

export async function snapshotPng(stage: HTMLElement, w: number, h: number, cam: Cam, caption: string) {
  // visible stage rectangle (with a margin for tall items)
  const vx = -cam.x / cam.s - 80,
    vy = -cam.y / cam.s - 120,
    vw = w / cam.s + 160,
    vh = h / cam.s + 240;
  const visible = (l: number, t: number, ww: number, hh: number) =>
    l < vx + vw && l + ww > vx && t < vy + vh && t + hh > vy;
  const layers: { z: number; svg: string }[] = [];
  const num = (v: string) => parseFloat(v) || 0;

  for (const el of Array.from(stage.querySelectorAll<SVGSVGElement>('.campus-scene > svg'))) {
    const l = num(el.style.left),
      t = num(el.style.top),
      ww = num(el.getAttribute('width') || '0'),
      hh = num(el.getAttribute('height') || '0');
    if (!visible(l, t, ww, hh)) continue;
    layers.push({ z: num(el.style.zIndex), svg: nested(el, l, t) });
  }
  for (const el of Array.from(stage.querySelectorAll<SVGSVGElement>(':scope > svg'))) {
    const z = num(getComputedStyle(el).zIndex);
    layers.push({ z, svg: nested(el, 0, 0) });
  }
  for (const el of Array.from(stage.querySelectorAll<HTMLElement>(':scope > .sprite, :scope > .mascot'))) {
    const svg = el.querySelector('svg');
    if (!svg) continue;
    const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(el.style.transform) || [];
    const l = num(m[1] || el.style.left),
      t = num(m[2] || el.style.top);
    if (!visible(l, t, 30, 50)) continue;
    layers.push({ z: num(el.style.zIndex), svg: nested(svg, l, t, num(el.style.opacity || '1') || 1) });
  }
  for (const el of Array.from(stage.querySelectorAll<HTMLElement>(':scope > .campus-tint, :scope > .campus-night'))) {
    const cs = getComputedStyle(el);
    const fill = el.classList.contains('campus-tint') ? 'rgba(255,140,80,0.12)' : cs.backgroundColor;
    layers.push({
      z: 3000,
      svg: `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="${fill}" opacity="${cs.opacity}"/>`
    });
  }
  layers.sort((a, b) => a.z - b.z);

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    `<defs><radialGradient id="bg" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#121838"/>` +
    `<stop offset="1" stop-color="#070a16"/></radialGradient></defs>` +
    `<rect width="${w}" height="${h}" fill="url(#bg)"/>` +
    `<g transform="translate(${cam.x.toFixed(1)} ${cam.y.toFixed(1)}) scale(${cam.s.toFixed(4)})">` +
    layers.map(l => l.svg).join('') +
    `</g><g font-family="Inter, Segoe UI, sans-serif" font-size="13" font-weight="600">` +
    `<rect x="14" y="${h - 38}" width="${caption.length * 7 + 26}" height="26" rx="13" fill="#0a0d1e" fill-opacity="0.85"/>` +
    `<text x="27" y="${h - 20}" fill="#e8ebff">${caption.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></g></svg>`;

  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);
    ctx.drawImage(img, 0, 0, w, h);
    return await new Promise<Blob>((ok, fail) =>
      canvas.toBlob(b => (b ? ok(b) : fail(new Error('toBlob'))), 'image/png')
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
