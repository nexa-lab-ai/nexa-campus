# NEXA Campus — scene generator (isometric 2.5D, ~44x32 tiles, 40 agents).
# Produces: static floor SVG, depth-sorted furniture items, walkable obstacles, spots and agent roster.
import json, math, random
random.seed(7)

TW, TH = 32, 16
LX = random.Random(2026)  # extra details; keeps the seed-7 layout of the original scene stable
W, D = 56, 32
OX, OY = 1100, 170
STAGE_W, STAGE_H = 2970, 1610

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
    for x1, x2 in [(0.8, 4.0), (5.3, 8.6), (11.0, 15.0), (16.0, 20.0), (34.2, 38.0), (39.0, 43.2), (45.2, 49.8), (50.8, 55.4)]:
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

def wall_sign_right(x1, x2, h1, h2, text, color, size=11):
    WALLART.append(plane_y(x1, x2, 0, h1, h2, "#0c1024", f' stroke="{color}" stroke-width="1.6" class="yhq-neon"'))
    X, Y = P(x1 + 0.25, 0, (h1 + h2) / 2 - size * 0.38)
    tl = (x2 - x1 - 0.5) * 32
    WALLART.append(f'<text transform="matrix(1,0.5,0,1,{X:.1f},{Y:.1f})" font-family="Space Grotesk, Inter, sans-serif" font-size="{size}" font-weight="700" fill="{color}" textLength="{tl:.1f}" lengthAdjust="spacingAndGlyphs" class="yhq-neon">{text}</text>')
def wall_sign_left(y1, y2, h1, h2, text, color, size=11):  # y1 front, y2 back
    WALLART.append(plane_x(0, y1, y2, h1, h2, "#0c1024", f' stroke="{color}" stroke-width="1.6" class="yhq-neon"'))
    X, Y = P(0, y1 - 0.25, (h1 + h2) / 2 - size * 0.38)
    tl = (y1 - y2 - 0.5) * 32
    WALLART.append(f'<text transform="matrix(1,-0.5,0,1,{X:.1f},{Y:.1f})" font-family="Space Grotesk, Inter, sans-serif" font-size="{size}" font-weight="700" fill="{color}" textLength="{tl:.1f}" lengthAdjust="spacingAndGlyphs" class="yhq-neon">{text}</text>')
def stand_sign(x1, x2, y, text, color, h1=34, h2=48, size=9):
    with Item((x1 + x2) / 2, y, bias=-2) as it:
        for xx in (x1 + 0.15, x2 - 0.15):
            it.add(line(P(xx, y, 0), P(xx, y, h1), "#4a5070", 2))
        it.add(plane_y(x1, x2, y, h1, h2, "#0c1024", f' stroke="{color}" stroke-width="1.4" class="yhq-neon"'))
        X, Y = P(x1 + 0.2, y, (h1 + h2) / 2 - size * 0.38)
        it.add(f'<text transform="matrix(1,0.5,0,1,{X:.1f},{Y:.1f})" font-family="Space Grotesk, Inter, sans-serif" font-size="{size}" font-weight="700" fill="{color}" textLength="{(x2-x1-0.4)*32:.1f}" lengthAdjust="spacingAndGlyphs" class="yhq-neon">{text}</text>')
    obst(x1 + 0.1, y - 0.05, x2 - 0.1, y + 0.05)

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

# ---------------------------------------------------------------- bench desks
SEAT_AGENT = {}
def bench_cluster(x0, y0, cols, rowA, rowB, zone, empty_label=False):
    """rowA: list (len cols) of (agent_id|None, setup); persons face +y. rowB face -y."""
    DW, DD = 1.4, 0.7
    for i in range(cols):
        xx = x0 + i * 1.45
        a_id, sa = rowA[i] if i < len(rowA) else (None, "empty")
        b_id, sb = rowB[i] if i < len(rowB) else (None, "empty")
        # chairs row A (back behind person)
        with Item(xx + 0.7, y0 - 0.69, bias=-4) as it:
            it.add(office_chair(xx + 0.48, y0 - 0.9, "minus")[0])
        obst(xx + 0.48, y0 - 0.9, xx + 0.92, y0 - 0.48)
        # desk A (persons at -y; monitors on far side; near items first)
        with Item(xx + 0.7, y0 + 0.35) as it:
            it.add(box(xx, y0, DW, DD, 22, "#8b7356", "#5e4c39", "#4e3f30", stroke="#3d3126"))
            it.add(desk_items(xx, y0, sa, False, a_id))
        # divider
        with Item(xx + 0.7, y0 + DD, bias=1) as it:
            it.add(box(xx, y0 + DD - 0.03, DW, 0.03, 9, "#3a4166", "#2e3454", "#272c48", z0=22))
        with Item(xx + 0.7, y0 + DD + 0.35, bias=2) as it:
            it.add(box(xx, y0 + DD, DW, DD, 22, "#8b7356", "#5e4c39", "#4e3f30", stroke="#3d3126"))
            it.add(desk_items(xx, y0 + DD, sb, True, b_id, f"seat:{zone}:B{i}"))
        obst(xx, y0, xx + DW, y0 + 2 * DD)
        # chairs row B
        with Item(xx + 0.7, y0 + 2.0, bias=-6) as it: it.add(office_chair(xx + 0.48, y0 + 2.0, "plus")[0])
        with Item(xx + 0.7, y0 + 2.45, bias=8) as it: it.add(office_chair(xx + 0.48, y0 + 2.0, "plus")[1])
        obst(xx + 0.48, y0 + 2.0, xx + 0.92, y0 + 2.42)
        ka, kb = f"seat:{zone}:A{i}", f"seat:{zone}:B{i}"
        spot(ka, (xx + 0.7, y0 - 0.69), (xx + 0.7, y0 - 1.25), {"elev": 14, "back": False}, "desk", zone)
        spot(kb, (xx + 0.7, y0 + 2.21), (xx + 0.7, y0 + 2.68), {"elev": 14, "back": True}, "desk", zone)
        if a_id: SEAT_AGENT[a_id] = ka
        if b_id: SEAT_AGENT[b_id] = kb

ACC = {}
def desk_items(x, y, setup, front, pid, seat=None):
    z = 22; scr = ACC.get(pid, "#3a4166"); far, near = [], []
    my = y + 0.7 - 0.16 if not front else y + 0.08
    if setup in ("triple", "dual", "single"):
        offs = {"triple": [(0.08, 0.4), (0.5, 0.4), (0.92, 0.4)], "dual": [(0.2, 0.46), (0.68, 0.46)], "single": [(0.45, 0.5)]}[setup]
        for k, (ox, w) in enumerate(offs):
            far.append(monitor(x + ox, my, z, w, front, scr, "chart" if (setup == "triple" and k == 1) else "code", seat))
        ky = y + 0.4 if front else y + 0.14
        near.append(keyboard(x + 0.42, ky, z))
    elif setup == "paper":
        near.append(papers(x + 0.3, y + 0.15, z))
    if setup != "empty" and pid:
        near.append(cup_svg(x + 0.2, y + (0.48 if front else 0.12), z, random.choice(["#f4f1ea", "#e8b04a", "#4cbcff", "#ff7eb0"])))
        if random.random() < 0.35: near.append(books_stack(x + 1.05, y + (0.4 if front else 0.08), z))
        near.append(desk_lamp(x + 1.28, y + (0.5 if front else 0.2), z, -1))
    return "".join(near + far) if not front else "".join(far + near)

# ---------------------------------------------------------------- rooms & zones
def exec_office(x1, y1, x2, y2, owner, color, door, right_door=None):
    floor_zone(x1, y1, x2, y2, "#2a2440", "planks", "#332b4d")
    rug(x1 + 0.6, y1 + 1.2, x2 - x1 - 1.4, 2.6, "#3a2f5a", "#4d3f78")
    # bookshelf on wall side
    with Item(x1 + 0.2, y1 + 1.4) as it:
        it.add(box(x1 + 0.05, y1 + 0.5, 0.35, 1.8, 74, "#5e4c39", "#4e3f30", "#43362a"))
        for hh in [16, 34, 52]:
            for k, col in enumerate(["#b24a3a", "#3a6ab2", "#e3c25a", "#86e886", "#d29bff", "#ff9f6b", "#4fe0c8"]):
                it.add(box(x1 + 0.41, y1 + 0.55 + k * 0.24, 0.02, 0.18, 14, col, col, col, z0=hh))
    obst(x1 + 0.05, y1 + 0.5, x1 + 0.4, y1 + 2.3)
    # exec desk (owner faces +y)
    dx, dy = x1 + 1.0, y1 + 2.0
    with Item(dx + 0.7, dy - 0.6, bias=-4) as it: it.add(office_chair(dx + 0.55, dy - 0.82, "minus", "#3a2f5a")[0])
    obst(dx + 0.55, dy - 0.82, dx + 0.99, dy - 0.4)
    with Item(dx + 0.8, dy + 0.4) as it:
        it.add(box(dx, dy, 1.6, 0.8, 24, "#6b4f3a", "#4a3628", "#3d2c20", stroke="#2e2118"))
        it.add(cup_svg(dx + 1.35, dy + 0.15, 24))
        it.add(flat(dx + 0.15, dy + 0.12, 0.3, 0.22, 24.5, "#f4f4f6"))
        it.add(desk_lamp(dx + 0.1, dy + 0.55, 24))
        for ox in (0.15, 0.62, 1.09):
            it.add(monitor(dx + ox, dy + 0.62, 24, 0.44, False, color))
    obst(dx, dy, dx + 1.6, dy + 0.8)
    spot(f"seat:{owner}", (dx + 0.77, dy - 0.6), (dx + 0.77 + 1.2, dy - 0.6), {"elev": 14, "back": False}, "desk", owner)
    SEAT_AGENT[owner] = f"seat:{owner}"
    # sofa + table + plant + lamp
    sx, sy = x1 + 0.5, y2 - 1.6
    chunked(sx, sy, 2.4, 0.15, 0, lambda a, b: box(a, sy, b - a, 0.15, 30, "#4a3f7a", "#3a3166", "#322a58"), cw=0.4)
    chunked(sx, sy, 2.4, 0.6, -3, lambda a, b: box(a, sy + 0.15, b - a, 0.45, 12, "#55498a", "#3a3166", "#322a58"), cw=0.4)
    obst(sx, sy, sx + 2.4, sy + 0.6)
    spot(f"sofa:{owner}:0", (sx + 0.6, sy + 0.32), (sx + 0.6, sy - 0.35), {"elev": 12, "back": False}, "lounge", owner)
    plant(x2 - 0.7, y1 + 0.5, True, 2)
    floor_lamp(x2 - 0.5, y2 - 0.6)
    # glass walls
    glass_x(x2, y1, y2, color, doors=[right_door] if right_door else [])
    glass_y(y2, x1, x2, color, doors=[door])

def boardroom(x1, y1, x2, y2):
    floor_zone(x1, y1, x2, y2, "#262043", "grid", "#2d2650", 1.0)
    rug(x1 + 1.2, y1 + 2.0, x2 - x1 - 2.4, 4.0, "#33295a", "#4a3f86")
    WALLART.append(plane_x(0, y1 + 1.2, y2 - 1.2, 40, 104, "#e9ecf6", ' stroke="#9aa1b8" stroke-width="2"'))
    for i, (yy, hh, col) in enumerate([(y1 + 2.0, 24, "#4cbcff"), (y1 + 2.6, 38, "#9d8cff"), (y1 + 3.2, 30, "#ffb547"), (y1 + 3.8, 48, "#4fe0c8"), (y1 + 4.4, 34, "#ff7eb0")]):
        WALLART.append(plane_x(0, yy, yy + 0.35, 50, 50 + hh, col, ' class="yhq-bar"'))
    WALLART.append(plane_x(0, y1 + 1.6, y2 - 1.6, 92, 98, "#20253a"))
    tx, ty, tw, td = x1 + 1.6, y1 + 2.6, x2 - x1 - 3.2, 2.0
    seats = []
    for k in range(5):
        cx = tx + 0.4 + k * (tw - 0.8) / 4
        with Item(cx, ty - 0.5, bias=-4) as it: it.add(office_chair(cx - 0.22, ty - 0.72, "minus")[0])
        obst(cx - 0.22, ty - 0.72, cx + 0.22, ty - 0.3)
        spot(f"meet:board:a{k}", (cx, ty - 0.51), (cx, ty - 1.05), {"elev": 14, "back": False}, "meeting", "board")
        with Item(cx, ty + td + 0.3, bias=-6) as it: it.add(office_chair(cx - 0.22, ty + td + 0.3, "plus")[0])
        with Item(cx, ty + td + 0.75, bias=8) as it: it.add(office_chair(cx - 0.22, ty + td + 0.3, "plus")[1])
        obst(cx - 0.22, ty + td + 0.3, cx + 0.22, ty + td + 0.72)
        spot(f"meet:board:b{k}", (cx, ty + td + 0.51), (cx, ty + td + 1.05), {"elev": 14, "back": True}, "meeting", "board")
    deco = [(tx + 0.5, lambda: box(tx + 0.4, ty + 0.8, 0.35, 0.3, 6, "#e8ebf2", "#c3c8d3", "#aeb3c0", z0=20))]
    for k in range(4):
        deco.append((tx + 1.1 + k, (lambda k=k: flat(tx + 1.0 + k * 1.0, ty + 0.2, 0.3, 0.38, 20.5, "#ffffff"))))
        deco.append((tx + 1.5 + k, (lambda k=k: cup_svg(tx + 1.5 + k * 1.0, ty + 1.6, 20))))
    chunked(tx, ty, tw, td, 0, lambda a, b: box(a, ty, b - a, td, 20, "#d8d0c0", "#8b7f6c", "#7a6f5e"), deco)
    obst(tx, ty, tx + tw, ty + td)
    plant(x2 - 0.6, y1 + 0.3, True, 1); plant(x2 - 0.6, y2 - 0.7, True, 0)
    glass_x(x2, y1, y2, "#a99cff", doors=[(y1 + 3.0, y1 + 4.2)])
    glass_y(y1, x1, x2, "#a99cff")
    glass_y(y2, x1, x2, "#a99cff")

def cafe(x1, y1, x2, y2):
    floor_zone(x1, y1, x2, y2, "#2a2f45", "checker", "#30364f", 0.5)
    # counter along wall
    WALLART.append(plane_y(x1 + 0.4, x2 - 3.0, 0, 62, 96, "#3a3f55"))
    xx = x1 + 0.4
    while xx < x2 - 3.2:
        WALLART.append(plane_y(xx + 0.04, xx + 0.76, 0, 64, 94, "#454b63")); xx += 0.8
    with Item((x1 + x2 - 3.0) / 2, 0.35) as it:
        it.add(box(x1 + 0.4, 0, x2 - x1 - 3.4, 0.7, 30, "#cfd3dc", "#3a3f55", "#30344a"))
        ex = x1 + 0.7
        it.add(box(ex, 0.08, 0.7, 0.5, 24, "#2b2b30", "#3a3a42", "#26262c", z0=30))
        X, Y = P(ex + 0.35, 0.58, 42); it.add(f'<circle class="yhq-led" cx="{X+9:.1f}" cy="{Y-8:.1f}" r="2" fill="#e05050"></circle>')
        for mx in (ex + 0.35, ex + 1.25):  # steam over both machines
            X, Y = P(mx, 0.33, 56)
            it.add(f'<path class="c-steam" d="M{X-3:.1f} {Y:.1f} q3 -5 0 -10 q-3 -5 0 -10 M{X+3:.1f} {Y-2:.1f} q3 -5 0 -10 q-3 -5 0 -8" stroke="#ffffff" stroke-width="1.6" fill="none" stroke-linecap="round"></path>')
        it.add(box(ex + 0.9, 0.08, 0.7, 0.5, 24, "#2b2b30", "#3a3a42", "#26262c", z0=30))
        it.add(box(ex + 1.8, 0.12, 0.4, 0.4, 28, "#c8ccd6", "#a9aebb", "#959aa8", z0=30))
        for k, c in enumerate(["#f4f1ea", "#e8b04a", "#4cbcff", "#ff7eb0", "#86e886"]):
            it.add(cup_svg(ex + 2.6 + k * 0.2, 0.4, 30, c))
        it.add(flat(ex + 3.8, 0.12, 0.7, 0.42, 30.5, "#9aa1b0"))
        cocoa = ""
        for mx in (ex + 6.3, ex + 6.6):
            X, Y = P(mx, 0.35, 30)
            cocoa += (f'<rect x="{X-3:.1f}" y="{Y-7:.1f}" width="6" height="7" rx="1.4" fill="#8a4f2e"></rect>'
                      f'<ellipse cx="{X:.1f}" cy="{Y-7.5:.1f}" rx="3.4" ry="1.8" fill="#fff4e6"></ellipse>'
                      f'<circle cx="{X+1:.1f}" cy="{Y-8.6:.1f}" r="1" fill="#ffd7e6"></circle>')
        it.add('<g class="c-xmas">' + cocoa + '</g>')
        # pastry display
        it.add(box(ex + 4.8, 0.1, 1.2, 0.5, 14, "#c9d2ff", "#7a8bc0", "#6a7ab0", z0=30))
        for k, c in enumerate(["#e3a35a", "#c86f4a", "#f0d27a", "#e3a35a"]):
            X, Y = P(ex + 4.95 + k * 0.27, 0.35, 36)
            it.add(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="4" ry="2.4" fill="{c}"></ellipse>')
    obst(x1 + 0.4, 0, x2 - 3.0, 0.7)
    # fridges + dispenser + snack wall
    fx = x2 - 2.9
    with Item(fx + 0.4, 0.4) as it:
        it.add(box(fx, 0, 0.8, 0.75, 100, "#d9dde6", "#c3c8d3", "#aeb3c0"))
        it.add(line(P(fx, 0.75, 62), P(fx + 0.8, 0.75, 62), "#9aa0ad", 1.5))
    with Item(fx + 1.3, 0.4) as it:
        it.add(box(fx + 0.9, 0, 0.8, 0.75, 100, "#1c2a44", "#16243d", "#13203a"))
        a, b, c, d = P(fx + 0.95, 0.75, 6), P(fx + 1.65, 0.75, 6), P(fx + 1.65, 0.75, 94), P(fx + 0.95, 0.75, 94)
        it.add(poly([a, b, c, d], "#1e3a5f", ' stroke="#7fd0e0" stroke-width="1.2" fill-opacity="0.8"'))
        for r in range(5):
            for k in range(4):
                X, Y = P(fx + 1.05 + k * 0.15, 0.72, 12 + r * 17)
                it.add(f'<rect x="{X-1.8:.1f}" y="{Y-7:.1f}" width="3.6" height="7" rx="1" fill="{random.choice(["#e05050", "#4cbcff", "#86e886", "#ffb547", "#d29bff"])}"></rect>')
    with Item(fx + 2.1, 0.3) as it:
        it.add(box(fx + 1.9, 0.1, 0.42, 0.42, 50, "#e8ebf2", "#cfd4de", "#b9bfcb"))
        X, Y = P(fx + 2.11, 0.31, 50)
        it.add(f'<rect x="{X-7:.1f}" y="{Y-24:.1f}" width="14" height="24" rx="5" fill="#7cc4ff" fill-opacity="0.75"></rect><ellipse cx="{X:.1f}" cy="{Y-24:.1f}" rx="7" ry="2.5" fill="#a9daff"></ellipse>')
    obst(fx, 0, fx + 2.4, 0.8)
    for k, xx in enumerate([x1 + 1.0, x1 + 3.0, x1 + 5.0, x1 + 7.0]):
        spot(f"coffee:counter{k}", (xx, 1.1), None, None, "coffee", "cafe")
    # round tables with stools
    for ti, (cx, cy) in enumerate([(x1 + 1.8, 3.4), (x1 + 4.6, 3.4), (x1 + 7.4, 3.4), (x1 + 1.8, 6.0), (x1 + 4.6, 6.0), (x1 + 7.4, 6.0)]):
        with Item(cx, cy) as it:
            it.add(line(P(cx, cy, 0), P(cx, cy, 26), "#2a2c34", 3))
            X, Y = P(cx, cy, 26)
            it.add(f'<ellipse cx="{X:.1f}" cy="{Y+2:.1f}" rx="18" ry="9" fill="#4e3f30"></ellipse><ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="18" ry="9" fill="#a88a66"></ellipse>')
            if random.random() < 0.7: it.add(cup_svg(cx + 0.1, cy - 0.05, 26, random.choice(["#f4f1ea", "#e8b04a"])))
            if random.random() < 0.4: it.add(f'<rect x="{X-12:.1f}" y="{Y-4:.1f}" width="9" height="5" rx="1" fill="#c9cfda"></rect>')
        obst(cx - 0.32, cy - 0.32, cx + 0.32, cy + 0.32)
        for si, (ox, oy, back) in enumerate([(-0.62, 0, False), (0.62, 0, False), (0, 0.62, True)]):
            sx, sy = cx + ox, cy + oy
            with Item(sx, sy, bias=-6) as it:
                it.add(line(P(sx, sy, 0), P(sx, sy, 13), "#2a2c34", 2))
                X, Y = P(sx, sy, 14); it.add(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="7" ry="3.5" fill="#e07a5f"></ellipse>')
            obst(sx - 0.16, sy - 0.16, sx + 0.16, sy + 0.16)
            spot(f"coffee:t{ti}s{si}", (sx, sy), (sx, sy + 0.45 if not back else sy + 0.5), {"elev": 14, "back": back}, "coffee", "cafe")
    # barista island
    bx = x2 - 2.6
    with Item(bx + 0.8, 4.2) as it:
        it.add(box(bx, 3.0, 1.6, 2.4, 34, "#2b2d36", "#3a3f55", "#30344a"))
        it.add(flat(bx, 3.0, 1.6, 2.4, 34.2, "#cfd3dc"))
        for k in range(3): it.add(cup_svg(bx + 0.4 + k * 0.35, 3.6 + k * 0.4, 34, random.choice(["#f4f1ea", "#e8b04a", "#4cbcff"])))
    obst(bx, 3.0, bx + 1.6, 5.4)
    spot("coffee:island0", (bx - 0.4, 3.8), None, None, "coffee", "cafe"); spot("coffee:island1", (bx - 0.4, 4.8), None, None, "coffee", "cafe")
    wall_sign_right(x1 + 1.5, x1 + 5.5, 104, 124, "CAFE · BAR", "#e0b07a", 13)
    bx1, bx2 = x1 + 6.0, x1 + 8.1  # winter menu board (c-xmas)
    o = plane_y(bx1, bx2, 0, 100, 128, "#1d2a26", ' stroke="#8a6a44" stroke-width="2"')
    X, Y = P(bx1 + 0.2, 0, 118)
    o += f'<text transform="matrix(1,0.5,0,1,{X:.1f},{Y:.1f})" font-family="Space Grotesk, Inter, sans-serif" font-size="7.5" font-weight="700" fill="#f4f1ea" textLength="{(bx2-bx1-0.4)*32:.1f}" lengthAdjust="spacingAndGlyphs">SICAK ÇİKOLATA</text>'
    X, Y = P(bx1 + 0.2, 0, 108)
    o += f'<text transform="matrix(1,0.5,0,1,{X:.1f},{Y:.1f})" font-family="Inter, sans-serif" font-size="6" fill="#ffd166" textLength="{(bx2-bx1-0.9)*32:.1f}" lengthAdjust="spacingAndGlyphs">marshmallow · tarçın</text>'
    WALLART.append('<g class="c-xmas">' + o + '</g>')

def studio(x1, y1, x2, y2):
    floor_zone(x1, y1, x2, y2, "#1c1a28", "grid", "#24213a", 0.5)
    rug(x1 + 2.6, y1 + 1.8, 4.2, 3.6, "#3a1f3a", "#5a2f5a")
    # podcast table
    cx, cy = x1 + 4.7, y1 + 3.6
    with Item(cx, cy) as it:
        it.add(line(P(cx, cy, 0), P(cx, cy, 24), "#2a2c34", 4))
        X, Y = P(cx, cy, 24)
        it.add(f'<ellipse cx="{X:.1f}" cy="{Y+3:.1f}" rx="44" ry="22" fill="#1a1a22"></ellipse><ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="44" ry="22" fill="#2c2c38"></ellipse>')
        for ang in (200, 320, 80):
            r = math.radians(ang); mx, my = X + 30 * math.cos(r), Y + 14 * math.sin(r)
            it.add(line((mx, my), (mx + 2, my - 16), "#9aa1b0", 1.5))
            it.add(f'<rect x="{mx-3:.1f}" y="{my-26:.1f}" width="6" height="11" rx="3" fill="#1a1a22" stroke="#9aa1b0" stroke-width="1"></rect>')
        it.add(f'<rect x="{X-8:.1f}" y="{Y-6:.1f}" width="16" height="6" rx="1" fill="#0c0e16"></rect><rect class="yhq-led" x="{X-6:.1f}" y="{Y-5:.1f}" width="3" height="2" fill="#4fe0c8"></rect>')
    obst(cx - 0.9, cy - 0.9, cx + 0.9, cy + 0.9)
    for k, (ox, oy, back) in enumerate([(-1.25, -0.2, False), (0.3, -1.25, False), (0.6, 1.2, True)]):
        sx, sy = cx + ox, cy + oy
        with Item(sx, sy, bias=-5) as it: it.add(office_chair(sx - 0.22, sy - 0.21, "minus" if not back else "plus", "#3a1f3a")[0])
        obst(sx - 0.22, sy - 0.21, sx + 0.22, sy + 0.21)
        spot(f"studio:pod{k}", (sx, sy), (sx + (-0.5 if ox < 0 else 0.5), sy + (0.5 if back else -0.5)), {"elev": 14, "back": back}, "studio", "studio")
    # ring light + camera
    rx, ry = x1 + 2.0, y1 + 1.2
    with Item(rx, ry) as it:
        it.add(line(P(rx, ry, 0), P(rx, ry, 60), "#2a2c34", 2))
        X, Y = P(rx, ry, 70)
        it.add(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="12" fill="none" stroke="#fff6dc" stroke-width="4" class="yhq-ring"></circle>')
    obst(rx - 0.15, ry - 0.15, rx + 0.15, ry + 0.15)
    kx, ky = x1 + 6.8, y1 + 1.4
    with Item(kx, ky) as it:
        for a in (0, 120, 240):
            r = math.radians(a); it.add(line(P(kx, ky, 40), P(kx + 0.3 * math.cos(r), ky + 0.3 * math.sin(r), 0), "#2a2c34", 1.6))
        it.add(box(kx - 0.2, ky - 0.12, 0.4, 0.25, 12, "#1a1a22", "#2a2a34", "#202028", z0=40))
        X, Y = P(kx, ky + 0.13, 46); it.add(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="3" fill="#4cbcff"></circle><circle class="yhq-led" cx="{X+8:.1f}" cy="{Y-6:.1f}" r="1.6" fill="#e05050"></circle>')
    obst(kx - 0.3, ky - 0.3, kx + 0.3, ky + 0.3)
    # green screen backdrop
    with Item(x1 + 8.3, y1 + 2.6, bias=-2) as it:
        it.add(plane_x(x1 + 8.6, y1 + 1.0, y1 + 4.4, 0, 84, "#2fbf5a"))
        it.add(line(P(x1 + 8.6, y1 + 1.0, 84), P(x1 + 8.6, y1 + 4.4, 84), "#2a2c34", 3))
    obst(x1 + 8.5, y1 + 1.0, x1 + 8.7, y1 + 4.4)
    # editing desks (facing -y, persons in front)
    for k in range(2):
        ex = x1 + 1.0 + k * 1.6
        with Item(ex + 0.7, y2 - 2.05) as it:
            it.add(box(ex, y2 - 2.4, 1.4, 0.7, 22, "#2c2c38", "#1f1f28", "#191920"))
            it.add(desk_items(ex, y2 - 2.4, "dual", True, "studio"))
        obst(ex, y2 - 2.4, ex + 1.4, y2 - 1.7)
        with Item(ex + 0.7, y2 - 1.4, bias=-6) as it: it.add(office_chair(ex + 0.48, y2 - 1.4, "plus")[0])
        with Item(ex + 0.7, y2 - 0.95, bias=8) as it: it.add(office_chair(ex + 0.48, y2 - 1.4, "plus")[1])
        obst(ex + 0.48, y2 - 1.4, ex + 0.92, y2 - 0.98)
        spot(f"studio:edit{k}", (ex + 0.52, y2 - 1.19), (ex + 0.52, y2 - 0.6), {"elev": 14, "back": True}, "studio", "studio")
    stand_sign(x2 - 3.4, x2 - 1.2, y1 + 0.6, "● ON AIR", "#ff5a6e", 50, 64, 11)
    glass_x(x1, y1, y2, "#ff5a6e", doors=[(y1 + 5.4, y1 + 6.6)])
    glass_x(x2, y1, y2, "#ff5a6e")
    glass_y(y1, x1, x2, "#ff5a6e")
    glass_y(y2, x1, x2, "#ff5a6e", doors=[(x1 + 4.0, x1 + 5.2)])

def war_room(x1, y1, x2, y2):
    floor_zone(x1, y1, x2, y2, "#1a2238", "grid", "#202a46", 1.0)
    # LED wall
    lx1, lx2, ly = x1 + 0.6, x2 - 0.6, y1 + 0.5
    with Item((lx1 + lx2) / 2, ly, bias=-2) as it:
        it.add(box(lx1, ly, lx2 - lx1, 0.18, 96, "#10131f", "#0c0e16", "#0a0b12"))
        panels = int((lx2 - lx1) / 1.15)
        for p in range(panels):
            px = lx1 + 0.08 + p * 1.15
            it.add(plane_y(px, px + 1.05, ly + 0.181, 8, 90, "#0d1a33", ' stroke="#1d2b4d" stroke-width="1"'))
            kind = p % 4
            if kind == 0:
                for b in range(6):
                    bh = 10 + ((p * 7 + b * 13) % 40)
                    bxx = px + 0.1 + b * 0.15
                    it.add(plane_y(bxx, bxx + 0.1, ly + 0.182, 16, 16 + bh, ["#4cbcff", "#9d8cff", "#4fe0c8"][b % 3], ' class="yhq-bar"'))
            elif kind == 1:
                ptsl = [P(px + 0.08 + k * 0.12, ly + 0.182, 30 + 20 * math.sin(k * 0.9 + p) + k * 3) for k in range(8)]
                it.add(f'<polyline points="{pts(ptsl)}" fill="none" stroke="#ffb547" stroke-width="2" class="yhq-bar"></polyline>')
            elif kind == 2:
                X, Y = P(px + 0.52, ly + 0.182, 50)
                it.add(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="13" fill="none" stroke="#2d3b63" stroke-width="5"></circle><circle cx="{X:.1f}" cy="{Y:.1f}" r="13" fill="none" stroke="#ff7eb0" stroke-width="5" stroke-dasharray="52 82" class="yhq-bar"></circle>')
            else:
                for r in range(5):
                    a = P(px + 0.1, ly + 0.182, 76 - r * 12); b = P(px + 0.1 + 0.3 + (r * 37 % 5) * 0.1, ly + 0.182, 76 - r * 12)
                    it.add(line(a, b, "#86e886" if r % 2 else "#c9d2ff", 2.5, ' class="yhq-bar"'))
        X, Y = P(lx1 + 0.2, ly + 0.182, 100)
        it.add(f'<text transform="matrix(1,0.5,0,1,{X:.1f},{Y:.1f})" font-family="Space Grotesk, Inter, sans-serif" font-size="11" font-weight="700" fill="#4cbcff" class="yhq-neon">LIVE · NEXA OPS</text>')
    obst(lx1, ly, lx2, ly + 0.2)
    # standing desks
    for k in range(4):
        sx = x1 + 1.0 + k * 2.4
        with Item(sx + 0.6, y1 + 3.3) as it:
            it.add(box(sx, y1 + 3.0, 1.2, 0.6, 36, "#cfd3dc", "#3a3f55", "#30344a"))
            it.add(monitor(sx + 0.35, y1 + 3.1, 36, 0.5, False, "#4cbcff"))
        obst(sx, y1 + 3.0, sx + 1.2, y1 + 3.6)
        spot(f"war:stand{k}", (sx + 0.6, y1 + 2.55), None, None, "war", "war")
    # beanbags in front of the wall
    for k in range(3):
        bx, by = x1 + 2.0 + k * 3.0, y1 + 6.0
        with Item(bx, by, bias=-5) as it:
            X, Y = P(bx, by, 6)
            it.add(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="20" ry="11" fill="{["#ff7eb0", "#4cbcff", "#ffb547"][k]}"></ellipse><ellipse cx="{X:.1f}" cy="{Y-5:.1f}" rx="14" ry="7" fill="#ffffff" opacity="0.12"></ellipse>')
        obst(bx - 0.3, by - 0.2, bx + 0.3, by + 0.2)
        spot(f"war:bean{k}", (bx, by), (bx, by + 0.65), {"elev": 6, "back": True}, "war", "war")
    stand_sign(x1 + 3.0, x1 + 6.4, y2 - 0.3, "WAR ROOM", "#4cbcff")

def research_lab(x1, y1, x2, y2, left_door=True):
    floor_zone(x1, y1, x2, y2, "#1d2a36", "grid", "#25384a", 1.0)
    FLOOR.append(flat(x1 + 0.3, y1 + 2.3, x2 - x1 - 0.6, 0.08, 0.1, "#e3c25a"))
    # server racks
    for k in range(6):
        rx = x1 + 0.5 + k * 0.9
        with Item(rx + 0.35, y1 + 0.75) as it:
            it.add(box(rx, y1 + 0.4, 0.7, 0.7, 92, "#1b1e28", "#12141c", "#0e1016"))
            leds = {1: [], 2: [], 3: []}
            for r in range(14):
                hh = 8 + r * 6
                for c in range(4):
                    X, Y = P(rx + 0.1 + c * 0.14, y1 + 1.1, hh)
                    col = random.choice(["#4fe0c8", "#4cbcff", "#86e886", "#ffb547", "#4fe0c8"])
                    leds[random.randint(1, 3)].append(f'<rect x="{X:.1f}" y="{Y:.1f}" width="2.2" height="1.6" fill="{col}"></rect>')
            for k2, rects in leds.items():
                it.add(f'<g class="yhq-led{k2}">' + "".join(rects) + '</g>')
        obst(rx, y1 + 0.4, rx + 0.7, y1 + 1.1)
        spot(f"lab:rack{k}", (rx + 0.35, y1 + 1.75), None, None, "lab", "lab")
    # GPU rig
    gx, gy = x2 - 2.4, y1 + 0.5
    with Item(gx + 0.9, gy + 0.5) as it:
        it.add(box(gx, gy, 1.8, 1.0, 40, "#20232f", "#161822", "#12141c"))
        for k in range(4):
            X, Y = P(gx + 0.25 + k * 0.42, gy + 1.0, 20)
            it.add(f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="6" fill="#0c0e16" stroke="#9d8cff" stroke-width="1.5"></circle><circle class="yhq-led2" cx="{X:.1f}" cy="{Y:.1f}" r="2.5" fill="#9d8cff"></circle>')
        X, Y = P(gx + 0.2, gy + 1.0, 36)
        it.add(f'<text transform="matrix(1,0.5,0,1,{X:.1f},{Y:.1f})" font-family="Inter, sans-serif" font-size="6" font-weight="700" fill="#9d8cff">GPU × 8</text>')
    obst(gx, gy, gx + 1.8, gy + 1.0)
    # lab benches (2x2)
    bench_cluster(x1 + 1.2, y1 + 4.0, 3, [("tensor", "triple"), ("gradient", "dual"), ("sigma", "dual")], [("quark", "dual"), ("neuron", "triple"), (None, "single")], "lab")
    # whiteboard with equations
    wx, wy = x2 - 1.2, y1 + 3.5
    with Item(wx, wy + 1.0, bias=-2) as it:
        it.add(plane_x(wx, wy, wy + 2.2, 20, 74, "#eef0f6", ' stroke="#9aa1b8" stroke-width="2"'))
        for r, txt in enumerate(["∇L = ∂L/∂θ", "softmax(QKᵀ/√d)V", "Deney notları", "lr = 3e-4"]):
            X, Y = P(wx, wy + 2.0, 64 - r * 11)
            it.add(f'<text transform="matrix(1,-0.5,0,1,{X:.1f},{Y:.1f})" font-family="Inter, sans-serif" font-size="7" fill="{["#2a3a6a", "#b24a3a", "#2f8a4a", "#2a3a6a"][r]}">{txt}</text>')
        for xx in (wy + 0.2, wy + 2.0):
            it.add(line(P(wx, xx, 0), P(wx, xx, 20), "#4a5070", 2))
    obst(wx - 0.1, wy, wx + 0.1, wy + 2.2)
    # 3D printer
    with Item(x2 - 0.8, y2 - 1.6) as it:
        it.add(box(x2 - 1.3, y2 - 2.1, 0.9, 0.9, 40, "#2b2d36", "#1b1c23", "#141519"))
        it.add(plane_y(x2 - 1.25, x2 - 0.45, y2 - 1.2, 8, 36, "#3a4a6a", ' fill-opacity="0.6"'))
        X, Y = P(x2 - 0.85, y2 - 1.2, 16); it.add(f'<rect class="yhq-led" x="{X-4:.1f}" y="{Y-3:.1f}" width="8" height="4" fill="#ff9f6b"></rect>')
    obst(x2 - 1.3, y2 - 2.1, x2 - 0.4, y2 - 1.2)
    glass_x(x1, y1, y2, "#4fe0c8", doors=[(y1 + 5.6, y1 + 6.8)] if left_door else [])
    glass_y(y1, x1, x2, "#4fe0c8")
    glass_y(y2, x1, x2, "#4fe0c8", doors=[(x1 + 2.0, x1 + 3.2)])
    stand_sign(x1 + 4.0, x1 + 7.4, y2 + 0.45, "RESEARCH LAB", "#4fe0c8")

def library(x1, y1, x2, y2):
    floor_zone(x1, y1, x2, y2, "#2a2230", "planks", "#33283b")
    for k in range(4):
        yy = y1 + 0.6 + k * 2.4
        with Item(x1 + 0.25, yy + 1.0) as it:
            it.add(box(x1 + 0.05, yy, 0.38, 2.0, 96, "#5e4c39", "#4e3f30", "#43362a"))
            for hh in range(10, 90, 16):
                for b in range(8):
                    col = random.choice(["#b24a3a", "#3a6ab2", "#e3c25a", "#86e886", "#d29bff", "#ff9f6b", "#4fe0c8", "#e9ecf6"])
                    bh = random.randint(9, 13)
                    it.add(box(x1 + 0.44, yy + 0.05 + b * 0.24, 0.02, 0.18, bh, col, col, col, z0=hh))
        obst(x1 + 0.05, yy, x1 + 0.45, yy + 2.0)
    for k, (ax, ay) in enumerate([(x1 + 2.0, y1 + 2.0), (x1 + 2.0, y1 + 4.4), (x1 + 2.0, y1 + 6.8)]):
        with Item(ax, ay - 0.15, bias=-1) as it: it.add(box(ax - 0.3, ay - 0.35, 0.6, 0.15, 30, "#7a5a8a", "#5e4470", "#503a60"))
        with Item(ax, ay + 0.05, bias=-5) as it: it.add(box(ax - 0.3, ay - 0.3, 0.6, 0.6, 13, "#8a6a9a", "#5e4470", "#503a60"))
        obst(ax - 0.3, ay - 0.35, ax + 0.3, ay + 0.3)
        spot(f"lib:chair{k}", (ax, ay), (ax + 0.65, ay), {"elev": 13, "back": False}, "lounge", "library")
        floor_lamp(ax + 0.7, ay - 0.5)
    # phone booths
    for k in range(3):
        bx, by = x2 - 2.0, y1 + 0.8 + k * 2.6
        with Item(bx + 0.6, by + 0.6, bias=2) as it:
            it.add(box(bx, by, 1.2, 1.2, 80, "#c9d2ff", "#7a8bc0", "#6a7ab0", z0=0).replace('fill="#7a8bc0"', 'fill="#7a8bc0" fill-opacity="0.25"').replace('fill="#6a7ab0"', 'fill="#6a7ab0" fill-opacity="0.35"').replace('fill="#c9d2ff"', 'fill="#2a3157"'))
            X, Y = P(bx + 0.6, by + 1.2, 62)
            it.add(f'<text x="{X-9:.1f}" y="{Y:.1f}" font-family="Inter, sans-serif" font-size="6" font-weight="700" fill="#c9d2ff">PHONE</text>')
        obst(bx, by, bx + 1.2, by + 1.2)
    tx, ty = x1 + 2.6, y2 - 3.4
    for k in range(3):
        cx = tx + 0.5 + k * 1.0
        with Item(cx, ty - 0.5, bias=-4) as it: it.add(box(cx - 0.2, ty - 0.62, 0.4, 0.36, 12, "#7a5a8a", "#5e4470", "#503a60") + box(cx - 0.2, ty - 0.68, 0.4, 0.06, 26, "#7a5a8a", "#5e4470", "#503a60"))
        obst(cx - 0.2, ty - 0.68, cx + 0.2, ty - 0.26)
        spot(f"lib:read{k}", (cx, ty - 0.44), (cx, ty - 1.05), {"elev": 12, "back": False}, "lounge", "library")
    def lamp(px):
        def f():
            o = line(P(px, ty + 0.5, 22), P(px, ty + 0.5, 32), "#c8a96a", 1.5)
            X, Y = P(px, ty + 0.5, 34)
            return o + f'<path d="M{X-7:.1f} {Y+2:.1f} q7 -9 14 0 z" fill="#2f8a4a"></path><ellipse cx="{X:.1f}" cy="{Y+14:.1f}" rx="16" ry="7" fill="#ffe7a3" opacity="{{{{lampGlow}}}}"></ellipse>'
        return f
    chunked(tx, ty, 3.0, 1.0, 0, lambda a, b: box(a, ty, b - a, 1.0, 22, "#6b4f3a", "#4a3628", "#3d2c20"),
            [(tx + 0.4, lamp(tx + 0.4)), (tx + 1.5, lamp(tx + 1.5)), (tx + 2.6, lamp(tx + 2.6)),
             (tx + 0.9, lambda: books_stack(tx + 0.8, ty + 0.2, 22)), (tx + 2.0, lambda: papers(tx + 1.9, ty + 0.2, 22))], cw=0.5)
    obst(tx, ty, tx + 3.0, ty + 1.0)
    stand_sign(x1 + 1.2, x1 + 3.6, y2 - 0.4, "LIBRARY", "#d29bff")

def play_zone(x1, y1, x2, y2):
    floor_zone(x1, y1, x2, y2, "#262a3f", "grid", "#2c3150", 1.0)
    rug(x1 + 0.8, y1 + 1.0, 6.2, 4.4, "#2f3a5e", "#3e4b78")
    # ping pong
    px, py = x1 + 1.6, y1 + 2.0
    with Item(px + 1.4, py + 0.8) as it:
        for (lx, ly) in [(px + 0.2, py + 0.2), (px + 2.6, py + 0.2), (px + 0.2, py + 1.4), (px + 2.6, py + 1.4)]:
            it.add(line(P(lx, ly, 0), P(lx, ly, 22), "#2a2c34", 2))
        it.add(box(px, py, 2.8, 1.6, 3, "#1f5fa8", "#174a85", "#123d6e", z0=20))
        it.add(line(P(px + 1.4, py, 23), P(px + 1.4, py + 1.6, 23), "#ffffff", 1.2))
        it.add(line(P(px, py + 0.8, 23.2), P(px + 2.8, py + 0.8, 23.2), "#ffffff", 0.8))
        it.add(plane_x(px + 1.4, py - 0.05, py + 1.65, 23, 29, "#ffffff", ' fill-opacity="0.5"'))
        a, b = P(px + 0.6, py + 0.8, 34), P(px + 2.2, py + 0.8, 34)
        it.add(f'<circle class="{{{{pingBall}}}}" cx="{a[0]:.1f}" cy="{a[1]:.1f}" r="2.4" fill="#ffffff" style="--dx: {b[0]-a[0]:.1f}px; --dy: {b[1]-a[1]:.1f}px"></circle>')
    obst(px, py, px + 2.8, py + 1.6)
    spot("play:pingL", (px - 0.45, py + 0.8), None, None, "play", "play"); spot("play:pingR", (px + 3.25, py + 0.8), None, None, "play", "play")
    # arcade cabinets along back
    for k in range(3):
        ax, ay = x2 - 3.6 + k * 1.1, y1 + 0.5
        with Item(ax + 0.4, ay + 0.35) as it:
            it.add(box(ax, ay, 0.8, 0.7, 72, "#2a1f4a", ["#ff5a6e", "#4cbcff", "#ffb547"][k], "#1e163a"))
            a, b, c, d = P(ax + 0.12, ay + 0.7, 40), P(ax + 0.68, ay + 0.7, 40), P(ax + 0.68, ay + 0.7, 62), P(ax + 0.12, ay + 0.7, 62)
            it.add(poly([a, b, c, d], "#0a0f24", ' stroke="#ffffff" stroke-opacity="0.2"'))
            it.add(poly([P(ax + 0.17, ay + 0.71, 43), P(ax + 0.63, ay + 0.71, 43), P(ax + 0.63, ay + 0.71, 59), P(ax + 0.17, ay + 0.71, 59)], ["#ff5a6e", "#4cbcff", "#86e886"][k], f' class="{{{{arcade{k}}}}}" opacity="{{{{arcadeOp{k}}}}}"'))
            X, Y = P(ax + 0.4, ay + 0.7, 34)
            it.add(f'<circle cx="{X-4:.1f}" cy="{Y:.1f}" r="2" fill="#ff5a6e"></circle><circle cx="{X+4:.1f}" cy="{Y-2:.1f}" r="2" fill="#4cbcff"></circle>')
        obst(ax, ay, ax + 0.8, ay + 0.7)
        spot(f"play:arcade{k}", (ax + 0.4, ay + 1.25), None, None, "play", "play")
    # foosball
    fx, fy = x2 - 3.2, y1 + 3.6
    with Item(fx + 0.8, fy + 0.45) as it:
        for (lx, ly) in [(fx + 0.1, fy + 0.1), (fx + 1.5, fy + 0.1), (fx + 0.1, fy + 0.8), (fx + 1.5, fy + 0.8)]:
            it.add(line(P(lx, ly, 0), P(lx, ly, 20), "#2a2c34", 2))
        it.add(box(fx, fy, 1.6, 0.9, 8, "#2f8a4a", "#6b4f3a", "#5a4230", z0=20))
        for k in range(5):
            it.add(line(P(fx + 0.15 + k * 0.32, fy - 0.15, 27), P(fx + 0.15 + k * 0.32, fy + 1.05, 27), "#c9cfda", 1.2))
    obst(fx, fy, fx + 1.6, fy + 0.9)
    spot("play:fooA", (fx + 0.8, fy - 0.45), None, None, "play", "play"); spot("play:fooB", (fx + 0.8, fy + 1.35), None, None, "play", "play")
    # aquarium
    qx, qy = x1 + 0.6, y2 - 2.0
    with Item(qx + 1.5, qy + 0.4) as it:
        it.add(box(qx, qy, 3.0, 0.8, 18, "#2b2d36", "#1b1c23", "#141519"))
        it.add(box(qx, qy, 3.0, 0.8, 44, "#7cc4ff", "#3b8fd1", "#2f7ab5", z0=18).replace('fill="#3b8fd1"', 'fill="#3b8fd1" fill-opacity="0.55"').replace('fill="#2f7ab5"', 'fill="#2f7ab5" fill-opacity="0.55"').replace('fill="#7cc4ff"', 'fill="#7cc4ff" fill-opacity="0.35"'))
        for k in range(6):
            X, Y = P(qx + 0.3 + k * 0.45, qy + 0.8, 26 + (k * 7) % 20)
            col = ["#ff9f6b", "#ffd166", "#ff7eb0", "#4fe0c8", "#ff9f6b", "#e05050"][k]
            it.add(f'<g class="yhq-fish{k%3}"><ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="4.5" ry="2.4" fill="{col}"></ellipse><path d="M{X+4:.1f} {Y:.1f} l3.5 -2.5 v5 z" fill="{col}"></path></g>')
        for k in range(8):
            X, Y = P(qx + 0.2 + k * 0.35, qy + 0.8, 20)
            it.add(f'<path d="M{X:.1f} {Y:.1f} q-3 -8 1 -{10 + k % 4 * 3}" stroke="#2f8a4a" stroke-width="2" fill="none"></path>')
    obst(qx, qy, qx + 3.0, qy + 0.8)
    for k in range(2): spot(f"play:fish{k}", (qx + 0.8 + k * 1.4, qy + 1.2), None, None, "play", "play")
    # beanbags + TV
    for k in range(3):
        bx, by = x1 + 4.0 + k * 1.3, y2 - 3.6
        with Item(bx, by, bias=-5) as it:
            X, Y = P(bx, by, 6)
            it.add(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="20" ry="11" fill="{["#d29bff", "#86e886", "#ff9f6b"][k]}"></ellipse><ellipse cx="{X:.1f}" cy="{Y-5:.1f}" rx="14" ry="7" fill="#ffffff" opacity="0.12"></ellipse>')
        obst(bx - 0.3, by - 0.2, bx + 0.3, by + 0.2)
        spot(f"play:bean{k}", (bx, by), (bx, by + 0.65), {"elev": 6, "back": True}, "play", "play")
    with Item(x1 + 5.3, y2 - 5.6, bias=-2) as it:
        it.add(box(x1 + 3.8, y2 - 5.8, 3.0, 0.4, 14, "#2b2d36", "#1b1c23", "#141519"))
        it.add(box(x1 + 4.0, y2 - 5.65, 2.6, 0.08, 46, "#0c0e16", "#0c0e16", "#0c0e16", z0=14))
        it.add(plane_y(x1 + 4.08, x1 + 6.52, y2 - 5.569, 17, 57, "#1a2c5a", ' class="yhq-arcade1" opacity="0.9"'))
    obst(x1 + 3.8, y2 - 5.8, x1 + 6.8, y2 - 5.4)
    stand_sign(x1 + 1.6, x1 + 3.6, y1 + 0.5, "PLAY", "#ffb547")

def xmas_tree(cx, cy):
    """New-year tree with blinking lights and gifts; only visible in December and January (c-xmas)."""
    with Item(cx, cy, bias=2) as it:
        P(cx, cy, 80)  # extents include the star
        o = '<g class="c-xmas">'
        o += box(cx - 0.18, cy - 0.18, 0.36, 0.36, 8, "#8a5a2b", "#6b4423", "#5a391d")
        X, Y = P(cx, cy, 8)
        for i, (h0, hw, hh, col) in enumerate([(0, 28, 26, "#1f6b45"), (17, 23, 23, "#257a4f"), (32, 17, 19, "#2c8a59"), (45, 11, 15, "#35996a")]):
            yb = Y - h0
            o += f'<path d="M{X-hw:.1f} {yb:.1f} L{X:.1f} {yb-hh:.1f} L{X+hw:.1f} {yb:.1f} Q{X:.1f} {yb+5:.1f} {X-hw:.1f} {yb:.1f} Z" fill="{col}"></path>'
        sy = Y - 62
        o += (f'<path d="M{X:.1f} {sy-6:.1f} l1.8 4 4.3 .4 -3.3 2.8 1 4.2 -3.8 -2.2 -3.8 2.2 1 -4.2 -3.3 -2.8 4.3 -.4 z" '
              f'fill="#ffd166" class="c-tl c-tl0"></path>')
        for k, (dx, dy) in enumerate([(-15, -4), (12, -7), (-4, -12), (-10, -21), (9, -24), (2, -30), (-7, -37), (6, -41), (-2, -50)]):
            col = ["#e05050", "#ffd166", "#4cbcff"][k % 3]
            o += f'<circle cx="{X+dx:.1f}" cy="{Y+dy:.1f}" r="2.3" fill="{col}"></circle>'
        for k, (dx, dy) in enumerate([(-19, -2), (-6, -6), (7, -2), (17, -3), (-12, -16), (3, -18), (14, -15), (-8, -29), (8, -32), (-3, -40), (4, -47)]):
            o += f'<circle class="c-tl c-tl{k % 3}" cx="{X+dx:.1f}" cy="{Y+dy:.1f}" r="1.3" fill="#fff3b0"></circle>'
        o += box(cx + 0.2, cy + 0.05, 0.26, 0.26, 7, "#e05050", "#b83c3c", "#9e3232")
        o += box(cx - 0.05, cy + 0.28, 0.22, 0.22, 6, "#4cbcff", "#3a95c9", "#2f7cab")
        o += '</g>'
        it.add(o)
    obst(cx - 0.3, cy - 0.3, cx + 0.48, cy + 0.52)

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
    o = plane_y(x1, x2, 0, h1, h2, "#0c1024", f' stroke="{color}" stroke-width="1.6" class="yhq-neon"')
    X, Y = P(x1 + 0.25, 0, (h1 + h2) / 2 - size * 0.38)
    o += f'<text transform="matrix(1,0.5,0,1,{X:.1f},{Y:.1f})" font-family="Space Grotesk, Inter, sans-serif" font-size="{size}" font-weight="700" fill="{color}" textLength="{(x2 - x1 - 0.5) * 32:.1f}" lengthAdjust="spacingAndGlyphs" class="yhq-neon">{text}</text>'
    WALLART.append('<g class="c-xmas">' + o + '</g>')

def garland(points):
    """String lights draped between wall points (c-xmas); bulbs blink in three phases."""
    d, bulbs = "", ""
    for i, (a, b) in enumerate(zip(points, points[1:])):
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 6
        d += (f"M{a[0]:.1f} {a[1]:.1f} " if i == 0 else "") + f"Q{mx:.1f} {my:.1f} {b[0]:.1f} {b[1]:.1f} "
        col = ["#e05050", "#ffd166", "#4cbcff", "#86e886"][i % 4]
        bulbs += f'<circle class="c-tl c-tl{i % 3}" cx="{mx:.1f}" cy="{my - 2.6:.1f}" r="1.9" fill="{col}"></circle>'
    WALLART.append(f'<g class="c-xmas"><path d="{d}" stroke="#2c6b45" stroke-width="1.6" fill="none"></path>{bulbs}</g>')

def cat_corner(x1, y1, x2, y2):
    """Fireplace room between the bursiyer offices: home of Tarçın, the office cat (bed, cat tree, toys)."""
    zone = "cozy"
    floor_zone(x1, y1, x2, y2, "#2e2430", "planks", "#382b3a")
    rug(x1 + 0.9, y1 + 3.0, 2.8, 2.4, "#4a2630", "#e05050")
    # fireplace against the left glass, opening toward +x
    fx, fy, fl = x1 + 0.1, y1 + 3.1, 1.9
    with Item(fx + 0.35, fy + fl / 2, bias=2) as it:
        it.add(box(fx, fy, 0.65, fl, 40, "#7a4a3a", "#6a3e30", "#5a3428"))
        for k in range(4):  # brick lines on the front face
            it.add(line(P(fx + 0.65, fy, 8 + k * 9), P(fx + 0.65, fy + fl, 8 + k * 9), "#4e2c22", 0.8))
        it.add(box(fx - 0.05, fy - 0.08, 0.8, fl + 0.16, 4, "#d8c8b0", "#b8a890", "#a09078", z0=40))  # mantle
        it.add(box(fx + 0.05, fy + 0.5, 0.45, fl - 1.0, 50, "#6a3e30", "#5a3428", "#4e2c22", z0=44))  # chimney
        it.add(plane_x(fx + 0.66, fy + 0.45, fy + fl - 0.45, 4, 26, "#160c0a"))
        X, Y = P(fx + 0.66, fy + fl / 2, 4)
        it.add(f'<ellipse class="c-fireglow" cx="{X:.1f}" cy="{Y+4:.1f}" rx="34" ry="14" fill="#ff9f4a"></ellipse>')
        for k, (dx, hh, col) in enumerate([(-6, 16, "#ff5a2e"), (0, 22, "#ff9f4a"), (6, 15, "#ff5a2e"), (-2, 11, "#ffd166"), (3, 10, "#ffe7a3")]):
            it.add(f'<path class="c-flame c-flame{k % 3}" d="M{X+dx-4:.1f} {Y:.1f} Q{X+dx-3:.1f} {Y-hh*0.6:.1f} {X+dx:.1f} {Y-hh:.1f} Q{X+dx+3:.1f} {Y-hh*0.6:.1f} {X+dx+4:.1f} {Y:.1f} Z" fill="{col}"></path>')
        it.add(line(P(fx + 0.7, fy + 0.55, 2), P(fx + 0.7, fy + fl - 0.55, 2), "#3a2418", 3))  # logs
        # winter: stockings and a garland on the mantle (c-xmas)
        o = '<g class="c-xmas">'
        for k in range(3):
            X, Y = P(fx + 0.76, fy + 0.4 + k * 0.55, 38)
            col = ["#e05050", "#38d9c0", "#ffd166"][k]
            o += f'<path d="M{X-2:.1f} {Y:.1f} h5 v9 q0 3 4 4 q1 3 -3 3 q-6 0 -6 -6 z" fill="{col}"></path><rect x="{X-2.5:.1f}" y="{Y-1:.1f}" width="6" height="3" fill="#ffffff"></rect>'
        for k in range(8):
            X, Y = P(fx + 0.75, fy + 0.1 + k * (fl - 0.2) / 7, 44)
            o += f'<circle cx="{X:.1f}" cy="{Y:.1f}" r="2.4" fill="#2c8a59"></circle><circle class="c-tl c-tl{k % 3}" cx="{X:.1f}" cy="{Y-1:.1f}" r="1" fill="#ffd166"></circle>'
        it.add(o + '</g>')
    obst(fx - 0.05, fy - 0.08, fx + 0.75, fy + fl + 0.08)
    # Tarçın's bed in front of the fire
    bx, by = fx + 1.35, fy + fl / 2
    X, Y = P(bx, by, 0)
    FLOOR.append(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="17" ry="9" fill="#8a3a4a"></ellipse><ellipse cx="{X:.1f}" cy="{Y-1:.1f}" rx="12" ry="6" fill="#f3d6e0"></ellipse>')
    spot("cat:bed", (bx, by), None, None, "cat", zone)
    # yarn ball and a toy mouse
    X, Y = P(x1 + 3.2, y1 + 6.0, 0)
    FLOOR.append(f'<circle cx="{X:.1f}" cy="{Y-4:.1f}" r="4" fill="#4cbcff"></circle><path d="M{X-3:.1f} {Y-5:.1f} q3 -2 6 1 M{X-3:.1f} {Y-3:.1f} q3 -2 6 1 M{X:.1f} {Y:.1f} q8 4 14 0" stroke="#2f8ac0" stroke-width="0.8" fill="none"></path>')
    # cat tree (top-left corner): two posts, three platforms and a little house
    tx, ty = x1 + 0.2, y1 + 0.45
    with Item(tx + 0.35, ty + 0.35) as it:
        for (px, py) in [(tx + 0.15, ty + 0.15), (tx + 0.55, ty + 0.5)]:
            it.add(line(P(px, py, 0), P(px, py, 66), "#c9a979", 4))
        it.add(box(tx, ty, 0.7, 0.7, 4, "#d9c8a8", "#b9a888", "#a99878"))
        it.add(box(tx + 0.05, ty + 0.05, 0.55, 0.55, 18, "#8a6a9a", "#6a4a7a", "#5a3a6a", z0=4))  # house
        X, Y = P(tx + 0.6, ty + 0.32, 12)
        it.add(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="4" ry="5" fill="#2a1a3a"></ellipse>')
        it.add(box(tx - 0.05, ty - 0.05, 0.8, 0.8, 3, "#d9c8a8", "#b9a888", "#a99878", z0=40))
        it.add(box(tx + 0.05, ty + 0.05, 0.6, 0.6, 3, "#d9c8a8", "#b9a888", "#a99878", z0=66))
        X, Y = P(tx + 0.35, ty + 0.35, 69)
        it.add(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="9" ry="4.5" fill="#f3d6e0"></ellipse>')
        X, Y = P(tx + 0.7, ty + 0.5, 34)
        it.add(line((X, Y - 6), (X, Y + 6), "#f4f1ea", 1) + f'<circle cx="{X:.1f}" cy="{Y+8:.1f}" r="2.2" fill="#ff7eb0"></circle>')
    obst(tx - 0.05, ty - 0.05, tx + 0.75, ty + 0.75)
    spot("cat:tree", (tx + 0.35, ty + 0.35), (tx + 0.35, ty + 1.2), {"elev": 69, "back": False}, "cat", zone)
    # food and water bowls
    X, Y = P(x1 + 1.3, y1 + 1.6, 0)
    FLOOR.append(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="6" ry="3" fill="#e05050"></ellipse><ellipse cx="{X:.1f}" cy="{Y-1:.1f}" rx="4" ry="1.8" fill="#8a5a2b"></ellipse>'
                 f'<ellipse cx="{X+14:.1f}" cy="{Y+5:.1f}" rx="6" ry="3" fill="#4cbcff"></ellipse><ellipse cx="{X+14:.1f}" cy="{Y+4:.1f}" rx="4" ry="1.8" fill="#bfe6ff"></ellipse>')
    spot("cat:bowl", (x1 + 1.75, y1 + 2.0), None, None, "cat", zone)
    # coffee table with cocoa and cookies, warm sofa facing the fire
    ctx, cty = x1 + 1.0, y1 + 5.7
    def treats():
        o = cup_svg(ctx + 0.3, cty + 0.3, 11, "#8a4f2e")
        X, Y = P(ctx + 0.85, cty + 0.3, 11)
        o += f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="7" ry="3.5" fill="#f4f1ea"></ellipse>'
        for k in range(3): o += f'<circle cx="{X-3+k*3:.1f}" cy="{Y-1:.1f}" r="1.8" fill="#c8894a"></circle>'
        return o
    chunked(ctx, cty, 1.4, 0.6, 0, lambda a, b: box(a, cty, b - a, 0.6, 11, "#8b7356", "#5e4c39", "#4e3f30"), [(ctx + 0.3, treats)], cw=0.7)
    obst(ctx, cty, ctx + 1.4, cty + 0.6)
    sofa_plus(x1 + 0.4, y2 - 1.05, 2.0, "cozy:s", zone, 2, ("#a84a4a", "#963e3e", "#7a3030", "#6a2828"))
    xmas_tree(x2 - 0.6, y1 + 5.4)
    gifts(x2 - 0.75, y1 + 6.4)
    plant(x2 - 0.65, y1 + 0.35, True, 1)
    floor_lamp(x2 - 0.45, y2 - 0.55)
    glass_x(x1, y1, y2, "#ff9f6b"); glass_x(x2, y1, y2, "#ff9f6b")
    glass_y(y1, x1, x2, "#ff9f6b", doors=[(x1 + 2.7, x1 + 3.9)])
    glass_y(y2, x1, x2, "#ff9f6b", doors=[(x1 + 2.7, x1 + 3.9)])
    room_sign(x1 + 0.3, x2 - 0.3, y1, "KEDİ KÖŞESİ", "#ff9f6b")

def lounge(x1, y1, x2, y2):
    floor_zone(x1, y1, x2, y2, "#2c2a38", "planks", "#353244")
    rug(x1 + 0.8, y1 + 1.0, x2 - x1 - 1.6, y2 - y1 - 2.0, "#3a3350", "#4d446a")
    # sectional sofas (two, facing each other) + coffee table
    for k, (sy, back_at_minus) in enumerate([(y1 + 1.8, True), (y2 - 3.0, False)]):
        sx = x1 + 1.6; sw = x2 - x1 - 3.2
        if back_at_minus:
            chunked(sx, sy, sw, 0.15, 2, lambda a, b, sy=sy: box(a, sy, b - a, 0.15, 32, "#3f6a7a", "#30535f", "#2a4852"), cw=0.4)
            chunked(sx, sy, sw, 0.7, -3, lambda a, b, sy=sy: box(a, sy + 0.15, b - a, 0.55, 13, "#4a7a8a", "#30535f", "#2a4852"), cw=0.4)
            for j in range(4): spot(f"lounge:s{k}{j}", (sx + 0.6 + j * (sw - 1.2) / 3, sy + 0.38), (sx + 0.6 + j * (sw - 1.2) / 3, sy + 1.05), {"elev": 13, "back": False}, "lounge", "lounge")
        else:
            chunked(sx, sy, sw, 0.55, -3, lambda a, b, sy=sy: box(a, sy, b - a, 0.55, 13, "#4a7a8a", "#30535f", "#2a4852"), cw=0.4)
            chunked(sx, sy + 0.55, sw, 0.15, 10, lambda a, b, sy=sy: box(a, sy + 0.55, b - a, 0.15, 32, "#3f6a7a", "#30535f", "#2a4852"), cw=0.4)
            for j in range(4): spot(f"lounge:s{k}{j}", (sx + 0.6 + j * (sw - 1.2) / 3, sy + 0.3), (sx + 0.6 + j * (sw - 1.2) / 3, sy - 0.35), {"elev": 13, "back": True}, "lounge", "lounge")
        obst(sx, sy, sx + sw, sy + 0.7)
    tx, ty = x1 + 3.0, y1 + 3.6
    def bowl():
        X, Y = P(tx + 3.4, ty + 0.4, 11); return f'<ellipse cx="{X:.1f}" cy="{Y-4:.1f}" rx="8" ry="4" fill="#c86f4a"></ellipse><circle cx="{X:.1f}" cy="{Y-10:.1f}" r="5" fill="#47995f"></circle>'
    chunked(tx, ty, 4.0, 1.0, 0, lambda a, b: box(a, ty, b - a, 1.0, 11, "#8b7356", "#5e4c39", "#4e3f30"),
            [(tx + 0.6, lambda: cup_svg(tx + 0.6, ty + 0.4, 11)), (tx + 2.8, lambda: cup_svg(tx + 2.8, ty + 0.6, 11, "#e8b04a")), (tx + 1.6, lambda: books_stack(tx + 1.5, ty + 0.3, 11)), (tx + 3.4, bowl)])
    obst(tx, ty, tx + 4.0, ty + 1.0)
    floor_lamp(x1 + 1.0, y1 + 1.2); floor_lamp(x2 - 1.0, y2 - 1.2)
    plant(x2 - 0.9, y1 + 0.4, True, 2); plant(x1 + 0.5, y2 - 0.9, True, 1)
    # bar cart
    with Item(x2 - 1.5, y1 + 4.0) as it:
        it.add(box(x2 - 1.9, y1 + 3.7, 0.8, 0.5, 22, "#c8a96a", "#a08550", "#8a7244"))
        for k in range(4):
            X, Y = P(x2 - 1.8 + k * 0.17, y1 + 3.9, 22)
            it.add(f'<rect x="{X-1.5:.1f}" y="{Y-12:.1f}" width="3" height="12" rx="1" fill="{["#4fe0c8", "#ffb547", "#ff7eb0", "#86e886"][k]}" opacity="0.85"></rect>')
    obst(x2 - 1.9, y1 + 3.7, x2 - 1.1, y1 + 4.2)
    stand_sign(x1 + 2.0, x1 + 5.0, y1 + 0.5, "LOUNGE", "#7fd0e0")
    xmas_tree(x2 - 0.75, y1 + 5.8)

def gym(x1, y1, x2, y2):
    floor_zone(x1, y1, x2, y2, "#1c1f26", "grid", "#262a33", 0.5)
    for k in range(3):
        tx, ty = x1 + 0.8 + k * 1.8, y1 + 0.8
        with Item(tx + 0.45, ty + 0.9) as it:
            it.add(box(tx, ty, 0.9, 1.8, 8, "#2b2d36", "#1b1c23", "#141519"))
            it.add(flat(tx + 0.1, ty + 0.1, 0.7, 1.5, 8.2, "#111217"))
            for j in range(5):
                it.add(line(P(tx + 0.12, ty + 0.3 + j * 0.3, 8.3), P(tx + 0.78, ty + 0.3 + j * 0.3, 8.3), "#2f323d", 1.2, f' class="{{{{belt{k}}}}}"'))
            it.add(line(P(tx + 0.1, ty + 0.1, 8), P(tx + 0.1, ty + 0.1, 46), "#4a5070", 2))
            it.add(line(P(tx + 0.8, ty + 0.1, 8), P(tx + 0.8, ty + 0.1, 46), "#4a5070", 2))
            it.add(box(tx + 0.05, ty, 0.8, 0.2, 8, "#2b2d36", "#1b1c23", "#141519", z0=44))
            X, Y = P(tx + 0.45, ty + 0.2, 50); it.add(f'<rect class="yhq-led" x="{X-6:.1f}" y="{Y-3:.1f}" width="12" height="4" fill="#4fe0c8"></rect>')
        obst(tx, ty, tx + 0.9, ty + 0.4)
        obst(tx, ty + 1.4, tx + 0.9, ty + 1.8)
        spot(f"gym:tread{k}", (tx + 0.45, ty + 0.95), (tx + 0.45, ty + 2.25), None, "gym", "gym")
    # dumbbell rack
    rx, ry = x2 - 1.4, y1 + 0.6
    with Item(rx + 0.4, ry + 1.2) as it:
        it.add(box(rx, ry, 0.8, 2.4, 20, "#2b2d36", "#1b1c23", "#141519"))
        for j in range(7):
            X, Y = P(rx + 0.4, ry + 0.2 + j * 0.32, 22)
            it.add(f'<rect x="{X-7:.1f}" y="{Y-3:.1f}" width="14" height="3" rx="1.5" fill="#9aa1b0"></rect><circle cx="{X-7:.1f}" cy="{Y-1.5:.1f}" r="3.4" fill="#1a1a22"></circle><circle cx="{X+7:.1f}" cy="{Y-1.5:.1f}" r="3.4" fill="#1a1a22"></circle>')
    obst(rx, ry, rx + 0.8, ry + 2.4)
    # yoga mats + punching bag
    for k, col in enumerate(["#d29bff", "#4fe0c8", "#ff9f6b"]):
        FLOOR.append(flat(x1 + 1.0 + k * 1.4, y1 + 5.0, 0.7, 2.0, 0.4, col, ' opacity="0.85"'))
        spot(f"gym:mat{k}", (x1 + 1.35 + k * 1.4, y1 + 6.0), None, None, "gym", "gym")
    bx, by = x2 - 2.0, y2 - 2.5
    with Item(bx, by) as it:
        it.add(line(P(bx, by, 120), P(bx, by, 74), "#4a5070", 1.5))
        X, Y = P(bx, by, 40)
        it.add(f'<g class="{{{{bagClass}}}}" style="transform-box: fill-box; transform-origin: 50% 0"><rect x="{X-9:.1f}" y="{Y-34:.1f}" width="18" height="40" rx="8" fill="#b24a3a"></rect><rect x="{X-9:.1f}" y="{Y-28:.1f}" width="18" height="3" fill="#2a2c34"></rect></g>')
    obst(bx - 0.25, by - 0.25, bx + 0.25, by + 0.25)
    spot("gym:bag", (bx - 0.6, by + 0.2), None, None, "gym", "gym")
    # bench press
    bx2, by2 = x1 + 6.4, y1 + 5.0
    with Item(bx2 + 0.3, by2 + 0.7) as it:
        it.add(box(bx2, by2, 0.5, 1.4, 12, "#2b2d36", "#1b1c23", "#141519"))
        it.add(flat(bx2 + 0.05, by2 + 0.05, 0.4, 1.0, 12.2, "#b24a3a"))
        for yy in (by2 + 0.1, by2 + 0.1):
            it.add(line(P(bx2 - 0.15, by2 + 0.25, 0), P(bx2 - 0.15, by2 + 0.25, 30), "#4a5070", 2))
            it.add(line(P(bx2 + 0.65, by2 + 0.25, 0), P(bx2 + 0.65, by2 + 0.25, 30), "#4a5070", 2))
        it.add(line(P(bx2 - 0.45, by2 + 0.25, 30), P(bx2 + 0.95, by2 + 0.25, 30), "#c9cfda", 2.2))
        for xx in (bx2 - 0.35, bx2 + 0.85):
            X, Y = P(xx, by2 + 0.25, 30); it.add(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="3.5" ry="8" fill="#1a1a22"></ellipse>')
    obst(bx2 - 0.45, by2, bx2 + 0.95, by2 + 1.4)
    spot("gym:bench", (bx2 + 0.25, by2 + 1.85), None, None, "gym", "gym")
    # rowing machines
    for k in range(2):
        rx2, ry2 = x1 + 1.0 + k * 1.6, y2 - 3.2
        with Item(rx2 + 0.7, ry2 + 0.15) as it:
            it.add(box(rx2, ry2, 1.4, 0.3, 5, "#2b2d36", "#1b1c23", "#141519"))
            X, Y = P(rx2 + 0.1, ry2 + 0.15, 5); it.add(f'<circle cx="{X:.1f}" cy="{Y-6:.1f}" r="7" fill="#1a1a22" stroke="#4fe0c8" stroke-width="1.4"></circle>')
            it.add(box(rx2 + 0.7, ry2 + 0.02, 0.3, 0.26, 4, "#3a3f55", "#2b2d36", "#20232f", z0=5))
        obst(rx2, ry2, rx2 + 1.4, ry2 + 0.3)
        spot(f"gym:row{k}", (rx2 + 0.85, ry2 + 0.7), None, None, "gym", "gym")
    # basketball hoop
    hx, hy = x2 - 4.2, y2 - 0.6
    with Item(hx, hy) as it:
        it.add(line(P(hx, hy, 0), P(hx, hy, 96), "#4a5070", 3))
        it.add(plane_y(hx - 0.5, hx + 0.5, hy - 0.05, 86, 112, "#e9ecf6", ' stroke="#b24a3a" stroke-width="1.5"'))
        X, Y = P(hx, hy - 0.3, 88)
        it.add(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="9" ry="4" fill="none" stroke="#ff7a2f" stroke-width="2"></ellipse><path d="M{X-8:.1f} {Y:.1f} l3 10 h10 l3 -10" fill="none" stroke="#e9ecf6" stroke-width="0.8" opacity="0.8"></path>')
        X, Y = P(hx - 0.8, hy - 1.6, 0); it.add(f'<circle class="yhq-led2" cx="{X:.1f}" cy="{Y-6:.1f}" r="6" fill="#ff7a2f"></circle>')
    obst(hx - 0.15, hy - 0.15, hx + 0.15, hy + 0.15)
    for k in range(2): spot(f"gym:hoop{k}", (hx - 0.6 - k * 0.9, hy - 1.4 - k * 0.4), None, None, "gym", "gym")
    plant(x1 + 0.3, y2 - 0.8, True, 1)
    stand_sign(x1 + 1.0, x1 + 3.0, y2 - 0.4, "GYM", "#ece35e")

# ---------------------------------------------------------------- new rooms
def room_sign(x1, x2, y, text, color, h1=68, h2=82, size=9):
    with Item((x1 + x2) / 2, y, bias=3) as it:
        it.add(plane_y(x1, x2, y + 0.06, h1, h2, "#0c1024", f' stroke="{color}" stroke-width="1.4" class="yhq-neon"'))
        X, Y = P(x1 + 0.15, y + 0.06, (h1 + h2) / 2 - size * 0.38)
        it.add(f'<text transform="matrix(1,0.5,0,1,{X:.1f},{Y:.1f})" font-family="Space Grotesk, Inter, sans-serif" font-size="{size}" font-weight="700" fill="{color}" textLength="{(x2-x1-0.3)*32:.1f}" lengthAdjust="spacingAndGlyphs" class="yhq-neon">{text}</text>')

def round_table(cx, cy, key, zone, stools="y", color="#e07a5f"):
    with Item(cx, cy) as it:
        it.add(line(P(cx, cy, 0), P(cx, cy, 26), "#2a2c34", 3))
        X, Y = P(cx, cy, 26)
        it.add(f'<ellipse cx="{X:.1f}" cy="{Y+2:.1f}" rx="18" ry="9" fill="#4e3f30"></ellipse><ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="18" ry="9" fill="#d8d0c0"></ellipse>')
        it.add(flat(cx - 0.15, cy - 0.1, 0.22, 0.28, 26.5, "#ffffff")); it.add(cup_svg(cx + 0.12, cy + 0.05, 26))
    obst(cx - 0.32, cy - 0.32, cx + 0.32, cy + 0.32)
    offs = [(0, -0.62, False), (0, 0.62, True)] if stools == "y" else [(-0.62, 0, False), (0.62, 0, False), (0, 0.62, True)]
    for si, (ox, oy, back) in enumerate(offs):
        sx, sy = cx + ox, cy + oy
        with Item(sx, sy, bias=-6) as it:
            it.add(line(P(sx, sy, 0), P(sx, sy, 13), "#2a2c34", 2))
            X, Y = P(sx, sy, 14); it.add(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="7" ry="3.5" fill="{color}"></ellipse>')
        obst(sx - 0.16, sy - 0.16, sx + 0.16, sy + 0.16)
        app = (sx, sy - 0.45) if (oy < 0) else (sx, sy + 0.5) if back else (sx, sy + 0.45)
        spot(f"{key}{si}", (sx, sy), app, {"elev": 14, "back": back}, "meeting", zone)

def sofa_plus(sx, sy, w, key, zone, n=2, col=("#4a7a8a", "#3f6a7a", "#30535f", "#2a4852")):
    chunked(sx, sy, w, 0.55, -3, lambda a, b: box(a, sy, b - a, 0.55, 13, col[0], col[2], col[3]), cw=0.4)
    chunked(sx, sy + 0.55, w, 0.15, 10, lambda a, b: box(a, sy + 0.55, b - a, 0.15, 32, col[1], col[2], col[3]), cw=0.4)
    obst(sx, sy, sx + w, sy + 0.7)
    for j in range(n):
        px = sx + 0.5 + j * (w - 1.0) / max(1, n - 1)
        spot(f"{key}{j}", (px, sy + 0.3), (px, sy - 0.35), {"elev": 13, "back": True}, "lounge", zone)

def owner_desk(dx, dy, owner, color, chair_col="#3a2f5a"):
    with Item(dx + 0.7, dy - 0.6, bias=-4) as it: it.add(office_chair(dx + 0.55, dy - 0.82, "minus", chair_col)[0])
    obst(dx + 0.55, dy - 0.82, dx + 0.99, dy - 0.4)
    with Item(dx + 0.8, dy + 0.4) as it:
        it.add(box(dx, dy, 1.6, 0.8, 24, "#6b4f3a", "#4a3628", "#3d2c20", stroke="#2e2118"))
        it.add(cup_svg(dx + 1.35, dy + 0.15, 24))
        it.add(flat(dx + 0.15, dy + 0.12, 0.3, 0.22, 24.5, "#f4f4f6"))
        it.add(keyboard(dx + 0.5, dy + 0.2, 24))
        it.add(desk_lamp(dx + 0.08, dy + 0.55, 24))
        for ox in (0.15, 0.62, 1.09):
            it.add(monitor(dx + ox, dy + 0.62, 24, 0.44, False, color, "chart" if ox == 0.62 else "code"))
    obst(dx, dy, dx + 1.6, dy + 0.8)
    spot(f"seat:{owner}", (dx + 0.77, dy - 0.6), (dx + 0.77 + 1.2, dy - 0.6), {"elev": 14, "back": False}, "desk", owner)
    SEAT_AGENT[owner] = f"seat:{owner}"

def bookshelf_left(x, y, l, h=74):
    with Item(x + 0.2, y + l / 2) as it:
        it.add(box(x, y, 0.35, l, h, "#5e4c39", "#4e3f30", "#43362a"))
        for hh in range(14, h - 12, 18):
            for k in range(int(l / 0.24)):
                col = random.choice(["#b24a3a", "#3a6ab2", "#e3c25a", "#86e886", "#d29bff", "#ff9f6b", "#4fe0c8", "#e9ecf6"])
                it.add(box(x + 0.36, y + 0.05 + k * 0.24, 0.02, 0.18, random.randint(10, 14), col, col, col, z0=hh))
    obst(x, y, x + 0.35, y + l)

def private_room(x1, y1, x2, y2, owner, color, agents, title=None):
    floor_zone(x1, y1, x2, y2, "#272238", "planks", "#2f2944")
    rug(x1 + 0.5, y1 + 3.4, 3.0, 2.4, "#2f2a4a", color)
    bookshelf_left(x1 + 0.08, y1 + 0.5, 1.6)
    owner_desk(x1 + 0.9, y1 + 1.5, owner, color)
    single_desk(x1 + 1.0, y1 + 4.4, agents[0], "triple", owner)
    round_table(x1 + 4.1, y1 + 4.7, f"meet:{owner}:", owner, "y", color)
    sofa_plus(x1 + 0.4, y2 - 1.05, 2.0, f"sofa:{owner}:", owner)
    plant(x2 - 0.65, y1 + 0.35, True, 2)
    floor_lamp(x2 - 0.45, y2 - 0.55)
    # whiteboard on the right glass
    with Item(x2 - 0.1, y1 + 2.0, bias=-2) as it:
        it.add(plane_x(x2 - 0.12, y1 + 1.2, y1 + 2.8, 22, 58, "#eef0f6", f' stroke="{color}" stroke-width="1.5"'))
        for r in range(3):
            a1 = P(x2 - 0.12, y1 + 2.6, 50 - r * 9); b1 = P(x2 - 0.12, y1 + 2.6 - 0.5 - (r % 2) * 0.5, 50 - r * 9)
            it.add(line(a1, b1, ["#2a3a6a", "#b24a3a", "#2f8a4a"][r], 1.4))
    obst(x2 - 0.2, y1 + 1.2, x2, y1 + 2.8)
    glass_x(x1, y1, y2, color); glass_x(x2, y1, y2, color)
    glass_y(y1, x1, x2, color, doors=[(x1 + 2.7, x1 + 3.9)])
    glass_y(y2, x1, x2, color, doors=[(x1 + 2.7, x1 + 3.9)])
    if title:
        room_sign(x1 + 0.3, x2 - 0.3, y1, title, color)

def meeting_room(x1, y1, x2, y2, key, color, title, per_side=4):
    floor_zone(x1, y1, x2, y2, "#262043", "grid", "#2d2650", 1.0)
    rug(x1 + 0.5, y1 + 1.4, x2 - x1 - 1.0, 3.8, "#33295a", color)
    tx, tw, ty, td = x1 + 0.9, x2 - x1 - 1.8, y1 + 2.5, 1.5
    for k in range(per_side):
        cx = tx + 0.4 + k * (tw - 0.8) / (per_side - 1)
        with Item(cx, ty - 0.5, bias=-4) as it: it.add(office_chair(cx - 0.22, ty - 0.72, "minus")[0])
        obst(cx - 0.22, ty - 0.72, cx + 0.22, ty - 0.3)
        spot(f"meet:{key}:a{k}", (cx, ty - 0.51), (cx, ty - 1.05), {"elev": 14, "back": False}, "meeting", key)
        with Item(cx, ty + td + 0.3, bias=-6) as it: it.add(office_chair(cx - 0.22, ty + td + 0.3, "plus")[0])
        with Item(cx, ty + td + 0.75, bias=8) as it: it.add(office_chair(cx - 0.22, ty + td + 0.3, "plus")[1])
        obst(cx - 0.22, ty + td + 0.3, cx + 0.22, ty + td + 0.72)
        spot(f"meet:{key}:b{k}", (cx, ty + td + 0.51), (cx, ty + td + 1.05), {"elev": 14, "back": True}, "meeting", key)
    deco = [(tx + 0.3 + k * 0.9, (lambda k=k: flat(tx + 0.3 + k * 0.9, ty + 0.2, 0.28, 0.34, 20.5, "#ffffff"))) for k in range(int(tw / 0.9))]
    deco += [(tx + 0.6 + k * 0.9, (lambda k=k: cup_svg(tx + 0.6 + k * 0.9, ty + 1.15, 20))) for k in range(int(tw / 0.9))]
    chunked(tx, ty, tw, td, 0, lambda a, b: box(a, ty, b - a, td, 20, "#d8d0c0", "#8b7f6c", "#7a6f5e"), deco)
    obst(tx, ty, tx + tw, ty + td)
    # screen on the back glass
    with Item((x1 + x2) / 2, y1 + 0.2, bias=-2) as it:
        it.add(box(x1 + 1.0, y1 + 0.15, x2 - x1 - 2.0, 0.08, 34, "#0c0e16", "#0c0e16", "#0c0e16", z0=22))
        it.add(plane_y(x1 + 1.08, x2 - 1.08, y1 + 0.231, 25, 53, "#1a2c5a"))
        for b in range(5):
            bx = x1 + 1.3 + b * (x2 - x1 - 2.6) / 5
            it.add(plane_y(bx, bx + 0.25, y1 + 0.232, 28, 32 + (b * 7) % 18, color, ' class="yhq-bar"'))
    obst(x1 + 1.0, y1 + 0.15, x2 - 1.0, y1 + 0.25)
    plant(x1 + 0.25, y1 + 0.45, True, 1); plant(x2 - 0.65, y1 + 0.45, True, 0)
    sofa_plus(x1 + 1.2, y2 - 1.9, x2 - x1 - 2.4, f"meet:{key}:s", key, 3, ("#55498a", "#4a3f7a", "#3a3166", "#322a58"))
    glass_x(x1, y1, y2, color); glass_x(x2, y1, y2, color)
    glass_y(y1, x1, x2, color)
    glass_y(y2, x1, x2, color, doors=[(x1 + 0.4, x1 + 1.6)])
    room_sign(x1 + 0.3, x2 - 0.3, y1, title, color)

def meet_table(tx, ty, tw, td, key, per_side, zone):
    for k in range(per_side):
        cx = tx + 0.4 + k * (tw - 0.8) / (per_side - 1)
        with Item(cx, ty - 0.5, bias=-4) as it: it.add(office_chair(cx - 0.22, ty - 0.72, "minus")[0])
        obst(cx - 0.22, ty - 0.72, cx + 0.22, ty - 0.3)
        spot(f"meet:{key}:a{k}", (cx, ty - 0.51), (cx, ty - 1.05), {"elev": 14, "back": False}, "meeting", zone)
        with Item(cx, ty + td + 0.3, bias=-6) as it: it.add(office_chair(cx - 0.22, ty + td + 0.3, "plus")[0])
        with Item(cx, ty + td + 0.75, bias=8) as it: it.add(office_chair(cx - 0.22, ty + td + 0.3, "plus")[1])
        obst(cx - 0.22, ty + td + 0.3, cx + 0.22, ty + td + 0.72)
        spot(f"meet:{key}:b{k}", (cx, ty + td + 0.51), (cx, ty + td + 1.05), {"elev": 14, "back": True}, "meeting", zone)
    deco = [(tx + 0.3 + k * 0.9, (lambda k=k: flat(tx + 0.3 + k * 0.9, ty + 0.2, 0.28, 0.34, 20.5, "#ffffff"))) for k in range(int(tw / 0.9))]
    deco += [(tx + 0.6 + k * 0.9, (lambda k=k: cup_svg(tx + 0.6 + k * 0.9, ty + td - 0.35, 20))) for k in range(int(tw / 0.9))]
    chunked(tx, ty, tw, td, 0, lambda a, b: box(a, ty, b - a, td, 20, "#d8d0c0", "#8b7f6c", "#7a6f5e"), deco)
    obst(tx, ty, tx + tw, ty + td)

def single_desk(xx, y0, pid, setup, zone):
    DW, DD = 1.4, 0.7
    with Item(xx + 0.7, y0 - 0.69, bias=-4) as it: it.add(office_chair(xx + 0.48, y0 - 0.9, "minus")[0])
    obst(xx + 0.48, y0 - 0.9, xx + 0.92, y0 - 0.48)
    with Item(xx + 0.7, y0 + 0.35) as it:
        it.add(box(xx, y0, DW, DD, 22, "#8b7356", "#5e4c39", "#4e3f30", stroke="#3d3126"))
        it.add(desk_items(xx, y0, setup, False, pid))
    obst(xx, y0, xx + DW, y0 + DD)
    k = f"seat:{zone}:A0"
    spot(k, (xx + 0.7, y0 - 0.69), (xx + 0.7, y0 - 1.25), {"elev": 14, "back": False}, "desk", zone)
    if pid: SEAT_AGENT[pid] = k

def team_room(x1, y1, x2, y2, title, color, clusters, zone, door_left=None, door_bottom=None, wall_left=True, nook=None):
    floor_zone(x1, y1, x2, y2, "#202845", "grid", "#273055", 0.5)
    for (cx0, cy0, cols, ra, rb, z) in clusters:
        rug(cx0 - 0.4, cy0 - 1.25, cols * 1.45 + 0.6, 4.1, "#252d52", None)
        bench_cluster(cx0, cy0, cols, ra, rb, z)
    if nook: round_table(nook[0], nook[1], f"meet:{zone}:", zone, "y", color)
    if wall_left: glass_x(x1, y1, y2, color, doors=[door_left] if door_left else [])
    glass_y(y2, x1, x2, color, doors=[door_bottom] if door_bottom else [])

# ---------------------------------------------------------------- build
walls()
floor_zone(0, 0, W, D, "#1f2540", "grid", "#242b4a", 2.0)

def shade(hexc, f):
    h = hexc.lstrip("#"); r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    if f > 0: r, g, b = r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f
    else: r, g, b = r * (1 + f), g * (1 + f), b * (1 + f)
    return "#%02x%02x%02x" % (int(r), int(g), int(b))

ROSTER = [
    # id, name, role, group, color, kind, owner, mode
    ("gorkem", "Görkem Ergüne", "Founder", "gorkem", "#ffd166", "human", "gorkem", "live"),
    ("yaver", "Yaver", "Chief of Staff", "gorkem", "#b3a6ff", "agent", "gorkem", "live"),
]
for aid, nm, role, col in [("scholar", "Scholar", "Akademik", "#4cbcff"), ("chrono", "Chrono", "Ajanda", "#ffa070"), ("coach", "Coach", "Disiplin", "#ece35e"),
                           ("mentor", "Mentor", "Kariyer", "#4fe0c8"), ("venture", "Venture", "Startup", "#ffb547"), ("metrics", "Metrics", "Reklam", "#ff7eb0"),
                           ("creator", "Creator", "İçerik", "#d29bff"), ("buddy", "Buddy", "Sosyal", "#86e886")]:
    ROSTER.append((aid, nm, role, "gorkem", col, "agent", "gorkem", "live"))
# NEXA bursiyerleri: iş birliğiyle kendi alanlarında ürün geliştirilen kişiler; her birinin odası ve asistanı var.
BURSIYER = [("mehmet", "Mehmet Sağdıç", "#ff8a5b", "Sponsorluk & network"), ("emirhan", "Emirhan Kocaker", "#5be3a0", "E-ticaret")]
ASSIST = {"mehmet": ("atlas", "Atlas", "Mehmet’in asistanı"), "emirhan": ("nova", "Nova", "Emirhan’ın asistanı")}
for pid, nm, col, role in BURSIYER:
    ROSTER.append((pid, nm, "NEXA Bursiyer · " + role, pid, col, "human", pid, "commit"))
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

# Band A
floor_zone(9.25, 0.2, 20.8, 9.0, "#2a2840", "grid", "#332f52", 0.5)
exec_office(0.3, 0.3, 4.7, 7.4, "gorkem", "#ffd166", (1.3, 2.5), right_door=(3.6, 4.8))
exec_office(4.8, 0.3, 9.2, 7.4, "yaver", "#b3a6ff", (5.8, 7.0), right_door=(3.3, 5.3))
# golden runner: Görkem -> Yaver -> agents
FLOOR.append(flat(3.4, 3.95, 7.0, 0.5, 0.35, "#3a3020", ' stroke="#ffd166" stroke-width="1.5" stroke-opacity="0.7"'))
for k in range(12):
    FLOOR.append(flat(3.6 + k * 0.58, 4.15, 0.22, 0.1, 0.4, "#ffd166", ' class="yhq-glow" opacity="0.8"'))
bench_cluster(10.6, 2.2, 5,
              [("scholar", "dual"), ("chrono", "single"), ("coach", "single"), ("mentor", "dual"), (None, "triple")],
              [("venture", "triple"), ("metrics", "triple"), ("creator", "dual"), ("buddy", "paper"), (None, "dual")], "mine")
bench_cluster(10.6, 6.1, 5,
              [(None, "triple"), (None, "dual"), (None, "dual"), (None, "triple"), (None, "dual")],
              [(None, "dual"), (None, "triple"), (None, "single"), (None, "dual"), (None, "triple")], "mine2")
for i in range(4):
    spot(f"mine:talk{i}", (10.6 + i * 1.45 + 1.18, 0.95), None, None, "talk", "mine")
cafe(21.4, 0.0, 32.6, 8.6)
team_room(33.6, 0.2, 44.3, 9.2, "NEXA", "#38d9c0", [
    (35.4, 2.2, 5, [(p[0], "triple") for p in NEXA] + [(None, "dual")] * (5 - len(NEXA)), [(None, "dual")] * 5, "nexa")],
    "nexa", door_left=(0.8, 2.0), door_bottom=(42.6, 43.8))
rug(35.8, 5.4, 6.2, 3.2, "#1f3a44", "#38d9c0")
meet_table(36.2, 6.3, 5.0, 1.1, "nexa", 5, "nexa")
with Item(34.0, 6.9, bias=-2) as it:
    it.add(plane_x(33.68, 5.6, 8.2, 20, 66, "#eef0f6", ' stroke="#38d9c0" stroke-width="1.5"'))
    for r, txt in enumerate(["Sprint 4 · hedefler", "Demo · Cuma", "Yeni stajyerler →"]):
        X, Y = P(33.68, 8.0, 58 - r * 12)
        it.add(f'<text transform="matrix(1,-0.5,0,1,{X:.1f},{Y:.1f})" font-family="Inter, sans-serif" font-size="7" font-weight="600" fill="{["#1f6b5e", "#b24a3a", "#2a3a6a"][r]}">{txt}</text>')
obst(33.6, 5.6, 33.8, 8.2)
wall_sign_right(34.4, 43.0, 124, 138, "NEXA · STAJYER EKİBİ", "#38d9c0", 11)
team_room(44.3, 0.2, 56.0, 9.2, "FELLOWSHIP", "#aab3d9", [
    (46.4, 2.2, 5, [("gozde", "dual"), ("tuana", "dual"), (None, "dual"), ("forge", "triple"), ("kernel", "triple")],
                   [("kutay", "dual"), ("mustafa", "dual"), (None, "dual"), ("patch", "dual"), ("socket", "dual")], "fel"),
    (46.4, 6.1, 5, [("pixel", "dual"), ("palette", "dual"), ("ledger", "dual"), ("signal", "single"), (None, "dual")],
                   [("docker", "triple"), ("sentinel", "triple"), (None, "dual"), (None, "dual"), (None, "dual")], "fel2")],
    "fellow", door_left=None, door_bottom=(44.9, 46.1), nook=(55.2, 5.0))
wall_sign_right(45.4, 55.0, 124, 138, "FELLOWSHIP · GENEL OFİS", "#aab3d9", 10)

# Band B
# Bursiyerler: Mehmet and Emirhan in their rooms, the fireplace + cat corner between them, no name signs
private_room(0.3, 10.0, 5.1, 18.2, "mehmet", "#ff8a5b", ["atlas"])
cat_corner(5.5, 10.0, 10.3, 18.2)
private_room(10.7, 10.0, 15.5, 18.2, "emirhan", "#5be3a0", ["nova"])
wall_sign_left(17.6, 11.0, 108, 126, "BURSİYERLER", "#ff9f6b", 12)
meeting_room(17.1, 10.0, 22.1, 18.2, "t2", "#ffb547", "TOPLANTI 2")
meeting_room(22.5, 10.0, 31.4, 18.2, "board", "#a99cff", "BOARDROOM", per_side=5)
war_room(31.8, 10.0, 44.0, 18.2)
research_lab(44.6, 10.0, 56.0, 18.2, left_door=False)

# Band C
library(0.3, 20.0, 9.2, 31.6)
wall_sign_left(30.6, 25.0, 104, 122, "LIBRARY · QUIET", "#d29bff", 11)
play_zone(10.8, 20.0, 20.4, 31.6)
lounge(22.0, 20.0, 32.6, 31.6)
gym(33.8, 20.0, 44.0, 31.6)
studio(44.6, 20.0, 56.0, 28.2)
floor_zone(44.6, 28.2, 56.0, 31.6, "#262043", "grid", "#2d2650", 1.0)
round_table(47.6, 29.9, "meet:focus:a", "focus", "x", "#ff9f6b")
round_table(52.0, 29.9, "meet:focus:b", "focus", "x", "#ff9f6b")
glass_x(44.6, 28.2, 31.6, "#ff9f6b", doors=[(29.2, 30.4)])
stand_sign(50.6, 52.8, 28.6, "FOCUS ODASI", "#ff9f6b")

for (x, y, k) in [(9.6, 0.5, 2), (21.0, 0.5, 1), (33.0, 0.5, 2), (9.7, 19.0, 0), (21.1, 19.2, 1), (32.9, 19.2, 0), (0.6, 8.6, 0), (20.9, 9.4, 2), (44.1, 19.0, 1)]:
    plant(x, y, True, k)

# New-year decoration (all c-xmas: shown in December and January only)
garland([P(0.4 + k * 0.8, 0, 137) for k in range(70)])
garland([P(0, 0.4 + k * 0.8, 137) for k in range(40)])
for x in (4.65, 10.0, 15.5, 38.5, 44.2, 50.3):
    wreath_back(x)
xmas_sign_back(29.9, 33.9, 104, 124, "MUTLU YILLAR · 2027", "#ff5a6e", 11)
xmas_tree(31.75, 7.2)    # café corner
xmas_tree(55.25, 7.9)    # fellowship room
gifts(30.7, 7.7)
# Tarçın's favourite spots outside the cat corner
spot("cat:cafe", (24.6, 7.7), None, None, "cat", "cafe")
spot("cat:lounge", (31.0, 26.9), None, None, "cat", "lounge")
spot("cat:play", (15.2, 30.9), None, None, "cat", "play")
spot("cat:lib", (6.0, 26.0), None, None, "cat", "library")

SEAT_AGENT.update({"echo": "studio:pod0", "caption": "studio:pod1", "reel": "studio:edit0", "frame": "studio:edit1"})

for k, p in enumerate([(5.0, 9.0), (15.5, 9.4), (27.0, 9.3), (38.8, 9.5), (50.0, 9.5), (16.3, 14.0), (35.2, 15.0), (41.5, 15.2), (6.0, 19.1), (15.0, 19.2),
                       (27.0, 19.2), (38.0, 19.2), (50.0, 19.2), (21.2, 25.0), (33.2, 25.0), (10.0, 25.0), (43.0, 27.0)]):
    spot(f"walk:{k}", p, None, None, "walk", "corridor")

bigl = [[round(v, 3) for v in fp] + [it.z()] for fp, it in BIG]
for o in OBST:
    if max(o[2] - o[0], o[3] - o[1]) < 0.9: continue
    if any(o[0] - 0.05 <= it.cx <= o[2] + 0.05 and o[1] - 0.05 <= it.cy <= o[3] + 0.05 for _, it in BIG): continue
    cand = [it for it in ITEMS if o[0] - 0.05 <= it.cx <= o[2] + 0.05 and o[1] - 0.05 <= it.cy <= o[3] + 0.05]
    if cand:
        it = max(cand, key=lambda i: i.z()); bigl.append(o + [it.z()])
print("big", len(bigl))
out = {
    "stage": [STAGE_W, STAGE_H], "origin": [OX, OY],
    "floor": f'<svg width="{STAGE_W}" height="{STAGE_H}" viewBox="0 0 {STAGE_W} {STAGE_H}" style="left:0;top:0;z-index:0">'
             + "<defs>" + "".join(f'<g id="{k}">{v}</g>' for v, k in DEFS.items()) + "</defs>" + "".join(WALLART) + "".join(FLOOR) + "</svg>",
    "items": [it.svg() for it in sorted(ITEMS, key=lambda i: i.z())],
    "obst": OBST, "big": bigl, "spots": SPOTS, "roster": ROSTER, "home": SEAT_AGENT, "look": LOOK, "windows": WINDOWS,
}
import os
os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), "out"), exist_ok=True)
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", "campus.json"), "w"))
print("items", len(ITEMS), "obst", len(OBST), "spots", len(SPOTS), "homes", len(SEAT_AGENT), "of", len(ROSTER))
missing = [r[0] for r in ROSTER if r[0] not in SEAT_AGENT]
print("no seat:", missing)
print("bytes", sum(len(s) for s in out["items"]) + len(out["floor"]))
