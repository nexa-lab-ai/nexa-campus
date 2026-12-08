# NEXA Campus — scene generator (isometric 2.5D). Office v2: the layout lives in tools/campus/layout.py.
# Produces: static floor SVG, depth-sorted furniture items, walkable obstacles, spots, pets and the agent roster.
import json, math, random, sys
from pathlib import Path
from xml.sax.saxutils import escape

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import layout as L  # noqa: E402

random.seed(7)
TW, TH = 32, 16
LX = random.Random(2026)  # extra details (window lights, lamp tiers)
W, D = L.W, L.D
OX, OY = 80 + D * TW, 170
STAGE_W, STAGE_H = (W + D) * TW + 160, (W + D) * TH + 240

CUR = None
def P(x, y, h=0):
    X, Y = OX + (x - y) * TW, OY + (x + y) * TH - h
    if CUR is not None:
        CUR.ext(X, Y)
    return (X, Y)
def pts(ps): return " ".join(f"{a:.1f},{b:.1f}" for a, b in ps)
def poly(ps, fill, extra=""): return f'<polygon points="{pts(ps)}" fill="{fill}"{extra}></polygon>'
def line(a, b, col, w=1, extra=""): return f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{col}" stroke-width="{w}"{extra}></line>'

BIG = []
class Item:
    def __init__(self, cx, cy, bias=0, pad=26, fp=None):
        self.cx, self.cy, self.bias, self.pad = cx, cy, bias, pad
        if fp: BIG.append((fp, self))
        self.parts = []; self.mnx = self.mny = 1e9; self.mxx = self.mxy = -1e9
    def ext(self, X, Y):
        self.mnx = min(self.mnx, X); self.mny = min(self.mny, Y); self.mxx = max(self.mxx, X); self.mxy = max(self.mxy, Y)
    def add(self, s): self.parts.append(s)
    def __enter__(self):
        global CUR; CUR = self; return self
    def __exit__(self, *a):
        global CUR; CUR = None
        if self.parts: ITEMS.append(self)
    def z(self): return int(round((self.cx + self.cy) * 20)) + self.bias
    def svg(self):
        assert self.mxx >= self.mnx, ('empty extents', self.cx, self.cy, self.parts[0][:200])
        p = self.pad; L, T = math.floor(self.mnx - p), math.floor(self.mny - p - 10)
        Wd, Hd = math.ceil(self.mxx - L + p), math.ceil(self.mxy - T + p)
        return (f'<svg width="{Wd}" height="{Hd}" viewBox="{L} {T} {Wd} {Hd}" style="left:{L}px;top:{T}px;z-index:{self.z()}">'
                + "".join(self.parts) + '</svg>')

ITEMS, FLOOR, WALLART, OBST, SPOTS = [], [], [], [], {}
WINDOWS = []  # (x1, x2) of the skyline windows on the back wall, for the weather layer
DEFS = {}  # svg -> id: repeated props (chairs, keyboards, monitors) drawn once and placed with <use>
def symbolize(fn):
    """Wrap a prop drawer: the isometric projection is a pure translation, so a prop drawn at (0, 0) and
    moved by <use x y> looks exactly like one drawn in place. Extents of the current Item still grow."""
    def place(svg, x, y):
        if not svg: return ""
        k = DEFS.setdefault(svg, f"p{len(DEFS)}")
        return f'<use href="#{k}" x="{(x - y) * TW:.1f}" y="{(x + y) * TH:.1f}"></use>'
    def wrapped(x, y, *a, **kw):
        global CUR
        real = fn(x, y, *a, **kw)  # keeps the Item extents right
        saved, CUR = CUR, None
        ref = fn(0, 0, *a, **kw)
        CUR = saved
        if isinstance(ref, tuple): return tuple(place(r, x, y) for r in ref)
        return place(ref, x, y)
    return wrapped

def chunked(x, y, w, d, bias, draw, decor=(), cw=0.5):
    """Split a long object along x into depth-sorted chunks. draw(x1, x2) -> svg for that slice.
    decor: list of (px, fn) drawn inside the chunk containing px."""
    global CUR
    n = max(1, int(math.ceil(w / cw - 1e-6))); step = w / n
    for i in range(n):
        x1, x2 = x + i * step, x + (i + 1) * step
        it = Item((x1 + x2) / 2, y + d / 2, bias=bias, fp=(x1, y, x2, y + d))
        CUR = it; it.add(draw(x1, x2))
        for px, fn in decor:
            if x1 <= px < x2 or (i == n - 1 and px >= x2): it.add(fn())
        CUR = None; ITEMS.append(it)

def box(x, y, w, d, h, top, left, right, z0=0, stroke=None, cls=""):
    s = (f' stroke="{stroke}" stroke-width="0.6"' if stroke else "") + (f' class="{cls}"' if cls else "")
    return (poly([P(x, y + d, z0), P(x + w, y + d, z0), P(x + w, y + d, z0 + h), P(x, y + d, z0 + h)], left, s)
            + poly([P(x + w, y, z0), P(x + w, y + d, z0), P(x + w, y + d, z0 + h), P(x + w, y, z0 + h)], right, s)
            + poly([P(x, y, z0 + h), P(x + w, y, z0 + h), P(x + w, y + d, z0 + h), P(x, y + d, z0 + h)], top, s))
def flat(x, y, w, d, z, fill, extra=""):
    return poly([P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z)], fill, extra)
def plane_y(x1, x2, y, h1, h2, fill, extra=""):  # vertical plane facing +y
    return poly([P(x1, y, h1), P(x2, y, h1), P(x2, y, h2), P(x1, y, h2)], fill, extra)
def plane_x(x, y1, y2, h1, h2, fill, extra=""):  # vertical plane facing +x
    return poly([P(x, y1, h1), P(x, y2, h1), P(x, y2, h2), P(x, y1, h2)], fill, extra)

def obst(x1, y1, x2, y2): OBST.append([round(x1, 3), round(y1, 3), round(x2, 3), round(y2, 3)])
def spot(key, pt, app=None, sit=None, kind="stand", zone=""):
    SPOTS[key] = {"pt": [round(pt[0], 3), round(pt[1], 3)], "app": [round(v, 3) for v in (app or pt)], "sit": sit, "kind": kind, "zone": zone}

# ---------------------------------------------------------------- small props
def cup_svg(x, y, z, color="#f4f1ea"):
    X, Y = P(x, y, z)
    return (f'<rect x="{X-2.6:.1f}" y="{Y-6:.1f}" width="5.2" height="6" rx="1.2" fill="{color}"></rect>'
            f'<ellipse cx="{X:.1f}" cy="{Y-6:.1f}" rx="2.6" ry="1.1" fill="#5a3a24"></ellipse>'
            f'<path class="yhq-steam" d="M{X-1:.1f} {Y-8:.1f} q1.5 -2 0 -4 M{X+1.5:.1f} {Y-8:.1f} q1.5 -2 0 -4" stroke="#ffffff" stroke-width="0.7" fill="none"></path>')
def screen_lines(x1, x2, y, z1, z2, col, n=3):
    o = ""
    for i in range(n):
        hh = z2 - (i + 1) * (z2 - z1) / (n + 1)
        a = P(x1 + 0.05, y, hh); b = P(x1 + 0.05 + (x2 - x1 - 0.1) * (0.85 - 0.3 * (i % 2)), y, hh)
        o += line(a, b, col, 1.1, ' stroke-opacity="0.85"')
    return o
def monitor(x, y, z, w, front, scr, kind="code", seat=None):
    if not (front and kind == "chart") and not (front and seat):
        return monitor_plain(x, y, z, w, front, scr)
    return monitor_draw(x, y, z, w, front, scr, kind, seat)
@symbolize
def monitor_plain(x, y, z, w, front, scr):
    return monitor_draw(x, y, z, w, front, scr)
def monitor_draw(x, y, z, w, front, scr, kind="code", seat=None):
    o = box(x, y, w, 0.06, 20, "#1a1d29", scr if front else "#151824", "#0c0e16", z0=z + 4)
    if front:
        if kind == "chart":
            for i, hh in enumerate([5, 9, 7, 12, 10]):
                bx = x + 0.06 + i * (w - 0.12) / 5
                o += poly([P(bx, y + 0.06, z + 7), P(bx + (w - 0.12) / 7, y + 0.06, z + 7), P(bx + (w - 0.12) / 7, y + 0.06, z + 7 + hh), P(bx, y + 0.06, z + 7 + hh)], "#0b0f24", ' class="yhq-bar" opacity="0.75"')
        elif seat:
            o += f'<g class="c-code" data-s="{seat}">' + screen_lines(x, x + w, y + 0.06, z + 6, z + 23, "#0b0f24") + '</g>'
        else:
            o += screen_lines(x, x + w, y + 0.06, z + 6, z + 23, "#0b0f24")
    o += box(x + w / 2 - 0.04, y + 0.02, 0.08, 0.05, 4, "#2a2e3c", "#20232f", "#1a1d27", z0=z)
    return o
@symbolize
def keyboard(x, y, z):
    o = flat(x + 0.58, y - 0.02, 0.28, 0.22, z + 0.3, "#20243a") + box(x, y, 0.56, 0.17, 1.5, "#2a2e3c", "#1c1f2a", "#181a24", z0=z)
    m = P(x + 0.7, y + 0.09, z + 1)
    return o + f'<ellipse cx="{m[0]:.1f}" cy="{m[1]:.1f}" rx="3" ry="2" fill="#2a2e3c"></ellipse>'
def papers(x, y, z):
    return (flat(x, y, 0.3, 0.38, z + 0.5, "#eef0f4") + flat(x + 0.05, y + 0.06, 0.3, 0.38, z + 1, "#ffffff")
            + box(x + 0.4, y + 0.02, 0.28, 0.36, 3, "#2a3a6a", "#1f2c52", "#1a2546", z0=z) + flat(x + 0.4, y + 0.02, 0.05, 0.36, z + 3.2, "#e0a84a"))
def books_stack(x, y, z):
    return "".join(box(x, y, 0.3, 0.2, 3, c, c, c, z0=z + 3 * i) for i, c in enumerate(["#b24a3a", "#3a6ab2", "#e3c25a"]))
def desk_lamp(x, y, z, side=1):
    """Small desk lamp; its warm pool of light (c-dl) switches on in the evening, tier by tier."""
    b = P(x, y, z); t = P(x, y, z + 13)
    o = f'<ellipse class="c-dl c-w{LX.randrange(4)}" cx="{b[0]:.1f}" cy="{b[1]+1:.1f}" rx="18" ry="9" fill="#ffd98a"></ellipse>'
    o += f'<ellipse cx="{b[0]:.1f}" cy="{b[1]:.1f}" rx="3.2" ry="1.6" fill="#2a2c34"></ellipse>'
    o += line(b, (t[0] + 2 * side, t[1]), "#3a3d4a", 1.3)
    o += f'<path d="M{t[0]+2*side-4:.1f} {t[1]+3:.1f} L{t[0]+2*side-1.5:.1f} {t[1]-2:.1f} L{t[0]+2*side+1.5:.1f} {t[1]-2:.1f} L{t[0]+2*side+4:.1f} {t[1]+3:.1f} Z" fill="#3a3d4a"></path>'
    o += f'<ellipse class="c-bulb" cx="{t[0]+2*side:.1f}" cy="{t[1]+3:.1f}" rx="3" ry="1.2" fill="#ffe6a8"></ellipse>'
    return o
def plant_svg(x, y, big=False, kind=0):
    h = 14 if big else 10
    o = box(x, y, 0.36, 0.36, h, "#4a3a30", "#3a2d25", "#2f241e")
    X, Y = P(x + 0.18, y + 0.18, h + 2)
    o += f'<g class="c-sway c-s{LX.randrange(3)}">'
    if kind == 1:  # snake plant
        for i, dx in enumerate([-5, -2, 1, 4, 6]):
            o += f'<path d="M{X+dx:.1f} {Y:.1f} q{(-2 if i%2 else 2)} -14 {dx*0.3:.1f} -{24 + (i % 3) * 6}" stroke="#3d8a52" stroke-width="3.2" fill="none" stroke-linecap="round"></path>'
    elif kind == 2:  # palm
        for a in range(0, 360, 45):
            r = math.radians(a)
            o += f'<path d="M{X:.1f} {Y-18:.1f} q{12*math.cos(r):.1f} {-6+6*math.sin(r):.1f} {20*math.cos(r):.1f} {6+8*math.sin(r):.1f}" stroke="#4aa064" stroke-width="3" fill="none" stroke-linecap="round"></path>'
        o += line((X, Y), (X, Y - 18), "#6b5236", 2.5)
    else:
        r = 13 if big else 9
        o += (f'<circle cx="{X-5:.1f}" cy="{Y-6:.1f}" r="{r*0.7:.1f}" fill="#2f6b45"></circle>'
              f'<circle cx="{X+5:.1f}" cy="{Y-8:.1f}" r="{r*0.75:.1f}" fill="#3b8456"></circle>'
              f'<circle cx="{X:.1f}" cy="{Y-14-(6 if big else 0):.1f}" r="{r*0.8:.1f}" fill="#47995f"></circle>')
    return o + '</g>'
def plant(x, y, big=False, kind=0):
    with Item(x + 0.18, y + 0.18) as it: it.add(plant_svg(x, y, big, kind))
    obst(x, y, x + 0.36, y + 0.36)
def floor_lamp(x, y):
    with Item(x, y) as it:
        it.add(line(P(x, y, 0), P(x, y, 52), "#2a2c34", 2))
        X, Y = P(x, y, 56)
        it.add(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="9" ry="6" fill="#f3e3b5"></ellipse>')
        it.add(f'<ellipse class="yhq-lampglow" cx="{X:.1f}" cy="{Y+22:.1f}" rx="30" ry="16" fill="#ffd98a" opacity="{{{{lampGlow}}}}"></ellipse>')
    obst(x - 0.15, y - 0.15, x + 0.15, y + 0.15)

@symbolize
def office_chair(x, y, back_side, color="#24262e"):
    cx, cy = x + 0.22, y + 0.21
    lower = ""
    for k in range(5):
        a = k * 2 * math.pi / 5 + 0.3
        ex, ey = cx + 0.24 * math.cos(a), cy + 0.24 * math.sin(a)
        lower += line(P(cx, cy, 3), P(ex, ey, 2), "#15161c", 2.2, ' stroke-linecap="round"')
        w = P(ex, ey, 0); lower += f'<ellipse cx="{w[0]:.1f}" cy="{w[1]-1:.1f}" rx="2" ry="1.6" fill="#0b0c10"></ellipse>'
    lower += line(P(cx, cy, 3), P(cx, cy, 11), "#2a2c34", 2.5)
    lower += box(x, y, 0.44, 0.42, 3, "#2b2d36", "#17181e", "#121318", z0=11)
    if back_side == "minus":
        return lower + box(x + 0.02, y - 0.02, 0.40, 0.07, 22, color, "#1b1c23", "#141519", z0=15), ""
    return lower, box(x + 0.02, y + 0.37, 0.40, 0.07, 22, color, "#1b1c23", "#141519", z0=15)

# ---------------------------------------------------------------- floors and walls
def floor_zone(x1, y1, x2, y2, fill, pattern=None, pcol=None, step=1.0):
    FLOOR.append(flat(x1, y1, x2 - x1, y2 - y1, 0, fill))
    if pattern == "planks":
        y = y1
        while y < y2:
            FLOOR.append(line(P(x1, y), P(x2, y), pcol, 0.7)); y += 0.5
    elif pattern == "grid":
        x = x1
        while x <= x2 + 1e-6:
            FLOOR.append(line(P(x, y1), P(x, y2), pcol, 0.7)); x += step
        y = y1
        while y <= y2 + 1e-6:
            FLOOR.append(line(P(x1, y), P(x2, y), pcol, 0.7)); y += step
    elif pattern == "checker":
        i = 0; y = y1
        while y < y2 - 1e-6:
            x = x1; j = 0
            while x < x2 - 1e-6:
                if (i + j) % 2: FLOOR.append(flat(x, y, step, step, 0.05, pcol))
                x += step; j += 1
            y += step; i += 1
def rug(x, y, w, d, fill, border=None):
    FLOOR.append(flat(x, y, w, d, 0.3, fill, f' stroke="{border}" stroke-width="2"' if border else ""))

def walls():
    WALLART.append(poly([P(0, 0), P(0, D), P(0, D, 140), P(0, 0, 140)], "#1a2046"))
    WALLART.append(poly([P(0, 0), P(W, 0), P(W, 0, 140), P(0, 0, 140)], "#141a3a"))
    WALLART.append(poly([P(0, 0), P(W, 0), P(W, 0, 6), P(0, 0, 6)], "#2a3157"))
    WALLART.append(poly([P(0, 0), P(0, D), P(0, D, 6), P(0, 0, 6)], "#2f3762"))
    # windows with skyline along the right wall
    for x1, x2 in L.WINDOWS:
        WINDOWS.append([x1, x2])
        WALLART.append(plane_y(x1, x2, 0, 44, 120, "{{sky}}", ' stroke="#3a4374" stroke-width="3"'))
        x = x1 + 0.1
        while x < x2 - 0.3:
            bw = random.uniform(0.35, 0.8); bh = random.uniform(56, 108)
            bw = min(bw, x2 - 0.1 - x)
            WALLART.append(plane_y(x, x + bw, 0, 44, bh, "#0f1430", ' opacity="0.9"'))
            for _ in range(int(bw * 6)):
                wx = x + random.uniform(0.05, bw - 0.05); wh = random.uniform(50, bh - 4)
                X, Y = P(wx, 0, wh)
                WALLART.append(f'<rect class="c-w{LX.randrange(4)}" x="{X:.1f}" y="{Y:.1f}" width="2" height="2" fill="#ffd98a" opacity="{{{{cityLights}}}}"></rect>')
            x += bw + random.uniform(0.02, 0.15)
        xm = (x1 + x2) / 2
        WALLART.append(line(P(xm, 0, 44), P(xm, 0, 120), "#3a4374", 2))
        # winter (c-xmas): snow along the sill, frost in the upper corners
        ps, x = [P(x1, 0, 44)], x1
        while x < x2 - 1e-6:
            x = min(x2, x + 0.25); ps.append(P(x, 0, 44 + LX.uniform(2.5, 6.5)))
        ps.append(P(x2, 0, 44))
        frost = "".join(poly(t, "#eaf2ff", ' opacity="0.35"') for t in (
            [P(x1, 0, 120), P(x1 + 0.7, 0, 120), P(x1, 0, 104)], [P(x2, 0, 120), P(x2 - 0.7, 0, 120), P(x2, 0, 104)]))
        WALLART.append('<g class="c-xmas">' + poly(ps, "#f4f8ff") + frost + '</g>')

# Sign text keeps its own proportions: the plate shrinks to the text (plus padding) and the text is centred.
# Width is estimated per glyph and pinned with textLength + lengthAdjust="spacing", so only the letter
# spacing absorbs font differences; glyphs are squeezed only when the text would not fit the span.
NARROW, WIDE = set("I·'.:,!-|İ1"), set("MW")
def text_w(text, size):
    em = sum(0.3 if ch == " " else 0.34 if ch in NARROW else 0.9 if ch in WIDE else 0.66 for ch in text)
    return (em * size + 0.12 * size * (len(text) - 1)) / 32  # in tiles
def sign_fit(a, b, text, size, pad=0.3):
    """(plate_a, plate_b, text_start, text_tiles, adjust) for a sign on the span a..b (a < b)."""
    span, tw = b - a, text_w(text, size)
    adjust = "spacing"
    if tw > span - 2 * pad: tw, adjust = span - 2 * pad, "spacingAndGlyphs"
    c, half = (a + b) / 2, min(span, tw + 2 * pad) / 2
    return c - half, c + half, c - tw / 2, tw, adjust
def sign_text(X, Y, k, size, color, tw, adjust, text):
    return (f'<text transform="matrix(1,{k},0,1,{X:.1f},{Y:.1f})" font-family="Space Grotesk, Inter, sans-serif" font-size="{size}" '
            f'font-weight="700" fill="{color}" textLength="{tw * 32:.1f}" lengthAdjust="{adjust}" class="yhq-neon">{text}</text>')
def back_sign(x1, x2, h1, h2, text, color, size):
    pa, pb, t0, tw, adj = sign_fit(x1, x2, text, size)
    X, Y = P(t0, 0, (h1 + h2) / 2 - size * 0.38)
    return plane_y(pa, pb, 0, h1, h2, "#0c1024", f' stroke="{color}" stroke-width="1.6" class="yhq-neon"') + sign_text(X, Y, 0.5, size, color, tw, adj, text)
def wall_sign_right(x1, x2, h1, h2, text, color, size=11):
    WALLART.append(back_sign(x1, x2, h1, h2, text, color, size))
def wall_sign_left(y1, y2, h1, h2, text, color, size=11):  # y1 front, y2 back
    pa, pb, t0, tw, adj = sign_fit(y2, y1, text, size)  # along -y: text starts at the front end
    WALLART.append(plane_x(0, pb, pa, h1, h2, "#0c1024", f' stroke="{color}" stroke-width="1.6" class="yhq-neon"'))
    X, Y = P(0, t0 + tw, (h1 + h2) / 2 - size * 0.38)
    WALLART.append(sign_text(X, Y, -0.5, size, color, tw, adj, text))
def stand_sign(x1, x2, y, text, color, h1=34, h2=48, size=9):
    pa, pb, t0, tw, adj = sign_fit(x1, x2, text, size, pad=0.2)
    with Item((x1 + x2) / 2, y, bias=-2) as it:
        for xx in (pa + 0.15, pb - 0.15):
            it.add(line(P(xx, y, 0), P(xx, y, h1), "#4a5070", 2))
        it.add(plane_y(pa, pb, y, h1, h2, "#0c1024", f' stroke="{color}" stroke-width="1.4" class="yhq-neon"'))
        X, Y = P(t0, y, (h1 + h2) / 2 - size * 0.38)
        it.add(sign_text(X, Y, 0.5, size, color, tw, adj, text))
    obst(pa + 0.1, y - 0.05, pb - 0.1, y + 0.05)

GLASS = ' fill="#c9d2ff" fill-opacity="0.07" stroke="#9aa6dd" stroke-opacity="0.5" stroke-width="1"'
def glass_x(x, y1, y2, color, h=64, doors=()):  # wall along y at fixed x, segments of 1 tile
    y = y1
    while y < y2 - 1e-6:
        ny = min(y + 1.0, y2)
        if not any(a < (y + ny) / 2 < b for a, b in doors):
            with Item(x, (y + ny) / 2, bias=1) as it:
                it.add(poly([P(x, y), P(x, ny), P(x, ny, h), P(x, y, h)], "#c9d2ff", GLASS.replace(' fill="#c9d2ff"', '')))
                it.add(line(P(x, y, h), P(x, ny, h), color, 2.2))
            obst(x - 0.05, y, x + 0.05, ny)
        y = ny
def glass_y(y, x1, x2, color, h=64, doors=()):
    x = x1
    while x < x2 - 1e-6:
        nx = min(x + 1.0, x2)
        if not any(a < (x + nx) / 2 < b for a, b in doors):
            with Item((x + nx) / 2, y, bias=1) as it:
                it.add(poly([P(x, y), P(nx, y), P(nx, y, h), P(x, y, h)], "#c9d2ff", GLASS.replace(' fill="#c9d2ff"', '')))
                it.add(line(P(x, y, h), P(nx, y, h), color, 2.2))
            obst(x, y - 0.05, nx, y + 0.05)
        x = nx

SEAT_AGENT = {}
ACC = {}
# ---------------------------------------------------------------- winter decor
def gifts(cx, cy):
    """A small pile of wrapped presents (c-xmas)."""
    with Item(cx + 0.25, cy + 0.2, bias=1) as it:
        o = '<g class="c-xmas">'
        for (dx, dy, w, h, top, l, r, rib) in [(0, 0, 0.32, 9, "#e05050", "#b83c3c", "#9e3232", "#ffd166"),
                                                (0.36, 0.05, 0.26, 7, "#38d9c0", "#2aa792", "#22907e", "#ffffff"),
                                                (0.12, 0.34, 0.24, 6, "#ffd166", "#d9ad4a", "#c0973c", "#e05050")]:
            o += box(cx + dx, cy + dy, w, w, h, top, l, r)
            o += line(P(cx + dx + w / 2, cy + dy, h + 0.2), P(cx + dx + w / 2, cy + dy + w, h + 0.2), rib, 1.4)
            o += line(P(cx + dx, cy + dy + w / 2, h + 0.2), P(cx + dx + w, cy + dy + w / 2, h + 0.2), rib, 1.4)
        it.add(o + '</g>')
    obst(cx, cy, cx + 0.62, cy + 0.58)

def wreath_back(x, h=100):
    """Door wreath on the back wall (y = 0) with a red bow (c-xmas)."""
    X, Y = P(x, 0, h)
    o = f'<g class="c-xmas" transform="matrix(1,0.5,0,1,{X:.1f},{Y:.1f})">'
    o += '<circle cx="0" cy="0" r="9" fill="none" stroke="#2c8a59" stroke-width="5"></circle>'
    o += '<circle cx="0" cy="0" r="9" fill="none" stroke="#35996a" stroke-width="2" stroke-dasharray="3 4"></circle>'
    for k in range(6):
        a = k * math.pi / 3 + 0.4
        o += f'<circle cx="{9 * math.cos(a):.1f}" cy="{9 * math.sin(a):.1f}" r="1.5" fill="#e05050"></circle>'
    o += '<path d="M0 9 l-5 -3 v6 z M0 9 l5 -3 v6 z" fill="#e05050"></path></g>'
    WALLART.append(o)

def xmas_sign_back(x1, x2, h1, h2, text, color, size=11):
    """Neon 'new year' sign on the back wall, only in the winter season (c-xmas)."""
    WALLART.append('<g class="c-xmas">' + back_sign(x1, x2, h1, h2, text, color, size) + '</g>')

def garland(points):
    """String lights draped between wall points (c-xmas); bulbs blink in three phases."""
    d, bulbs = "", ""
    for i, (a, b) in enumerate(zip(points, points[1:])):
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 6
        d += (f"M{a[0]:.1f} {a[1]:.1f} " if i == 0 else "") + f"Q{mx:.1f} {my:.1f} {b[0]:.1f} {b[1]:.1f} "
        col = ["#e05050", "#ffd166", "#4cbcff", "#86e886"][i % 4]
        bulbs += f'<circle class="c-tl c-tl{i % 3}" cx="{mx:.1f}" cy="{my - 2.6:.1f}" r="1.9" fill="{col}"></circle>'
    WALLART.append(f'<g class="c-xmas"><path d="{d}" stroke="#2c6b45" stroke-width="1.6" fill="none"></path>{bulbs}</g>')


def room_sign(x1, x2, y, text, color, h1=68, h2=82, size=9):
    pa, pb, t0, tw, adj = sign_fit(x1, x2, text, size, pad=0.25)
    with Item((x1 + x2) / 2, y, bias=3) as it:
        it.add(plane_y(pa, pb, y + 0.06, h1, h2, "#0c1024", f' stroke="{color}" stroke-width="1.4" class="yhq-neon"'))
        X, Y = P(t0, y + 0.06, (h1 + h2) / 2 - size * 0.38)
        it.add(sign_text(X, Y, 0.5, size, color, tw, adj, text))


# ================================================================ v2 office: drawn from tools/campus/layout.py
def shade(hexc, f):
    h = hexc.lstrip("#"); r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    if f > 0: r, g, b = r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f
    else: r, g, b = r * (1 + f), g * (1 + f), b * (1 + f)
    return "#%02x%02x%02x" % (int(r), int(g), int(b))
def mix(a, b, t):
    pa = [int(a.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4)]; pb = [int(b.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4)]
    return "#%02x%02x%02x" % tuple(int(round(u + (v - u) * t)) for u, v in zip(pa, pb))

# ---------------------------------------------------------------- roster
ROSTER = [
    # id, name, role, group, color, kind, owner, mode
    ("gorkem", "Görkem Ergüne", "Founder", "gorkem", "#ffd166", "human", "gorkem", "live"),
    ("yaver", "Yaver", "Chief of Staff", "gorkem", "#b3a6ff", "agent", "gorkem", "live"),
]
for aid, nm, role, col in [("scholar", "Scholar", "Akademik", "#4cbcff"), ("chrono", "Chrono", "Ajanda", "#ffa070"), ("coach", "Coach", "Disiplin", "#ece35e"),
                           ("mentor", "Mentor", "Kariyer", "#4fe0c8"), ("venture", "Venture", "Startup", "#ffb547"), ("metrics", "Metrics", "Reklam", "#ff7eb0"),
                           ("creator", "Creator", "İçerik", "#d29bff"), ("buddy", "Buddy", "Sosyal", "#86e886")]:
    ROSTER.append((aid, nm, role, "gorkem", col, "agent", "gorkem", "live"))
# NEXA Partner'lar: iş birliğiyle kendi alanlarında ürün geliştirilen kişiler; her birinin özel odası var.
# Partner 1-3'ün kimliği henüz paylaşılmadı: sitede yalnızca "Partner N" olarak görünürler.
PARTNERS = [("mehmet", "Mehmet Sağdıç", "#ff8a5b", "Sponsorluk & network"), ("emirhan", "Emirhan Kocaker", "#5be3a0", "E-ticaret"),
            ("talha", "Talha İşler", "#ffb35c", "Marketing ve Yatırımcı"), ("partner1", "Partner 1", "#e5a67c", ""),
            ("partner2", "Partner 2", "#d99ab8", ""), ("partner3", "Partner 3", "#9fb2e0", "")]
ASSIST = {"mehmet": ("atlas", "Atlas", "Mehmet’in asistanı"), "emirhan": ("nova", "Nova", "Emirhan’ın asistanı")}
for pid, nm, col, role in PARTNERS:
    ROSTER.append((pid, nm, "NEXA Partner" + (" · " + role if role else ""), pid, col, "human", pid, "commit"))
    if pid in ASSIST:
        aid, anm, arole = ASSIST[pid]
        ROSTER.append((aid, anm, arole, pid, shade(col, 0.35), "agent", pid, "commit"))
NEXA = [("kaan", "Kaan", "#38d9c0"), ("sedat", "Sedat", "#c792ff")]
for pid, nm, col in NEXA:
    ROSTER.append((pid, nm, "NEXA stajyer ekibi", "nexa", col, "human", pid, "commit"))
FELLOWS = [("gozde", "Gözde Kacar", "#ff7ec8"), ("tuana", "Tuana", "#ff8fa3"), ("kutay", "Kutay", "#4fa8ff"), ("mustafa", "Mustafa", "#ffcf5c")]
for pid, nm, col in FELLOWS:
    ROSTER.append((pid, nm, "NEXA Fellow", "genel", col, "human", pid, "commit"))
for aid, nm, role, col in [("forge", "Forge", "Backend", "#5b9cff"), ("kernel", "Kernel", "Systems", "#5b9cff"), ("patch", "Patch", "QA", "#5b9cff"),
                           ("socket", "Socket", "Realtime", "#5b9cff"), ("pixel", "Pixel", "UI tasarım", "#ff8fd6"), ("palette", "Palette", "Marka", "#ff8fd6"),
                           ("ledger", "Ledger", "Finans", "#ffcf5c"), ("signal", "Signal", "Topluluk", "#ffcf5c"), ("docker", "Docker", "DevOps", "#38d9c0"),
                           ("sentinel", "Sentinel", "Güvenlik", "#38d9c0"), ("reel", "Reel", "Video", "#ff6b8b"), ("caption", "Caption", "Metin yazarı", "#ff6b8b"),
                           ("echo", "Echo", "Podcast", "#ff6b8b"), ("frame", "Frame", "Kurgu", "#ff6b8b"), ("tensor", "Tensor", "Araştırma lideri", "#7ee0ff"),
                           ("gradient", "Gradient", "Eğitim", "#7ee0ff"), ("sigma", "Sigma", "İstatistik", "#7ee0ff"), ("quark", "Quark", "Görüntü", "#7ee0ff"),
                           ("neuron", "Neuron", "NLP / VSR", "#7ee0ff")]:
    ROSTER.append((aid, nm, role, "genel", col, "agent", "ofis", "commit"))
for r in ROSTER: ACC[r[0]] = r[4]

# ---------------------------------------------------------------- floors, corridors, walls
BASE_FLOOR = "#22264a"
walls()
floor_zone(0, 0, W, D, BASE_FLOOR, "grid", "#262b52", 2.0)
for (x1, y1, x2, y2) in L.CORRIDORS:
    floor_zone(x1, y1, x2, y2, "#2a2f58", "grid", "#2f3561", 0.5)
    if x2 - x1 > y2 - y1:
        FLOOR.append(flat(x1 + 0.3, (y1 + y2) / 2 - 0.45, x2 - x1 - 0.6, 0.9, 0.08, "#343a6c"))
    else:
        FLOOR.append(flat((x1 + x2) / 2 - 0.45, y1 + 0.3, 0.9, y2 - y1 - 0.6, 0.08, "#343a6c"))
ZONES = []
for r in L.ROOMS:
    x1, y1, x2, y2 = r["rect"]
    base = mix(BASE_FLOOR, r["color"], 0.2)
    pat = r["floor"]
    floor_zone(x1, y1, x2, y2, base, pat, shade(base, 0.08), 0.5 if pat == "checker" else 1.0)
    ZONES.append((r["name"], r["color"], [x1, y1, x2, y2]))

def wall_lines():
    """Glass partitions: every room edge, shared edges once, door gaps from either room, open toward the viewer."""
    lines = {}
    for r in L.ROOMS:
        x1, y1, x2, y2 = r["rect"]
        for side, (vert, at, a, b) in {"top": (False, y1, x1, x2), "bottom": (False, y2, x1, x2),
                                       "left": (True, x1, y1, y2), "right": (True, x2, y1, y2)}.items():
            if at == 0 or (vert and at >= W) or (not vert and at >= D): continue
            e = lines.setdefault((vert, at), {"spans": [], "doors": []})
            e["spans"].append((a, b, r["color"]))
            e["doors"] += [(d[1], d[2]) for d in r["doors"] if d[0] == side]
    for (vert, at), e in sorted(lines.items(), key=lambda kv: (kv[0][0], kv[0][1])):
        cuts = sorted({v for a, b, _ in e["spans"] for v in (a, b)} | {v for a, b in e["doors"] for v in (a, b)})
        runs = []
        for p, q in zip(cuts, cuts[1:]):
            m = (p + q) / 2
            col = next((c for a, b, c in e["spans"] if a < m < b), None)
            if col is None or any(a < m < b for a, b in e["doors"]): continue
            if runs and abs(runs[-1][1] - p) < 1e-6 and runs[-1][2] == col: runs[-1][1] = q
            else: runs.append([p, q, col])
        for p, q, col in runs:
            (glass_x if vert else glass_y)(at, p, q, col)
            # door frames: small posts where a run ends next to a door
            for v in (p, q):
                if any(abs(v - a) < 1e-6 or abs(v - b) < 1e-6 for a, b in e["doors"]):
                    with Item(at if vert else v, v if vert else at, bias=2) as it:
                        X0, X1 = (P(at, v, 0), P(at, v, 66)) if vert else (P(v, at, 0), P(v, at, 66))
                        it.add(line(X0, X1, shade(col, -0.2), 3.2))
wall_lines()

# Golden task line: Görkem's desk -> Yaver -> corridor -> the agents' stand-up circle.
gp = L.GOLD_PATH
for (ax, ay), (bx, by) in zip(gp, gp[1:]):
    x1, x2, y1, y2 = min(ax, bx), max(ax, bx), min(ay, by), max(ay, by)
    FLOOR.append(flat(x1 - 0.2, y1 - 0.2, x2 - x1 + 0.4, y2 - y1 + 0.4, 0.15, "#e8b64c", ' opacity="0.22"'))
    FLOOR.append(flat(x1 - 0.06, y1 - 0.06, x2 - x1 + 0.12, y2 - y1 + 0.12, 0.2, "#f5cf6a", ' class="c-gold" opacity="0.85"'))
for (px, py) in gp[1:-1]:
    X, Y = P(px, py, 0.3)
    FLOOR.append(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="5" ry="2.5" fill="#fff1c2"></ellipse>')
X, Y = P(*gp[-1], 0.3)
FLOOR.append(f'<ellipse class="c-gold" cx="{X:.1f}" cy="{Y:.1f}" rx="12" ry="6" fill="none" stroke="#f5cf6a" stroke-width="2"></ellipse>')

# ---------------------------------------------------------------- furniture
SEAT_ON = {}  # seat key -> footprint of what it stands on (for approach points)
def fp_of(f):
    return (f["x"] - f["w"] / 2, f["y"] - f["d"] / 2, f["x"] + f["w"] / 2, f["y"] + f["d"] / 2)
def solid(x, y, w, d, h, color, z0=0, stroke=None):
    return box(x, y, w, d, h, color, shade(color, -0.2), shade(color, -0.34), z0=z0, stroke=stroke)
def slab(x1, y1, w, d, h, color, decor=(), bias=0, z0=0, stroke=None):
    """A long box split into depth-sorted chunks along its long axis; decor: [(along, fn)]."""
    global CUR
    along_x = w >= d
    L_ = w if along_x else d
    n = max(1, int(math.ceil(L_ / 0.5 - 1e-6))); step = L_ / n
    for i in range(n):
        a, b = i * step, (i + 1) * step
        if along_x: cx_, cy_, fpp = x1 + (a + b) / 2, y1 + d / 2, (x1 + a, y1, x1 + b, y1 + d)
        else: cx_, cy_, fpp = x1 + w / 2, y1 + (a + b) / 2, (x1, y1 + a, x1 + w, y1 + b)
        it = Item(cx_, cy_, bias=bias, fp=fpp)
        CUR = it
        if along_x: it.add(solid(x1 + a, y1, b - a, d, h, color, z0, stroke))
        else: it.add(solid(x1, y1 + a, w, b - a, h, color, z0, stroke))
        for pos, fn in decor:
            if a <= pos < b or (i == n - 1 and pos >= b): it.add(fn())
        CUR = None; ITEMS.append(it)

def monitor_x(x, y, z, w, front, scr, seat=None):
    """Monitor turned along y (desks whose user faces ±x); front = screen on the +x face (visible)."""
    o = box(x, y, 0.06, w, 20, "#1a1d29", "#151824", scr if front else "#0c0e16", z0=z + 4)
    if front:
        ls = ""
        for i in range(3):
            hh = z + 4 + 20 - (i + 1) * 20 / 4
            ls += line(P(x + 0.061, y + 0.05, hh), P(x + 0.061, y + 0.05 + (w - 0.1) * (0.85 - 0.3 * (i % 2)), hh), "#0b0f24", 1.1, ' stroke-opacity="0.85"')
        o += f'<g class="c-code" data-s="{seat}">{ls}</g>' if seat else ls
    o += box(x + 0.01, y + w / 2 - 0.04, 0.05, 0.08, 4, "#2a2e3c", "#20232f", "#1a1d27", z0=z)
    return o

def draw_desk(f):
    x1, y1, x2, y2 = fp_of(f); w, d = f["w"], f["d"]
    boss = f["type"] == "boss_desk"; fc = f["facing"]; owner = f.get("owner"); seat = f["seat"]
    top, side = ("#6b4f3a", "#4a3628") if boss else ("#8b7356", "#5e4c39")
    z = 24 if boss else 22
    scr = ACC.get(owner, "#3a4166")
    n = {"triple": 3, "dual": 2, "single": 1}[f["setup"]]
    near, far = [], []
    if fc in ("+y", "-y"):
        span = min(w - 0.2, 0.5 * n + 0.04 * (n - 1)); mw = (span - 0.04 * (n - 1)) / n
        sx = x1 + (w - span) / 2
        front = fc == "-y"
        my = y1 + 0.08 if front else y2 - 0.16
        for k in range(n):
            far.append(monitor(sx + k * (mw + 0.04), my, z, mw, front, scr, "chart" if (n == 3 and k == 1) else "code", seat if (front and owner) else None))
        ky = y2 - 0.32 if front else y1 + 0.12
        near.append(keyboard(x1 + w / 2 - 0.35, ky, z))
        if owner:
            near.append(cup_svg(x1 + 0.2, (y2 - 0.25) if front else (y1 + 0.15), z, random.choice(["#f4f1ea", "#e8b04a", "#4cbcff", "#ff7eb0"])))
            if random.random() < 0.4: near.append(books_stack(x2 - 0.45, y1 + d / 2 - 0.1, z))
            if not boss: near.append(desk_lamp(x2 - 0.22, (y2 - 0.25) if front else (y1 + 0.2), z, -1))
        parts = far + near if front else near + far
    else:
        span = min(d - 0.2, 0.5 * n + 0.04 * (n - 1)); mw = (span - 0.04 * (n - 1)) / n
        sy = y1 + (d - span) / 2
        front = fc == "-x"
        mx = x1 + 0.08 if front else x2 - 0.16
        for k in range(n):
            far.append(monitor_x(mx, sy + k * (mw + 0.04), z, mw, front, scr, seat if (front and owner and k == 0) else None))
        if owner: near.append(cup_svg(x2 - 0.25 if front else x1 + 0.2, y1 + 0.2, z))
        parts = far + near if front else near + far
    with Item((x1 + x2) / 2, (y1 + y2) / 2, fp=(x1, y1, x2, y2)) as it:
        it.add(box(x1, y1, w, d, z, top, side, shade(side, -0.15), stroke="#3d3126"))
        if boss:  # modesty panel on the visitor side
            it.add(plane_y(x1 + 0.05, x2 - 0.05, y2, 2, z - 2, shade(side, -0.1)) if fc == "+y" else "")
        it.add("".join(parts))
    obst(x1, y1, x2, y2)

def chair_lower(x, y):
    cx, cy = x + 0.22, y + 0.21
    o = ""
    for k in range(5):
        a = k * 2 * math.pi / 5 + 0.3
        ex, ey = cx + 0.24 * math.cos(a), cy + 0.24 * math.sin(a)
        o += line(P(cx, cy, 3), P(ex, ey, 2), "#15161c", 2.2, ' stroke-linecap="round"')
    o += line(P(cx, cy, 3), P(cx, cy, 11), "#2a2c34", 2.5)
    o += box(x, y, 0.44, 0.42, 3, "#2b2d36", "#17181e", "#121318", z0=11)
    return o
def draw_chair(f):
    x, y, fc = f["x"], f["y"], f["facing"]
    col = f.get("color", "#24262e")
    if f["type"] == "stool":
        with Item(x, y, bias=-6) as it:
            it.add(line(P(x, y, 0), P(x, y, 22), "#2a2c34", 2.2))
            X, Y = P(x, y, 23)
            it.add(f'<ellipse cx="{X:.1f}" cy="{Y+1.5:.1f}" rx="8" ry="4" fill="#9a4a3a"></ellipse><ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="8" ry="4" fill="#e07a5f"></ellipse>')
        obst(x - 0.17, y - 0.17, x + 0.17, y + 0.17)
        return
    if fc in ("+y", "-y"):
        side = "minus" if fc == "+y" else "plus"
        with Item(x, y, bias=-4 if fc == "+y" else -6) as it: it.add(office_chair(x - 0.22, y - 0.21, side, col)[0])
        if fc == "-y":
            with Item(x, y + 0.24, bias=8) as it: it.add(office_chair(x - 0.22, y - 0.21, side, col)[1])
    else:
        bx = x - 0.22
        backbox = lambda: box(bx - 0.02 if fc == "+x" else bx + 0.39, y - 0.19, 0.07, 0.40, 22, col, "#1b1c23", "#141519", z0=15)
        with Item(x, y, bias=-4 if fc == "+x" else -6) as it:
            it.add(chair_lower(bx, y - 0.21) + (backbox() if fc == "+x" else ""))
        if fc == "-x":
            with Item(x + 0.24, y, bias=8) as it: it.add(backbox())
    obst(x - 0.22, y - 0.21, x + 0.22, y + 0.21)

SOFA_COL = ("#4a7a8a", "#3f6a7a", "#30535f", "#2a4852")
def draw_sofa(f):
    x1, y1, x2, y2 = fp_of(f); w, d = f["w"], f["d"]; fc = f["facing"]
    c = f.get("color", SOFA_COL)
    bt = 0.2
    if fc == "-y":  # back on the +y side
        chunked(x1, y1, w, d - bt, -3, lambda a, b: box(a, y1, b - a, d - bt, 13, c[0], c[2], c[3]), cw=0.4)
        chunked(x1, y2 - bt, w, bt, 10, lambda a, b: box(a, y2 - bt, b - a, bt, 30, c[1], c[2], c[3]), cw=0.4)
    else:
        chunked(x1, y1, w, bt, 2, lambda a, b: box(a, y1, b - a, bt, 30, c[1], c[2], c[3]), cw=0.4)
        chunked(x1, y1 + bt, w, d - bt, -3, lambda a, b: box(a, y1 + bt, b - a, d - bt, 13, c[0], c[2], c[3]), cw=0.4)
    for ax, bias in ((x1, -2), (x2 - 0.16, 9)):
        with Item(ax + 0.08, (y1 + y2) / 2, bias=bias) as it: it.add(box(ax, y1, 0.16, d, 20, c[1], c[2], c[3]))
    obst(x1, y1, x2, y2)

def draw_armchair(f):
    x1, y1, x2, y2 = fp_of(f); fc = f["facing"]; w, d = f["w"], f["d"]
    c = f.get("color", ("#8a6a9a", "#7a5a8a", "#5e4470", "#503a60"))
    cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
    seatb = lambda: box(x1 + 0.1, y1 + 0.1, w - 0.2, d - 0.2, 13, c[0], c[2], c[3])
    if fc in ("+y", "-y"):
        back = lambda: box(x1, y1 if fc == "+y" else y2 - 0.2, w, 0.2, 32, c[1], c[2], c[3])
        armA = lambda: box(x1, y1, 0.15, d, 21, c[1], c[2], c[3])
        armB = lambda: box(x2 - 0.15, y1, 0.15, d, 21, c[1], c[2], c[3])
        with Item(cx, cy, bias=-6) as it: it.add(armA() + (back() if fc == "+y" else "") + seatb())
        with Item(cx, cy + 0.3, bias=8) as it: it.add((back() if fc == "-y" else "") + armB())
    else:
        back = lambda: box(x1 if fc == "+x" else x2 - 0.2, y1, 0.2, d, 32, c[1], c[2], c[3])
        armA = lambda: box(x1, y1, w, 0.15, 21, c[1], c[2], c[3])
        armB = lambda: box(x1, y2 - 0.15, w, 0.15, 21, c[1], c[2], c[3])
        with Item(cx, cy, bias=-6) as it: it.add(armA() + (back() if fc == "+x" else "") + seatb())
        with Item(cx + 0.3, cy, bias=8) as it: it.add((back() if fc == "-x" else "") + armB())
    obst(x1, y1, x2, y2)

def table_round(cx, cy, r, h, top="#a88a66", rim="#4e3f30", extra=None):
    with Item(cx, cy, fp=(cx - r, cy - r, cx + r, cy + r)) as it:
        it.add(line(P(cx, cy, 0), P(cx, cy, h), "#2a2c34", 3))
        X, Y = P(cx, cy, h)
        it.add(f'<ellipse cx="{X:.1f}" cy="{Y+2:.1f}" rx="{45*r:.1f}" ry="{22.6*r:.1f}" fill="{rim}"></ellipse><ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="{45*r:.1f}" ry="{22.6*r:.1f}" fill="{top}"></ellipse>')
        if extra: it.add(extra())
    obst(cx - r * 0.75, cy - r * 0.75, cx + r * 0.75, cy + r * 0.75)

def xmas_tree_s(cx, cy, s=1.0, big=False):
    """New-year tree (c-xmas), scaled; the big lounge tree has a star and many more lights."""
    with Item(cx, cy, bias=2, fp=(cx - 0.35 * s, cy - 0.35 * s, cx + 0.35 * s, cy + 0.35 * s) if big else None) as it:
        P(cx, cy, 80 * s)
        o = '<g class="c-xmas">'
        o += box(cx - 0.18 * s, cy - 0.18 * s, 0.36 * s, 0.36 * s, 8 * s, "#8a5a2b", "#6b4423", "#5a391d")
        X, Y = P(cx, cy, 8 * s)
        for (h0, hw, hh, col) in [(0, 28, 26, "#1f6b45"), (17, 23, 23, "#257a4f"), (32, 17, 19, "#2c8a59"), (45, 11, 15, "#35996a")]:
            yb = Y - h0 * s
            o += f'<path d="M{X-hw*s:.1f} {yb:.1f} L{X:.1f} {yb-hh*s:.1f} L{X+hw*s:.1f} {yb:.1f} Q{X:.1f} {yb+5*s:.1f} {X-hw*s:.1f} {yb:.1f} Z" fill="{col}"></path>'
        sy = Y - 62 * s
        o += (f'<path transform="translate({X:.1f} {sy:.1f}) scale({max(1, s*0.8):.2f})" d="M0 -6 l1.8 4 4.3 .4 -3.3 2.8 1 4.2 -3.8 -2.2 -3.8 2.2 1 -4.2 -3.3 -2.8 4.3 -.4 z" '
              f'fill="#ffd166" class="c-tl c-tl0"></path>')
        for k, (dx, dy) in enumerate([(-15, -4), (12, -7), (-4, -12), (-10, -21), (9, -24), (2, -30), (-7, -37), (6, -41), (-2, -50)]):
            o += f'<circle cx="{X+dx*s:.1f}" cy="{Y+dy*s:.1f}" r="{2.3*max(1, s*0.7):.1f}" fill="{["#e05050", "#ffd166", "#4cbcff"][k % 3]}"></circle>'
        lights = [(-19, -2), (-6, -6), (7, -2), (17, -3), (-12, -16), (3, -18), (14, -15), (-8, -29), (8, -32), (-3, -40), (4, -47)]
        if big: lights += [(-24, -1), (22, -1), (-16, -10), (18, -9), (-2, -24), (12, -27), (-12, -34), (2, -36), (-5, -45), (6, -52)]
        for k, (dx, dy) in enumerate(lights):
            o += f'<circle class="c-tl c-tl{k % 3}" cx="{X+dx*s:.1f}" cy="{Y+dy*s:.1f}" r="{1.3*max(1, s*0.7):.1f}" fill="#fff3b0"></circle>'
        it.add(o + '</g>')
    obst(cx - 0.3 * s, cy - 0.3 * s, cx + 0.3 * s, cy + 0.3 * s)

def bookshelf(f):
    x1, y1, x2, y2 = fp_of(f); h = f["h"]; fc = f["facing"]
    with Item((x1 + x2) / 2, (y1 + y2) / 2, fp=(x1, y1, x2, y2)) as it:
        it.add(box(x1, y1, x2 - x1, y2 - y1, h, "#5e4c39", "#4e3f30", "#43362a"))
        cols = ["#b24a3a", "#3a6ab2", "#e3c25a", "#86e886", "#d29bff", "#ff9f6b", "#4fe0c8", "#e9ecf6"]
        for hh in range(8, h - 10, 16):
            if fc == "+x":
                yy = y1 + 0.05
                while yy < y2 - 0.2:
                    c = random.choice(cols); it.add(box(x2 + 0.005, yy, 0.02, 0.17, random.randint(9, 13), c, c, c, z0=hh)); yy += 0.22
            elif fc == "+y":
                xx = x1 + 0.05
                while xx < x2 - 0.2:
                    c = random.choice(cols); it.add(box(xx, y2 + 0.005, 0.17, 0.02, random.randint(9, 13), c, c, c, z0=hh)); xx += 0.22
    obst(x1, y1, x2, y2)

def plane_notes(f, texts):
    """Whiteboard / kanban: board on the visible face with a few handwritten lines."""
    x1, y1, x2, y2 = fp_of(f); h = f["h"]; fc = f["facing"]
    with Item((x1 + x2) / 2, (y1 + y2) / 2, bias=-1) as it:
        if fc in ("+x", "-x"):
            xf = x2 if fc == "+x" else x1
            it.add(plane_x(xf, y1, y2, 20, h, "#eef0f6", ' stroke="#9aa1b8" stroke-width="2"'))
            for yy in (y1 + 0.15, y2 - 0.15): it.add(line(P(xf, yy, 0), P(xf, yy, 20), "#4a5070", 2))
            if fc == "+x":
                for r, t in enumerate(texts):
                    X, Y = P(xf, y2 - 0.2, h - 12 - r * 12)
                    it.add(f'<text transform="matrix(1,-0.5,0,1,{X:.1f},{Y:.1f})" font-family="Inter, sans-serif" font-size="7" fill="{["#2a3a6a", "#b24a3a", "#2f8a4a", "#2a3a6a"][r % 4]}">{escape(t)}</text>')
            if f["type"] == "kanban":
                for c in range(3):
                    for r in range(3 - c % 2):
                        yy = y1 + 0.25 + c * (y2 - y1 - 0.4) / 3
                        it.add(plane_x(xf + 0.01, yy, yy + 0.35, h - 24 - r * 14, h - 14 - r * 14, ["#ffd166", "#86e886", "#ff9fb0"][c]))
        else:
            it.add(plane_y(x1, x2, y2, 20, h, "#eef0f6", ' stroke="#9aa1b8" stroke-width="2"'))
    obst(x1, y1, x2, y2)

def draw_screen_ops(f):
    """War-room LED wall split into panels so walkers on either side sort correctly."""
    x1, y1, x2, y2 = fp_of(f); z = f.get("z", 18); top = z + f["h"]
    panels = int((x2 - x1) / 1.0)
    pw = (x2 - x1) / panels
    for p in range(panels):
        px = x1 + p * pw
        with Item(px + pw / 2, (y1 + y2) / 2, fp=(px, y1, px + pw, y2)) as it:
            it.add(line(P(px + pw / 2, y1 + 0.15, 0), P(px + pw / 2, y1 + 0.15, z), "#4a5070", 2.5))
            it.add(box(px, y1, pw, y2 - y1, top - z, "#10131f", "#0c0e16", "#0a0b12", z0=z))
            it.add(plane_y(px + 0.05, px + pw - 0.05, y2 + 0.001, z + 4, top - 4, "#0d1a33", ' stroke="#1d2b4d" stroke-width="1"'))
            kind = p % 4
            if kind == 0:
                for b in range(6):
                    bh = 10 + ((p * 7 + b * 13) % 36)
                    bxx = px + 0.1 + b * 0.14
                    it.add(plane_y(bxx, bxx + 0.09, y2 + 0.002, z + 8, z + 8 + bh, ["#4cbcff", "#9d8cff", "#4fe0c8"][b % 3], ' class="yhq-bar"'))
            elif kind == 1:
                ptsl = [P(px + 0.08 + k * 0.12, y2 + 0.002, z + 24 + 16 * math.sin(k * 0.9 + p) + k * 2) for k in range(8)]
                it.add(f'<polyline points="{pts(ptsl)}" fill="none" stroke="#ffb547" stroke-width="2" class="yhq-bar"></polyline>')
            elif kind == 2:
                X, Y = P(px + pw / 2, y2 + 0.002, z + 34)
                it.add(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="12" fill="none" stroke="#2d3b63" stroke-width="5"></circle><circle cx="{X:.1f}" cy="{Y:.1f}" r="12" fill="none" stroke="#ff7eb0" stroke-width="5" stroke-dasharray="48 80" class="yhq-bar"></circle>')
            else:
                for r in range(5):
                    a = P(px + 0.1, y2 + 0.002, top - 12 - r * 10); b = P(px + 0.4 + (r * 37 % 5) * 0.1, y2 + 0.002, top - 12 - r * 10)
                    it.add(line(a, b, "#86e886" if r % 2 else "#c9d2ff", 2.5, ' class="yhq-bar"'))
            if p == 0:
                X, Y = P(px + 0.15, y2 + 0.002, top - 8)
                it.add(f'<text transform="matrix(1,0.5,0,1,{X:.1f},{Y:.1f})" font-family="Space Grotesk, Inter, sans-serif" font-size="8" font-weight="700" fill="#ff6b6b" class="yhq-neon">LIVE · NEXA OPS</text>')
        obst(px, y1 + 0.05, px + pw, y1 + 0.25)

def draw(f):
    t = f["type"]; x, y, w, d, h = f["x"], f["y"], f["w"], f["d"], f["h"]
    x1, y1, x2, y2 = fp_of(f); fc = f["facing"]; seasonal = f["seasonal"]
    cx, cy = x, y
    if t in ("desk", "boss_desk"): return draw_desk(f)
    if t in ("chair", "stool"): return draw_chair(f)
    if t == "sofa": return draw_sofa(f)
    if t == "armchair": return draw_armchair(f)
    if t == "plant": return plant(x - 0.18, y - 0.18, True, int(x * 7 + y * 3) % 3)
    if t == "floor_lamp": return floor_lamp(x, y)
    if t == "rug":
        c = f["color"]; return rug(x1, y1, w, d, c, shade(c, 0.25))
    if t == "xmas_tree":
        big = h > 100
        xmas_tree_s(x, y, h / 70 * (0.85 if big else 1.0), big); return
    if t == "gifts":
        with Item(x, y, bias=1) as it:
            col = random.choice([("#e05050", "#ffd166"), ("#38d9c0", "#ffffff"), ("#ffd166", "#e05050"), ("#b48cff", "#ffffff")])
            o = solid(x1, y1, w, d, h, col[0])
            o += line(P(x, y1, h + 0.2), P(x, y2, h + 0.2), col[1], 1.6) + line(P(x1, y, h + 0.2), P(x2, y, h + 0.2), col[1], 1.6)
            it.add('<g class="c-xmas">' + o + '</g>')
        return
    if t == "desk_lamp":
        with Item(x, y, bias=1) as it: it.add(desk_lamp(x, y, f["z"], -1))
        return
    if t == "cat_bed":
        X, Y = P(x, y, 0); c = f.get("color", "#8a3a4a")
        FLOOR.append(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="{w*24:.1f}" ry="{w*12:.1f}" fill="{c}"></ellipse><ellipse cx="{X:.1f}" cy="{Y-1:.1f}" rx="{w*17:.1f}" ry="{w*8.5:.1f}" fill="#f3d6e0"></ellipse>')
        return
    if t == "cat_bowls":
        X, Y = P(x - 0.2, y, 0)
        FLOOR.append(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="6" ry="3" fill="#e05050"></ellipse><ellipse cx="{X:.1f}" cy="{Y-1:.1f}" rx="4" ry="1.8" fill="#8a5a2b"></ellipse>'
                     f'<ellipse cx="{X+13:.1f}" cy="{Y+6.5:.1f}" rx="6" ry="3" fill="#4cbcff"></ellipse><ellipse cx="{X+13:.1f}" cy="{Y+5.5:.1f}" rx="4" ry="1.8" fill="#bfe6ff"></ellipse>')
        return
    if t == "yarn_ball":
        X, Y = P(x, y, 0)
        FLOOR.append(f'<circle cx="{X:.1f}" cy="{Y-4:.1f}" r="4" fill="#4cbcff"></circle><path d="M{X-3:.1f} {Y-5:.1f} q3 -2 6 1 M{X-3:.1f} {Y-3:.1f} q3 -2 6 1 M{X:.1f} {Y:.1f} q8 4 14 0" stroke="#2f8ac0" stroke-width="0.8" fill="none"></path>')
        return
    if t == "yoga_mat":
        FLOOR.append(flat(x1, y1, w, d, 0.4, f["color"], ' opacity="0.9"')); return
    if t == "robot_dock":
        X, Y = P(x, y, 0)
        FLOOR.append(flat(x1, y1, w, d, 0.3, "#2b2f45") + f'<circle class="yhq-led" cx="{X:.1f}" cy="{Y-2:.1f}" r="1.8" fill="{f["led"]}"></circle>')
        return
    if t == "wall_screen":  # dashboard on the left wall of the agents' room
        WALLART.append(plane_x(0.02, y1, y2, f["z"], f["z"] + h, "#0d1a33", ' stroke="#f2a65a" stroke-width="1.5"'))
        for b in range(8):
            yy = y1 + 0.3 + b * (y2 - y1 - 0.6) / 8
            WALLART.append(plane_x(0.03, yy, yy + 0.25, f["z"] + 6, f["z"] + 10 + (b * 11) % 26, ["#f2a65a", "#4cbcff", "#86e886"][b % 3], ' class="yhq-bar"'))
        return
    if t == "screen_wall" and f.get("ops"): return draw_screen_ops(f)
    if t == "screen_wall" and f.get("stage"):  # free-standing presentation screen (amfi), faces +y
        z = f["z"]
        with Item(x, y, fp=(x1, y1, x2, y2)) as it:
            for lx in (x1 + 0.15, x2 - 0.15):
                it.add(line(P(lx, y, 0), P(lx, y, z), "#3a3f55", 2.5))
            it.add(box(x1, y1, w, d, h, "#2b2d36", "#1b1c23", "#141519", z0=z))
            it.add(plane_y(x1 + 0.12, x2 - 0.12, y2 + 0.005, z + 5, z + h - 5, "#e9ecf6"))
            for i, (hh, col) in enumerate([(14, "#4cbcff"), (24, "#9d8cff"), (18, "#ffb547"), (30, "#4fe0c8"), (22, "#ff7eb0")]):
                bx = x1 + 0.6 + i * 0.55
                it.add(plane_y(bx, bx + 0.34, y2 + 0.01, z + 9, z + 9 + hh, col, ' class="yhq-bar"'))
            it.add(plane_y(x1 + 3.4, x2 - 0.4, y2 + 0.01, z + h - 15, z + h - 10, "#20253a"))
        obst(x1, y1, x2, y2); return
    if t == "air_hockey":
        with Item(x, y, fp=(x1, y1, x2, y2)) as it:
            for (lx, ly) in [(x1 + 0.15, y1 + 0.15), (x2 - 0.15, y1 + 0.15), (x1 + 0.15, y2 - 0.15), (x2 - 0.15, y2 - 0.15)]:
                it.add(line(P(lx, ly, 0), P(lx, ly, h - 6), "#2a2c34", 2))
            it.add(box(x1, y1, w, d, 6, "#e9ecf6", "#c0392b", "#a93226", z0=h - 6))
            it.add(line(P(x, y1 + 0.05, h + 0.2), P(x, y2 - 0.05, h + 0.2), "#e05050", 1.2))
            for gx in (x1 + 0.05, x2 - 0.05):
                it.add(line(P(gx, y - 0.2, h + 0.3), P(gx, y + 0.2, h + 0.3), "#1b1c23", 2.5))
            X, Y = P(x + 0.35, y + 0.1, h + 0.5)
            it.add(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="3.2" ry="1.6" fill="#1b1c23"></ellipse>')
            for mx in (x1 + 0.3, x2 - 0.3):
                X, Y = P(mx, y, h + 0.5)
                it.add(f'<ellipse cx="{X:.1f}" cy="{Y-1:.1f}" rx="4" ry="2" fill="#4cbcff"></ellipse>')
        obst(x1, y1, x2, y2); return
    if t == "screen_wall":  # boardroom slides on the back wall
        z = f["z"]
        WALLART.append(plane_y(x1, x2, 0.02, z, z + h, "#e9ecf6", ' stroke="#9aa1b8" stroke-width="2"'))
        for i, (hh, col) in enumerate([(14, "#4cbcff"), (26, "#9d8cff"), (20, "#ffb547"), (34, "#4fe0c8"), (24, "#ff7eb0")]):
            bx = x1 + 0.5 + i * 0.5
            WALLART.append(plane_y(bx, bx + 0.32, 0.03, z + 8, z + 8 + hh, col, ' class="yhq-bar"'))
        WALLART.append(plane_y(x1 + 3.0, x2 - 0.3, 0.03, z + h - 14, z + h - 9, "#20253a"))
        return
    if t == "stockings":
      with Item(x, y + 0.1, bias=3) as it:
        o = '<g class="c-xmas">'
        for k in range(4):
            X, Y = P(x1 + 0.3 + k * (w - 0.6) / 3, y, 46)
            col = ["#e05050", "#38d9c0", "#ffd166", "#b48cff"][k]
            o += f'<path d="M{X-2:.1f} {Y:.1f} h5 v9 q0 3 4 4 q1 3 -3 3 q-6 0 -6 -6 z" fill="{col}"></path><rect x="{X-2.5:.1f}" y="{Y-1:.1f}" width="6" height="3" fill="#ffffff"></rect>'
        for k in range(10):
            X, Y = P(x1 + 0.1 + k * (w - 0.2) / 9, y - 0.1, 66)
            o += f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="2.4" fill="#2c8a59"></circle><circle class="c-tl c-tl{k % 3}" cx="{X:.1f}" cy="{Y-1:.1f}" r="1" fill="#ffd166"></circle>'
        it.add(o + '</g>')
      return
    if t == "fireplace":
        with Item(x, y, fp=(x1, y1, x2, y2)) as it:
            it.add(solid(x1, y1, w, d, h - 4, "#7a4a3a"))
            for k in range(5): it.add(line(P(x1, y2, 6 + k * 11), P(x2, y2, 6 + k * 11), "#4e2c22", 0.8))
            it.add(plane_y(x1 + 0.6, x2 - 0.6, y2 + 0.01, 4, 34, "#160c0a"))
            it.add(box(x1 - 0.08, y1 - 0.05, w + 0.16, d + 0.12, 4, "#d8c8b0", "#b8a890", "#a09078", z0=h - 4))
            X, Y = P(x, y2 + 0.02, 4)
            it.add(f'<ellipse class="c-fireglow" cx="{X:.1f}" cy="{Y+6:.1f}" rx="46" ry="18" fill="#ff9f4a"></ellipse>')
            for k, (dx, hh, col) in enumerate([(-9, 18, "#ff5a1f"), (-3, 25, "#ffb02e"), (4, 20, "#ff5a1f"), (9, 14, "#ffb02e"), (0, 12, "#ffe08a")]):
                it.add(f'<path class="c-flame c-flame{k % 3}" d="M{X+dx-4:.1f} {Y:.1f} Q{X+dx-3:.1f} {Y-hh*0.6:.1f} {X+dx:.1f} {Y-hh:.1f} Q{X+dx+3:.1f} {Y-hh*0.6:.1f} {X+dx+4:.1f} {Y:.1f} Z" fill="{col}"></path>')
            it.add(line(P(x - 0.6, y2 + 0.05, 2), P(x + 0.6, y2 + 0.05, 2), "#3a2418", 3))
        obst(x1, y1, x2, y2)
        return
    if t == "cat_tree":
        tx, ty = x1, y1
        with Item(x, y, fp=(x1, y1, x2, y2)) as it:
            for (px_, py_) in [(tx + 0.2, ty + 0.2), (x2 - 0.25, y2 - 0.25)]:
                it.add(line(P(px_, py_, 0), P(px_, py_, h - 6), "#c9a979", 4))
            it.add(box(tx, ty, w, d, 4, "#d9c8a8", "#b9a888", "#a99878"))
            it.add(box(tx + 0.1, ty + 0.1, w * 0.6, d * 0.6, 20, "#8a6a9a", "#6a4a7a", "#5a3a6a", z0=4))
            X, Y = P(tx + 0.1 + w * 0.6, ty + 0.1 + d * 0.3, 12)
            it.add(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="4" ry="5" fill="#2a1a3a"></ellipse>')
            it.add(box(tx - 0.05, ty - 0.05, w + 0.1, d + 0.1, 3, "#d9c8a8", "#b9a888", "#a99878", z0=h * 0.48))
            it.add(box(tx + 0.1, ty + 0.1, w - 0.2, d - 0.2, 3, "#d9c8a8", "#b9a888", "#a99878", z0=h - 6))
            X, Y = P(x, y, h - 3)
            it.add(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="10" ry="5" fill="#f3d6e0"></ellipse>')
            X, Y = P(x2, y, h * 0.45)
            it.add(line((X, Y - 6), (X, Y + 6), "#f4f1ea", 1) + f'<circle cx="{X:.1f}" cy="{Y+8:.1f}" r="2.2" fill="#ff7eb0"></circle>')
        obst(x1, y1, x2, y2)
        return
    if t == "counter":
        with Item(x, y, fp=(x1, y1, x2, y2)) as it:
            it.add(box(x1, y1, w, d, h, "#cfd3dc", "#3a3f55", "#30344a"))
            for k, c in enumerate(["#f4f1ea", "#e8b04a", "#4cbcff", "#ff7eb0", "#86e886"]):
                it.add(cup_svg(x1 + 2.4 + k * 0.2, y + 0.1, h, c))
            it.add(flat(x2 - 1.0, y1 + 0.12, 0.7, 0.5, h + 0.5, "#9aa1b0"))
        obst(x1, y1, x2, y2)
        WALLART.append(plane_y(x1, x2, 0, h + 32, h + 66, "#3a3f55"))
        xx = x1
        while xx < x2 - 0.2:
            WALLART.append(plane_y(xx + 0.04, xx + 0.76, 0, h + 34, h + 64, "#454b63")); xx += 0.8
        return
    if t == "coffee_machine":
        z = f["z"]
        with Item(x, y, bias=2) as it:
            it.add(box(x1, y1, w, d, h, "#2b2b30", "#3a3a42", "#26262c", z0=z))
            X, Y = P(x, y2, z + 12); it.add(f'<circle class="yhq-led" cx="{X+9:.1f}" cy="{Y-8:.1f}" r="2" fill="#e05050"></circle>')
            X, Y = P(x, y, z + h + 4)
            it.add(f'<path class="c-steam" d="M{X-3:.1f} {Y:.1f} q3 -5 0 -10 q-3 -5 0 -10 M{X+3:.1f} {Y-2:.1f} q3 -5 0 -10 q-3 -5 0 -8" stroke="#ffffff" stroke-width="1.6" fill="none" stroke-linecap="round"></path>')
        return
    if t == "cocoa_pots":
      with Item(x, y, bias=2) as it:
        o = ""
        for k in range(4):
            X, Y = P(x1 + 0.15 + k * 0.25, y, f["z"])
            o += (f'<rect x="{X-3:.1f}" y="{Y-7:.1f}" width="6" height="7" rx="1.4" fill="#8a4f2e"></rect>'
                  f'<ellipse cx="{X:.1f}" cy="{Y-7.5:.1f}" rx="3.4" ry="1.8" fill="#fff4e6"></ellipse><circle cx="{X+1:.1f}" cy="{Y-8.6:.1f}" r="1" fill="#ffd7e6"></circle>')
        it.add('<g class="c-xmas">' + o + '</g>')
      return
    if t == "fridge":
        with Item(x, y, fp=(x1, y1, x2, y2)) as it:
            if f.get("drinks"):
                it.add(box(x1, y1, w, d, h, "#1c2a44", "#16243d", "#13203a"))
                it.add(plane_y(x1 + 0.06, x2 - 0.06, y2 + 0.01, 6, h - 6, "#1e3a5f", ' stroke="#7fd0e0" stroke-width="1.2" fill-opacity="0.8"'))
                for r in range(4):
                    for k in range(4):
                        X, Y = P(x1 + 0.16 + k * 0.18, y2, 12 + r * 16)
                        it.add(f'<rect x="{X-1.8:.1f}" y="{Y-7:.1f}" width="3.6" height="7" rx="1" fill="{random.choice(["#e05050", "#4cbcff", "#86e886", "#ffb547", "#d29bff"])}"></rect>')
            else:
                it.add(box(x1, y1, w, d, h, "#d9dde6", "#c3c8d3", "#aeb3c0"))
                it.add(line(P(x1, y2, h * 0.62), P(x2, y2, h * 0.62), "#9aa0ad", 1.5))
        obst(x1, y1, x2, y2)
        return
    if t == "pastry_case":
        with Item(x, y, fp=(x1, y1, x2, y2)) as it:
            it.add(box(x1, y1, w, d, 20, "#3a3f55", "#30344a", "#2a2e40"))
            it.add(box(x1 + 0.05, y1 + 0.05, w - 0.1, d - 0.1, h - 20, "#c9d2ff", "#7a8bc0", "#6a7ab0", z0=20).replace('fill="#7a8bc0"', 'fill="#7a8bc0" fill-opacity="0.35"').replace('fill="#6a7ab0"', 'fill="#6a7ab0" fill-opacity="0.35"').replace('fill="#c9d2ff"', 'fill="#c9d2ff" fill-opacity="0.25"'))
            for k in range(6):
                X, Y = P(x1 + 0.25 + k * (w - 0.5) / 5, y + 0.1, 24)
                it.add(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="4" ry="2.4" fill="{["#e3a35a", "#c86f4a", "#f0d27a"][k % 3]}"></ellipse>')
        obst(x1, y1, x2, y2)
        return
    if t == "barista_island":
        slab(x1, y1, w, d, h, "#3a3f55", [(x1 + 0.5 + k * 1.2, (lambda k=k: cup_svg(x1 + 0.5 + k * 1.2, y + 0.1, h, random.choice(["#f4f1ea", "#e8b04a", "#4cbcff"])))) for k in range(3)])
        with Item(x, y, bias=1) as it: it.add(flat(x1, y1, w, d, h + 0.2, "#cfd3dc"))
        obst(x1, y1, x2, y2)
        return
    if t == "bar_cart":
        with Item(x, y) as it:
            it.add(box(x1, y1, w, d, 22, "#c8a96a", "#a08550", "#8a7244"))
            for k in range(4):
                X, Y = P(x1 + 0.12 + k * 0.2, y, 22)
                it.add(f'<rect x="{X-1.5:.1f}" y="{Y-12:.1f}" width="3" height="12" rx="1" fill="{["#4fe0c8", "#ffb547", "#ff7eb0", "#86e886"][k]}" opacity="0.85"></rect>')
        obst(x1, y1, x2, y2)
        return
    if t == "coffee_table":
        items = f.get("items")
        def deco():
            if items == "cocoa":
                o = '<g class="c-xmas">' + cup_svg(x - 0.4, y, h, "#8a4f2e") + cup_svg(x + 0.1, y - 0.1, h, "#8a4f2e") + '</g>'
                X, Y = P(x + 0.45, y + 0.05, h)
                o += f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="8" ry="4" fill="#f4f1ea"></ellipse>' + "".join(f'<circle cx="{X-3+k*3:.1f}" cy="{Y-1:.1f}" r="1.8" fill="#c8894a"></circle>' for k in range(3))
                return o
            if items == "bowl":
                X, Y = P(x + 0.5, y, h)
                return cup_svg(x - 0.6, y, h) + f'<ellipse cx="{X:.1f}" cy="{Y-4:.1f}" rx="8" ry="4" fill="#c86f4a"></ellipse><circle cx="{X:.1f}" cy="{Y-10:.1f}" r="5" fill="#47995f"></circle>'
            return cup_svg(x, y, h) + books_stack(x - 0.5, y - 0.1, h)
        slab(x1, y1, w, d, h, "#8b7356", [(x, deco)])
        obst(x1, y1, x2, y2)
        return
    if t == "round_table":
        extra = None
        if f.get("cups") and random.random() < 0.75:
            col = random.choice(["#f4f1ea", "#e8b04a"])
            extra = lambda: cup_svg(x + 0.1, y - 0.05, h, col)
        table_round(x, y, w / 2, h, extra=extra); return
    if t == "standup_table":
        table_round(x, y, w / 2, h, "#cfd3dc", "#3a3f55"); return
    if t == "podcast_table":
      def mics():
        X, Y = P(x, y, h)
        o = ""
        for ang in (200, 320, 80):
            r = math.radians(ang); mx_, my_ = X + 30 * math.cos(r), Y + 14 * math.sin(r)
            o += line((mx_, my_), (mx_ + 2, my_ - 16), "#9aa1b0", 1.5)
            o += f'<rect x="{mx_-3:.1f}" y="{my_-26:.1f}" width="6" height="11" rx="3" fill="#1a1a22" stroke="#9aa1b0" stroke-width="1"></rect>'
        o += f'<rect x="{X-8:.1f}" y="{Y-6:.1f}" width="16" height="6" rx="1" fill="#0c0e16"></rect><rect class="yhq-led" x="{X-6:.1f}" y="{Y-5:.1f}" width="3" height="2" fill="#4fe0c8"></rect>'
        P(x, y, h + 30)
        return o
      table_round(x, y, w / 2, h, "#2c2c38", "#1a1a22", mics); return
    if t == "long_table":
        decor = []
        if f.get("lamps"):
            for k in range(2):
                px_ = x1 + 0.6 + k * (w - 1.2)
                def lamp(px_=px_):
                    o = line(P(px_, y, h), P(px_, y, h + 10), "#c8a96a", 1.5)
                    X, Y = P(px_, y, h + 12)
                    return o + f'<path d="M{X-7:.1f} {Y+2:.1f} q7 -9 14 0 z" fill="#2f8a4a"></path><ellipse cx="{X:.1f}" cy="{Y+14:.1f}" rx="16" ry="7" fill="#ffe7a3" opacity="{{{{lampGlow}}}}"></ellipse>'
                decor.append((px_ if w >= d else y, lamp))
        else:
            for k in range(int(max(w, d) / 1.4)):
                if w >= d:
                    px_ = x1 + 0.6 + k * 1.4
                    decor.append((px_, (lambda px_=px_: flat(px_ - 0.15, y - 0.2, 0.3, 0.38, h + 0.5, "#ffffff") + cup_svg(px_ + 0.35, y + 0.15, h))))
                else:
                    py_ = y1 + 0.6 + k * 1.4
                    decor.append((py_, (lambda py_=py_: flat(x - 0.2, py_ - 0.15, 0.38, 0.3, h + 0.5, "#ffffff") + cup_svg(x + 0.15, py_ + 0.35, h))))
        slab(x1, y1, w, d, h, "#d8d0c0", decor, stroke="#7a6f5e")
        obst(x1, y1, x2, y2)
        return
    if t == "credenza":
        slab(x1, y1, w, d, h, "#5e4c39", [(x, lambda: cup_svg(x - 0.6, y, h) + books_stack(x + 0.4, y - 0.1, h))])
        obst(x1, y1, x2, y2); return
    if t == "bookshelf": return bookshelf(f)
    if t in ("whiteboard", "kanban"): return plane_notes(f, f.get("notes", ["Haftalık hedefler", "Yapılacaklar", "Notlar"]))
    if t == "tv":
        with Item(x, y, fp=(x1, y1, x2, y2)) as it:
            it.add(box(x1, y1, w, d, 14, "#2b2d36", "#1b1c23", "#141519"))
            it.add(box(x1 + 0.1, y + 0.02, w - 0.2, 0.08, h - 14, "#0c0e16", "#0c0e16", "#0c0e16", z0=14))
            if fc == "+y": it.add(plane_y(x1 + 0.16, x2 - 0.16, y + 0.101, 17, h - 3, "#1a2c5a", ' class="c-arcade c-arcade1"'))
        obst(x1, y1, x2, y2); return
    if t == "pingpong_table":
        with Item(x, y, fp=(x1, y1, x2, y2)) as it:
            for (lx, ly) in [(x1 + 0.2, y1 + 0.2), (x2 - 0.2, y1 + 0.2), (x1 + 0.2, y2 - 0.2), (x2 - 0.2, y2 - 0.2)]:
                it.add(line(P(lx, ly, 0), P(lx, ly, h - 4), "#2a2c34", 2))
            it.add(box(x1, y1, w, d, 3, "#1f5fa8", "#174a85", "#123d6e", z0=h - 4))
            it.add(line(P(x, y1, h - 0.8), P(x, y2, h - 0.8), "#ffffff", 1.2))
            it.add(line(P(x1, y, h - 0.6), P(x2, y, h - 0.6), "#ffffff", 0.8))
            it.add(plane_x(x, y1 - 0.05, y2 + 0.05, h - 1, h + 5, "#ffffff", ' fill-opacity="0.5"'))
            a, b = P(x1 + 0.5, y, h + 8), P(x2 - 0.5, y, h + 8)
            it.add(f'<circle class="{{{{pingBall}}}}" cx="{a[0]:.1f}" cy="{a[1]:.1f}" r="2.4" fill="#ffffff" style="--dx: {b[0]-a[0]:.1f}px; --dy: {b[1]-a[1]:.1f}px"></circle>')
        obst(x1, y1, x2, y2); return
    if t == "foosball":
        with Item(x, y, fp=(x1, y1, x2, y2)) as it:
            for (lx, ly) in [(x1 + 0.1, y1 + 0.1), (x2 - 0.1, y1 + 0.1), (x1 + 0.1, y2 - 0.1), (x2 - 0.1, y2 - 0.1)]:
                it.add(line(P(lx, ly, 0), P(lx, ly, h - 10), "#2a2c34", 2))
            it.add(box(x1, y1, w, d, 8, "#2f8a4a", "#6b4f3a", "#5a4230", z0=h - 10))
            for k in range(5):
                it.add(line(P(x1 + 0.15 + k * (w - 0.3) / 4, y1 - 0.15, h - 3), P(x1 + 0.15 + k * (w - 0.3) / 4, y2 + 0.15, h - 3), "#c9cfda", 1.2))
        obst(x1, y1, x2, y2); return
    if t == "arcade":
        k = f.get("k", 0)
        with Item(x, y, fp=(x1, y1, x2, y2)) as it:
            it.add(box(x1, y1, w, d, h, "#2a1f4a", "#1e163a", ["#ff5a6e", "#4cbcff", "#ffb547"][k % 3]))
            it.add(plane_x(x2 + 0.005, y1 + 0.12, y2 - 0.12, h - 16, h - 4, "#0a0f24"))
            it.add(plane_x(x2 + 0.006, y1 + 0.16, y2 - 0.16, h - 14, h - 6, ["#ff5a6e", "#4cbcff", "#86e886"][k % 3], f' class="{{{{arcade{k % 3}}}}}" opacity="{{{{arcadeOp{k % 3}}}}}"'))
        obst(x1, y1, x2, y2); return
    if t == "aquarium":
        with Item(x, y, fp=(x1, y1, x2, y2)) as it:
            it.add(box(x1, y1, w, d, 18, "#2b2d36", "#1b1c23", "#141519"))
            it.add(box(x1, y1, w, d, h - 18, "#7cc4ff", "#3b8fd1", "#2f7ab5", z0=18).replace('fill="#3b8fd1"', 'fill="#3b8fd1" fill-opacity="0.55"').replace('fill="#2f7ab5"', 'fill="#2f7ab5" fill-opacity="0.55"').replace('fill="#7cc4ff"', 'fill="#7cc4ff" fill-opacity="0.35"'))
            for k in range(6):
                X, Y = P(x2, y1 + 0.3 + k * (d - 0.6) / 5, 26 + (k * 7) % 20)
                col = ["#ff9f6b", "#ffd166", "#ff7eb0", "#4fe0c8", "#ff9f6b", "#e05050"][k]
                it.add(f'<g class="yhq-fish{k%3}"><ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="4.5" ry="2.4" fill="{col}"></ellipse><path d="M{X+4:.1f} {Y:.1f} l3.5 -2.5 v5 z" fill="{col}"></path></g>')
            for k in range(8):
                X, Y = P(x2, y1 + 0.2 + k * (d - 0.4) / 7, 20)
                it.add(f'<path d="M{X:.1f} {Y:.1f} q-3 -8 1 -{10 + k % 4 * 3}" stroke="#2f8a4a" stroke-width="2" fill="none"></path>')
        obst(x1, y1, x2, y2); return
    if t == "pouf":
        k = f.get("k", 0)
        with Item(x, y, bias=-5) as it:
            X, Y = P(x, y, 6)
            it.add(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="19" ry="10" fill="{["#d29bff", "#86e886", "#ff9f6b"][k % 3]}"></ellipse><ellipse cx="{X:.1f}" cy="{Y-5:.1f}" rx="13" ry="6.5" fill="#ffffff" opacity="0.12"></ellipse>')
        obst(x1 + 0.05, y1 + 0.05, x2 - 0.05, y2 - 0.05); return
    if t == "treadmill":
        k = f.get("k", 0)
        with Item(x, y, fp=(x1, y1, x2, y2)) as it:
            it.add(box(x1, y1, w, d, 8, "#2b2d36", "#1b1c23", "#141519"))
            it.add(flat(x1 + 0.1, y1 + 0.1, w - 0.2, d - 0.3, 8.2, "#111217"))
            for j in range(5):
                it.add(line(P(x1 + 0.12, y1 + 0.3 + j * 0.3, 8.3), P(x2 - 0.12, y1 + 0.3 + j * 0.3, 8.3), "#2f323d", 1.2, f' class="{{{{belt{k}}}}}"'))
            it.add(line(P(x1 + 0.1, y1 + 0.1, 8), P(x1 + 0.1, y1 + 0.1, 46), "#4a5070", 2))
            it.add(line(P(x2 - 0.1, y1 + 0.1, 8), P(x2 - 0.1, y1 + 0.1, 46), "#4a5070", 2))
            it.add(box(x1 + 0.05, y1, w - 0.1, 0.2, 8, "#2b2d36", "#1b1c23", "#141519", z0=44))
            X, Y = P(x, y1 + 0.2, 50); it.add(f'<rect class="yhq-led" x="{X-6:.1f}" y="{Y-3:.1f}" width="12" height="4" fill="#4fe0c8"></rect>')
        obst(x1, y1, x2, y2); return
    if t == "weight_rack":
        with Item(x, y, fp=(x1, y1, x2, y2)) as it:
            it.add(box(x1, y1, w, d, 20, "#2b2d36", "#1b1c23", "#141519"))
            for j in range(7):
                X, Y = P(x, y1 + 0.2 + j * (d - 0.4) / 6, 22)
                it.add(f'<rect x="{X-7:.1f}" y="{Y-3:.1f}" width="14" height="3" rx="1.5" fill="#9aa1b0"></rect><circle cx="{X-7:.1f}" cy="{Y-1.5:.1f}" r="3.4" fill="#1a1a22"></circle><circle cx="{X+7:.1f}" cy="{Y-1.5:.1f}" r="3.4" fill="#1a1a22"></circle>')
        obst(x1, y1, x2, y2); return
    if t == "bench":
        with Item(x, y, bias=-5) as it:
            it.add(box(x1, y1, w, d, h - 4, "#2b2d36", "#1b1c23", "#141519"))
            it.add(flat(x1 + 0.05, y1 + 0.05, w - 0.1, d - 0.1, h - 3.8, "#b24a3a"))
        obst(x1, y1, x2, y2); return
    if t == "bike":
        with Item(x, y, bias=-5) as it:
            it.add(box(x1, y1 + 0.15, w, d - 0.3, 6, "#2b2d36", "#1b1c23", "#141519"))
            X, Y = P(x2 - 0.15, y, 10); it.add(f'<circle cx="{X:.1f}" cy="{Y-4:.1f}" r="8" fill="#1a1a22" stroke="#4ecdc4" stroke-width="1.6"></circle>')
            it.add(line(P(x - 0.1, y, 6), P(x - 0.1, y, 20), "#4a5070", 3) + box(x - 0.3, y - 0.12, 0.35, 0.24, 3, "#1a1a22", "#141519", "#101014", z0=20))
            it.add(line(P(x2 - 0.2, y, 6), P(x2 - 0.25, y, 30), "#4a5070", 2.5) + line(P(x2 - 0.25, y - 0.2, 30), P(x2 - 0.25, y + 0.2, 30), "#c9cfda", 2))
        obst(x1, y1, x2, y2); return
    if t == "water_cooler":
        with Item(x, y) as it:
            it.add(box(x1, y1, w, d, 30, "#e8ebf2", "#cfd4de", "#b9bfcb"))
            X, Y = P(x, y, 30)
            it.add(f'<rect x="{X-7:.1f}" y="{Y-22:.1f}" width="14" height="22" rx="5" fill="#7cc4ff" fill-opacity="0.75"></rect><ellipse cx="{X:.1f}" cy="{Y-22:.1f}" rx="7" ry="2.5" fill="#a9daff"></ellipse>')
        obst(x1, y1, x2, y2); return
    if t == "server_rack":
        with Item(x, y, fp=(x1, y1, x2, y2)) as it:
            it.add(box(x1, y1, w, d, h, "#1b1e28", "#12141c", "#0e1016"))
            if fc == "+y":
                leds = {1: [], 2: [], 3: []}
                for r in range(13):
                    for c in range(4):
                        X, Y = P(x1 + 0.12 + c * 0.16, y2, 8 + r * 6)
                        leds[random.randint(1, 3)].append(f'<rect x="{X:.1f}" y="{Y:.1f}" width="2.2" height="1.6" fill="{random.choice(["#57a0ff", "#7cff9b", "#57a0ff", "#4fe0c8"])}"></rect>')
                for k2, rects in leds.items(): it.add(f'<g class="yhq-led{k2}">' + "".join(rects) + '</g>')
            else:
                for r in range(6): it.add(line(P(x1 + 0.1, y2, 10 + r * 12), P(x2 - 0.1, y2, 10 + r * 12), "#2a2e3c", 1))
        obst(x1, y1, x2, y2); return
    if t == "green_screen":
        with Item(x, y, bias=-2, fp=(x1, y1, x2, y2)) as it:
            it.add(plane_x(x2, y1, y2, 0, h, "#2fbf5a"))
            it.add(line(P(x2, y1, h), P(x2, y2, h), "#2a2c34", 3))
        obst(x1, y1, x2, y2); return
    if t == "ring_light":
        with Item(x, y) as it:
            it.add(line(P(x, y, 0), P(x, y, h - 10), "#2a2c34", 2))
            X, Y = P(x, y, h)
            it.add(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="11" fill="none" stroke="#fff6dc" stroke-width="4" class="yhq-ring"></circle>')
        obst(x - 0.15, y - 0.15, x + 0.15, y + 0.15); return
    if t == "camera":
        with Item(x, y) as it:
            for a in (0, 120, 240):
                r = math.radians(a); it.add(line(P(x, y, h - 6), P(x + 0.3 * math.cos(r), y + 0.3 * math.sin(r), 0), "#2a2c34", 1.6))
            it.add(box(x - 0.2, y - 0.12, 0.4, 0.25, 12, "#1a1a22", "#2a2a34", "#202028", z0=h - 6))
            X, Y = P(x - 0.2, y, h); it.add(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="3" fill="#4cbcff"></circle><circle class="yhq-led" cx="{X+8:.1f}" cy="{Y-6:.1f}" r="1.6" fill="#e05050"></circle>')
        obst(x - 0.3, y - 0.3, x + 0.3, y + 0.3); return
    if t == "onair":
        stand_sign(x1, x2, y, "● ON AIR", "#ff5a6e", 46, 60, 11); return
    raise ValueError("unknown furniture type " + t)

for f in L.FURN:
    draw(f)  # seasonal pieces (tree, gifts, stockings, cocoa) wrap themselves in c-xmas

# ---------------------------------------------------------------- signs, winter decor
for s in L.SIGNS:
    txt = escape(s["text"]); h1, h2 = s["z"]
    if s["wall"] == "back":
        if s["seasonal"]: xmas_sign_back(s["from"], s["to"], h1, h2, txt, s["color"], s["size"])
        else:
            n0 = len(WALLART)
            wall_sign_right(s["from"], s["to"], h1, h2, txt, s["color"], s["size"])
            if s["hide_seasonal"]: WALLART[n0:] = ['<g class="c-noxmas">' + "".join(WALLART[n0:]) + '</g>']
    elif s["wall"] == "left":
        wall_sign_left(s["from"], s["to"], h1, h2, txt, s["color"], s["size"])
    else:
        n0 = len(ITEMS)
        room_sign(s["from"], s["to"], s["edge_y"], txt, s["color"], h1, h2, s["size"])
        if s["seasonal"]:
            for it in ITEMS[n0:]: it.parts = ['<g class="c-xmas">' + "".join(it.parts) + '</g>']
garland([P(i * 0.5, 0, 140) for i in range(2 * W + 1)])
garland([P(0, i * 0.5, 140) for i in range(2 * D + 1)])
for wx in (6.6, 12.7, 20.8, 32.8, 40.8, 51.8, 63.4):
    wreath_back(wx)

# ---------------------------------------------------------------- spots
PAD = 0.2
def blocked(p, extra=0.0):
    gx, gy = math.floor(p[0] / 0.25), math.floor(p[1] / 0.25)
    cx_, cy_ = (gx + 0.5) * 0.25, (gy + 0.5) * 0.25
    if cx_ < 0.25 or cy_ < 0.25 or cx_ > W - 0.25 or cy_ > D - 0.25: return True
    pd = PAD + extra
    return any(o[0] - pd < cx_ < o[2] + pd and o[1] - pd < cy_ < o[3] + pd for o in OBST)
SOFT = {"sofa", "armchair", "pouf", "bench", "bike", "treadmill", "cat_tree"}
def approach(x, y, facing, on):
    fx, fy = L.DIRV[facing]
    back, front = (-fx, -fy), (fx, fy)
    side1, side2 = (fy, fx), (-fy, -fx)
    order = [front, back, side1, side2] if on in SOFT else [back, side1, side2, front]
    for dist in (0.55, 0.7, 0.85, 1.0, 1.15, 1.3, 1.5):
        for dx, dy in order:
            p = (x + dx * dist, y + dy * dist)
            if not blocked(p, 0.04): return p
    raise SystemExit(f"no approach for seat at {x},{y}")
ELEV = {"chair": 14, "stool": 15, "sofa": 12, "armchair": 13, "pouf": 6, "bench": 10, "bike": 16, "treadmill": 8}
for s in L.SEATS:
    key, x, y, fc, on = s["key"], s["x"], s["y"], s["facing"], s["on"]
    kind = key.split(":")[0]
    if on is None:
        if blocked((x, y)): raise SystemExit(f"standing spot {key} is inside furniture")
        spot(key, (x, y), None, None, kind, s["zone"])
        continue
    if on == "cat_tree":
        f = next(f for f in L.FURN if f["type"] == "cat_tree" and abs(f["x"] - x) < 0.01 and abs(f["y"] - y) < 0.01)
        spot(key, (x, y), approach(x, y, "+y", "cat_tree"), {"elev": f["h"] - 4, "back": False}, kind, s["zone"])
        continue
    spot(key, (x, y), approach(x, y, fc, on), {"elev": ELEV[on], "back": fc in ("-y", "-x")}, kind, s["zone"])

for d in L.DESKS:
    if d["owner"]: SEAT_AGENT[d["owner"]] = d["seat"]
SEAT_AGENT["echo"] = "studio:pod0"  # Echo hosts the podcast
for i, (k, who) in enumerate(L.TALK.items()):
    sp = SPOTS[SEAT_AGENT[who]]
    x, y = sp["pt"]
    for dx in (0.75, -0.75, 1.0, -1.0):
        if not blocked((x + dx, y), 0.04):
            spot(k, (x + dx, y), None, None, "talk", "Görkem · ajanlar"); break
    else: raise SystemExit("no talk spot for " + who)
for i, (x, y) in enumerate(L.WALK):
    if blocked((x, y)): raise SystemExit(f"walk:{i} blocked")
    spot(f"walk:{i}", (x, y), None, None, "walk", "corridor")
PETS = {"bots": [], "cats": []}
for b in L.BOTS:
    spot(f"bot:{b['id']}:dock", b["dock"], None, None, "bot", "")
    for i, p in enumerate(b["area"]):
        if blocked(p): raise SystemExit(f"bot spot {b['id']} {p} blocked")
        spot(f"bot:{b['id']}:{i}", p, None, None, "bot", "")
    PETS["bots"].append({"id": b["id"], "name": b["name"], "led": b["led"]})
for c in L.CATS:
    for k in c["spots"]: assert k in SPOTS, k
    PETS["cats"].append({k: c[k] for k in ("id", "name", "color", "dark", "belly", "home", "spots", "desks")})

# ---------------------------------------------------------------- characters
SKINS = ["#f3d6bd", "#e8c29d", "#d9a882", "#c48f66", "#a5714c", "#7d5236", "#edc7a3", "#f0d2b4"]
HAIRS = ["#1c1c1c", "#2b1d14", "#3a2a1e", "#5a3a22", "#8a5a2b", "#c9a15a", "#2a1a3a", "#43232f", "#6b6b78", "#b24a3a"]
STYLES = ["short", "long", "bun", "curly", "cap", "short", "long", "curly"]
ACCS = ["none", "none", "glasses", "phones", "none", "glasses"]
rnd = random.Random(42)
LOOK = {}
for r in ROSTER:
    LOOK[r[0]] = {"skin": rnd.choice(SKINS), "hair": rnd.choice(HAIRS), "style": rnd.choice(STYLES), "acc": rnd.choice(ACCS)}
LOOK["gorkem"] = {"skin": "#e8c29d", "hair": "#2b1d14", "style": "short", "acc": "none"}
LOOK["yaver"] = {"skin": "#f0d2b4", "hair": "#2a2140", "style": "bun", "acc": "phones"}

# ---------------------------------------------------------------- output
bigl = [[round(v, 3) for v in fp] + [it.z()] for fp, it in BIG]
for o in OBST:
    if max(o[2] - o[0], o[3] - o[1]) < 0.9: continue
    if any(o[0] - 0.05 <= it.cx <= o[2] + 0.05 and o[1] - 0.05 <= it.cy <= o[3] + 0.05 for _, it in BIG): continue
    cand = [it for it in ITEMS if o[0] - 0.05 <= it.cx <= o[2] + 0.05 and o[1] - 0.05 <= it.cy <= o[3] + 0.05]
    if cand:
        it = max(cand, key=lambda i: i.z()); bigl.append(o + [it.z()])
out = {
    "map": [W, D], "zones": ZONES, "stage": [STAGE_W, STAGE_H], "origin": [OX, OY], "pets": PETS,
    "floor": f'<svg width="{STAGE_W}" height="{STAGE_H}" viewBox="0 0 {STAGE_W} {STAGE_H}" style="left:0;top:0;z-index:0">'
             + "<defs>" + "".join(f'<g id="{k}">{v}</g>' for v, k in DEFS.items()) + "</defs>" + "".join(WALLART) + "".join(FLOOR) + "</svg>",
    "items": [it.svg() for it in sorted(ITEMS, key=lambda i: i.z())],
    "obst": OBST, "big": bigl, "spots": SPOTS, "roster": ROSTER, "home": SEAT_AGENT, "look": LOOK, "windows": WINDOWS,
}
(HERE / "out").mkdir(exist_ok=True)
(HERE / "out" / "campus.json").write_text(json.dumps(out), encoding="utf8")
print("items", len(ITEMS), "obst", len(OBST), "spots", len(SPOTS), "homes", len(SEAT_AGENT), "of", len(ROSTER), "big", len(bigl))
missing = [r[0] for r in ROSTER if r[0] not in SEAT_AGENT]
assert not missing, missing
assert all(k in SPOTS for k in SEAT_AGENT.values())
print("bytes", sum(len(s) for s in out["items"]) + len(out["floor"]))
