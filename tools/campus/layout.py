# NEXA LAB ofis v2 — yerleşim verisi (kampüs üreteci campus.py bunu çizer).
# Kaynak: NEXA_LAB_ofis_v2 tasarımı (Claude, kaynak/layout_def.py). Gerçek kadroya göre düzeltildi:
#  - [Ajan 6/7/8] -> Scholar, Chrono, Coach; Signal = topluluk
#  - kesik kalan ortak ajanlar eklendi: Docker, Sentinel (war room), içerik ajanları (stüdyo), araştırma ajanları (lab)
#  - War room ikiye bölündü: arkada war room, önde İçerik stüdyosu
#  - Ön soldaki altı oda proje odası: her ürünün ve NEXA-Bench'in ortak çalışma odası; masaların sabit sahibi yok
# Koordinatlar karo cinsinden; başlangıç arka-sol köşe; x sağ-aşağı, y sol-aşağı. Eşyalarda x/y ayak izinin MERKEZİ,
# w/d dünya eksenlerinde genişlik/derinlik, h piksel. facing: oturanın / eşya ön yüzünün baktığı yön (+y, -y, +x, -x).
import math

W, D = 64, 44
DIRV = {"+y": (0, 1), "-y": (0, -1), "+x": (1, 0), "-x": (-1, 0)}

ROOMS, FURN, SEATS, DESKS, SIGNS, WINDOWS, ZONES = [], [], [], [], [], [], []
_cnt = {}


def room(id, name, rect, color, doors, floor="grid"):
    """name = kampüsteki bölge adı (oda kartı, filtre, ROOM_INFO anahtarı)."""
    ROOMS.append({"id": id, "name": name, "rect": rect, "color": color, "doors": doors, "floor": floor})


def door(side, a, b):
    return (side, a, b)


def F(type, room, x, y, w, d, h, facing="+y", seasonal=False, z=0, **kw):
    f = {"type": type, "room": room, "x": x, "y": y, "w": w, "d": d, "h": h, "facing": facing, "seasonal": seasonal, "z": z}
    f.update(kw)
    FURN.append(f)
    return f


def seat(key, x, y, facing, on=None, zone=""):
    """on: üstünde oturulan eşya (chair, stool, sofa, armchair, pouf, bench, bike, treadmill, cat_tree) ya da None (ayakta)."""
    SEATS.append({"key": key, "x": x, "y": y, "facing": facing, "on": on, "zone": zone})
    return key


def nkey(prefix):
    n = _cnt.get(prefix, 0)
    _cnt[prefix] = n + 1
    return f"{prefix}{n}"


def chair(key, room, x, y, facing, t="chair"):
    F(t, room, x, y, 0.5, 0.5, 34 if t == "chair" else 24, facing)
    return seat(key, x, y, facing, t, room)


def station(owner, room, x, y, facing, setup="dual", w=1.6, d=0.8, boss=False, key=None):
    """Masa + sandalye. facing = oturanın baktığı yön (monitörler o tarafta)."""
    dx, dy = DIRV[facing]
    fw, fd = (w, d) if facing in ("+y", "-y") else (d, w)
    off = d / 2 + 0.33
    key = key or nkey(f"seat:{room}:")
    F("boss_desk" if boss else "desk", room, x, y, fw, fd, 26, facing, setup=setup, seat=key, owner=owner)
    chair(key, room, round(x - dx * off, 3), round(y - dy * off, 3), facing)
    DESKS.append({"owner": owner, "room": room, "seat": key})
    return key


def sign(text, wall, a, b, color, seasonal=False, z=(114, 140), edge_y=None, hide_seasonal=False, size=11):
    SIGNS.append({"text": text, "wall": wall, "from": a, "to": b, "color": color, "seasonal": seasonal, "z": z,
                  "edge_y": edge_y, "hide_seasonal": hide_seasonal, "size": size})


# ============================================================ ODALAR
# Arka sıra (pencereli) y 0..12
room("gorkem", "Görkem · ofis", (0, 0, 7, 12), "#e8b64c", [door("right", 5.0, 6.5), door("bottom", 2.0, 3.5)], "planks")
room("yaver", "Yaver", (7, 0, 13, 12), "#f0c75e", [door("left", 5.0, 6.5), door("bottom", 9.5, 11.0)], "planks")
room("kedi", "Kedi köşesi", (13, 0, 21, 12), "#e07a4f", [door("bottom", 16.0, 17.5)], "planks")
room("kafe", "Kafe & bar", (21, 0, 33, 12), "#e0b07a", [door("bottom", 24.5, 26.5), door("bottom", 28.0, 30.0)], "checker")
room("lounge", "Lounge", (33, 0, 41, 12), "#c78bd6", [door("bottom", 33.8, 35.3)], "planks")
room("boardroom", "Boardroom", (41, 0, 52, 12), "#6aa7ff", [door("bottom", 45.5, 47.0)])
room("kutuphane", "Kütüphane", (52, 0, 64, 12), "#8fbf8a", [door("bottom", 55.0, 56.5)], "planks")
# Orta sıra y 14..27
room("ajanlar", "Görkem · ajanlar", (0, 14, 14, 27), "#f2a65a", [door("top", 6.0, 8.0), door("bottom", 2.5, 4.0)])
room("toplanti", "Toplantı odası", (14, 14, 22, 27), "#5ec8d8", [door("top", 16.2, 17.7)])
room("stajyer", "NEXA stajyer odası", (22, 14, 30, 27), "#7bd389", [door("top", 28.0, 29.5), door("bottom", 25.0, 26.5)])
room("fellowship", "Fellowship & genel", (32, 14, 50, 27), "#b48cff",
     [door("top", 34.6, 36.1), door("top", 44.0, 45.5), door("left", 20.0, 21.5), door("bottom", 39.0, 40.5)])
room("warroom", "War room", (50, 14, 62, 21), "#ff6b6b", [door("right", 16.0, 17.6)])
room("studyo", "İçerik stüdyosu", (50, 21, 62, 27), "#ff5a8a", [door("bottom", 55.2, 56.8), door("right", 23.4, 25.0)])
# Ön sıra y 29..44: proje odaları (2x3 oda), oyun, spor, lab
BX = [(0, 9), (9, 18), (18, 27)]
PROJECTS = [("uygulama", "Uygulama atölyesi", "#a273ff"), ("otomasyon", "Otomasyon atölyesi", "#8fc3e6"),
            ("ajan", "Ajan atölyesi", "#ff9a4d"), ("prototip", "Prototip atölyesi", "#e8683a"),
            ("tasarim", "Tasarım atölyesi", "#e0bd74"), ("bench", "NEXA-Bench", "#6fd3b0")]
for i, (pid, zname, color) in enumerate(PROJECTS):
    x0, x1 = BX[i % 3]
    y0, y1 = (29, 35.5) if i < 3 else (37.5, 44)
    room(f"oda_{pid}", zname, (x0, y0, x1, y1), color, [door("top", x0 + 1.2, x0 + 2.7)], "planks")
room("oyun", "Oyun alanı", (29, 29, 44, 37), "#ffd166", [door("top", 35.2, 37.0), door("left", 31.0, 32.5), door("bottom", 41.0, 42.5)])
room("amfi", "Amfi", (29, 37, 44, 44), "#f4a259", [door("top", 41.0, 42.5), door("left", 40.6, 42.1)], "planks")
room("spor", "Spor salonu", (44, 29, 54, 44), "#4ecdc4", [door("top", 51.0, 52.5)])
room("lab", "Araştırma lab", (54, 29, 64, 44), "#57a0ff", [door("top", 58.2, 59.7)])

CORRIDORS = [(0, 12, 64, 14), (0, 27, 64, 29), (30, 14, 32, 27), (62, 14, 64, 27), (0, 35.5, 27, 37.5), (27, 29, 29, 44)]

# ============================================================ PENCERELER (arka duvar)
for a, b in [(0.8, 2.6), (4.4, 6.2), (7.8, 9.4), (11.0, 12.4), (13.6, 15.0), (19.4, 20.6),
             (21.8, 27.2), (34.0, 36.2), (37.6, 40.2), (41.6, 44.4), (48.6, 51.4), (52.8, 55.6),
             (56.6, 59.4), (60.4, 63.2)]:
    WINDOWS.append((a, b))

# ============================================================ GÖRKEM
station("gorkem", "gorkem", 3.5, 4.4, "+y", "triple", w=2.4, d=1.1, boss=True, key="seat:gorkem")
F("desk_lamp", "gorkem", 4.5, 4.1, 0.2, 0.2, 14, z=26)
chair("visit:gorkem:0", "gorkem", 2.9, 6.1, "-y")
chair("visit:gorkem:1", "gorkem", 4.1, 6.1, "-y")
F("bookshelf", "gorkem", 0.35, 8.6, 0.6, 3.0, 72, "+x")
F("rug", "gorkem", 3.6, 9.6, 3.6, 2.4, 1, color="#7a5a2a")
F("sofa", "gorkem", 3.6, 10.9, 3.0, 0.95, 30, "-y")
for k, sx in enumerate((2.8, 4.4)):
    seat(f"sofa:gorkem:{k}", sx, 10.75, "-y", "sofa", "gorkem")
F("coffee_table", "gorkem", 3.6, 9.2, 1.4, 0.7, 14)
F("plant", "gorkem", 6.4, 0.7, 0.6, 0.6, 46)
F("plant", "gorkem", 0.6, 11.3, 0.6, 0.6, 46)
F("xmas_tree", "gorkem", 6.2, 11.0, 0.9, 0.9, 70, seasonal=True)

# ============================================================ YAVER
station("yaver", "yaver", 10.0, 4.4, "+y", "triple", w=2.2, d=1.0, boss=True, key="seat:yaver")
F("desk_lamp", "yaver", 11.0, 4.1, 0.2, 0.2, 14, z=26)
F("kanban", "yaver", 7.3, 8.0, 0.25, 2.4, 70, "+x", notes=["Bugün", "Görev dağıtımı", "Takip"])
F("round_table", "yaver", 9.6, 9.4, 1.0, 1.0, 26)
chair("visit:yaver:0", "yaver", 8.75, 9.4, "+x")
chair("visit:yaver:1", "yaver", 10.45, 9.4, "-x")
F("plant", "yaver", 7.6, 0.7, 0.6, 0.6, 46)
F("plant", "yaver", 12.4, 11.3, 0.6, 0.6, 46)

# altın görev hattı: Görkem'in masası -> bağlantı kapısı -> Yaver -> koridor -> ajanların standup çemberi
GOLD_PATH = [(3.5, 7.4), (5.8, 7.4), (5.8, 5.75), (8.2, 5.75), (8.2, 7.2), (10.25, 7.2), (10.25, 13.0), (7.0, 13.0), (7.0, 22.6)]

# ============================================================ KEDİ KÖŞESİ (Tarçın'ın evi)
F("fireplace", "kedi", 17.0, 0.45, 3.0, 0.9, 64, "+y")
F("stockings", "kedi", 17.0, 0.95, 2.4, 0.1, 10, "+y", seasonal=True, z=44)
F("rug", "kedi", 17.0, 3.4, 4.4, 3.6, 1, color="#9b3d2e")
F("cat_bed", "kedi", 17.0, 1.75, 0.9, 0.7, 8)
seat("cat:tarcin:bed", 17.0, 1.75, "+y", None, "kedi")
F("cat_tree", "kedi", 20.2, 1.0, 1.1, 1.1, 96)
seat("cat:tarcin:tree", 20.2, 1.0, "-x", "cat_tree", "kedi")
F("cat_bowls", "kedi", 14.0, 10.9, 0.8, 0.4, 4)
seat("cat:tarcin:bowl", 14.0, 10.4, "+y", None, "kedi")
F("yarn_ball", "kedi", 18.9, 3.5, 0.25, 0.25, 6)
F("sofa", "kedi", 17.0, 7.2, 3.6, 1.0, 30, "-y", color=("#a84a4a", "#963e3e", "#7a3030", "#6a2828"))
for k, sx in enumerate((15.8, 17.0, 18.2)):
    seat(f"cozy:{k}", sx, 7.05, "-y", "sofa", "kedi")
F("coffee_table", "kedi", 17.0, 5.0, 1.6, 0.8, 14, items="cocoa")
F("armchair", "kedi", 14.4, 3.6, 1.0, 1.0, 30, "+x")
seat("cozy:arm", 14.4, 3.6, "+x", "armchair", "kedi")
F("floor_lamp", "kedi", 14.1, 1.0, 0.4, 0.4, 70)
F("plant", "kedi", 20.4, 11.3, 0.6, 0.6, 46)
F("xmas_tree", "kedi", 20.2, 9.6, 1.0, 1.0, 74, seasonal=True)

# ============================================================ KAFE & BAR
F("counter", "kafe", 24.6, 0.45, 5.6, 0.9, 30)
F("coffee_machine", "kafe", 23.0, 0.45, 0.7, 0.6, 22, z=30)
F("coffee_machine", "kafe", 24.2, 0.45, 0.7, 0.6, 22, z=30)
F("cocoa_pots", "kafe", 26.4, 0.45, 1.0, 0.5, 8, z=30, seasonal=True)
F("fridge", "kafe", 28.4, 0.45, 0.9, 0.8, 74)
F("fridge", "kafe", 29.4, 0.45, 0.9, 0.8, 74, drinks=True)
F("pastry_case", "kafe", 31.4, 0.5, 2.2, 0.9, 34)
F("barista_island", "kafe", 25.0, 3.6, 4.0, 1.0, 30)
seat("coffee:counter0", 25.0, 2.55, "+y", None, "kafe")
for k, sx in enumerate((23.6, 25.0, 26.4)):
    chair(f"coffee:stool{k}", "kafe", sx, 4.55, "-y", t="stool")
for ti, (tx, ty) in enumerate([(23.0, 7.3), (27.0, 7.3), (31.0, 7.3), (22.8, 10.2), (31.6, 10.2)]):
    F("round_table", "kafe", tx, ty, 1.0, 1.0, 26, cups=True)
    chair(f"coffee:t{ti}s0", "kafe", tx - 0.85, ty, "+x")
    chair(f"coffee:t{ti}s1", "kafe", tx + 0.85, ty, "-x")
F("plant", "kafe", 21.6, 11.4, 0.6, 0.6, 46)
F("robot_dock", "kafe", 32.6, 4.4, 0.5, 0.45, 8, "-x", led="#4cc9f0")

# ============================================================ LOUNGE
F("rug", "lounge", 36.6, 5.4, 5.0, 4.0, 1, color="#4a3561")
F("sofa", "lounge", 36.6, 3.2, 3.6, 1.0, 30, "+y", color=("#7a5a9a", "#6a4a8a", "#55407a", "#4a3668"))
for k, sx in enumerate((35.4, 36.6, 37.8)):
    seat(f"lounge:a{k}", sx, 3.35, "+y", "sofa", "lounge")
F("sofa", "lounge", 36.6, 7.6, 3.6, 1.0, 30, "-y", color=("#7a5a9a", "#6a4a8a", "#55407a", "#4a3668"))
for k, sx in enumerate((35.4, 36.6, 37.8)):
    seat(f"lounge:b{k}", sx, 7.45, "-y", "sofa", "lounge")
F("coffee_table", "lounge", 36.6, 5.4, 2.2, 1.0, 14, items="bowl")
F("bar_cart", "lounge", 39.9, 1.6, 0.9, 0.6, 30)
F("armchair", "lounge", 39.9, 5.4, 1.0, 1.0, 30, "-x", color=("#7a5a9a", "#6a4a8a", "#55407a", "#4a3668"))
seat("lounge:arm", 39.9, 5.4, "-x", "armchair", "lounge")
F("floor_lamp", "lounge", 33.7, 1.0, 0.4, 0.4, 70)
F("plant", "lounge", 33.6, 9.4, 0.6, 0.6, 46)
# büyük çam ağacı + hediyeler (yılbaşı)
F("xmas_tree", "lounge", 39.4, 9.9, 2.2, 2.2, 150, seasonal=True)
for gx, gy, gw, gd in [(37.95, 10.9, 0.5, 0.45), (38.3, 11.55, 0.55, 0.4), (39.2, 11.55, 0.5, 0.45),
                       (40.1, 11.5, 0.6, 0.45), (40.75, 10.6, 0.4, 0.5), (40.75, 9.6, 0.4, 0.45)]:
    F("gifts", "lounge", gx, gy, gw, gd, 12, seasonal=True)

# ============================================================ BOARDROOM
F("screen_wall", "boardroom", 46.5, 0.25, 3.6, 0.2, 60, "+y", z=40)
F("long_table", "boardroom", 46.5, 5.7, 6.4, 1.4, 26)
for k, sx in enumerate((44.2, 45.7, 47.3, 48.8)):
    chair(f"meet:board:a{k}", "boardroom", sx, 4.55, "+y")
    chair(f"meet:board:b{k}", "boardroom", sx, 6.85, "-y")
chair("meet:board:l", "boardroom", 42.85, 5.7, "+x")
chair("meet:board:r", "boardroom", 50.15, 5.7, "-x")
F("credenza", "boardroom", 46.5, 10.9, 3.0, 0.6, 30)
F("plant", "boardroom", 41.6, 11.3, 0.6, 0.6, 46)
F("plant", "boardroom", 51.4, 11.3, 0.6, 0.6, 46)

# ============================================================ KÜTÜPHANE (Pamuk'un yatağı pencere önünde)
F("cat_bed", "kutuphane", 55.8, 1.0, 0.8, 0.6, 8, color="#5a7a5a")
seat("cat:pamuk:bed", 55.8, 1.0, "+y", None, "kutuphane")
for k, sx in enumerate((54.0, 57.6, 61.2)):
    F("armchair", "kutuphane", sx, 2.2, 1.0, 1.0, 30, "-y", color=("#6a8a6a", "#5a7a5a", "#4a664a", "#3e573e"))
    seat(f"lib:chair{k}", sx, 2.2, "-y", "armchair", "kutuphane")
    F("floor_lamp", "kutuphane", sx + 0.95, 1.6, 0.35, 0.35, 66)
F("bookshelf", "kutuphane", 55.0, 6.1, 2.8, 0.6, 74, "+y")
F("bookshelf", "kutuphane", 61.6, 6.1, 3.6, 0.6, 74, "+y")
F("bookshelf", "kutuphane", 63.6, 9.5, 0.6, 3.0, 74, "-x")
F("long_table", "kutuphane", 59.6, 9.6, 2.4, 1.2, 26, lamps=True)
for k, sx in enumerate((59.0, 60.2)):
    chair(f"meet:focus:a{k}", "kutuphane", sx, 8.6, "+y")
    chair(f"meet:focus:b{k}", "kutuphane", sx, 10.6, "-y")
F("plant", "kutuphane", 52.6, 11.3, 0.6, 0.6, 46)

# ============================================================ GÖRKEM'İN AJANLARI
GORKEM_AGENTS = ["mentor", "venture", "metrics", "creator", "buddy", "scholar", "chrono", "coach"]
pods = [(3.2, 18.6, "+y"), (4.8, 18.6, "+y"), (3.2, 19.4, "-y"), (4.8, 19.4, "-y"),
        (9.2, 18.6, "+y"), (10.8, 18.6, "+y"), (9.2, 19.4, "-y"), (10.8, 19.4, "-y")]
for aid, (px, py, pf) in zip(GORKEM_AGENTS, pods):
    station(aid, "ajanlar", px, py, pf, "dual")
F("wall_screen", "ajanlar", 0.12, 19.0, 0.2, 3.4, 46, "+x", z=50)
# Strateji masası: Görkem + Yaver + 8 ajan = 10 kişi (engine: meet:standup:*)
F("long_table", "ajanlar", 7.0, 24.3, 4.4, 1.4, 26)
_k = 0
for sx in (5.5, 6.5, 7.5, 8.5):
    chair(f"meet:standup:{_k}", "ajanlar", sx, 23.15, "+y"); _k += 1
    chair(f"meet:standup:{_k}", "ajanlar", sx, 25.45, "-y"); _k += 1
chair(f"meet:standup:{_k}", "ajanlar", 4.35, 24.3, "+x"); _k += 1
chair(f"meet:standup:{_k}", "ajanlar", 9.65, 24.3, "-x")
F("wall_screen", "ajanlar", 0.12, 24.3, 0.2, 3.0, 46, "+x", z=50)
# Görkem ve Yaver'in ajanlarla ayakta konuştuğu noktalar (engine: mine:talk0..3 = scholar, chrono, coach, mentor)
TALK = {"mine:talk0": "scholar", "mine:talk1": "chrono", "mine:talk2": "coach", "mine:talk3": "mentor"}
F("plant", "ajanlar", 0.6, 26.4, 0.6, 0.6, 46)
F("plant", "ajanlar", 13.4, 14.6, 0.6, 0.6, 46)
F("plant", "ajanlar", 13.4, 26.4, 0.6, 0.6, 46)

# ============================================================ TOPLANTI ODASI
F("long_table", "toplanti", 18.0, 20.4, 1.4, 4.2, 26)
for k, sy in enumerate((19.0, 20.4, 21.8)):
    chair(f"meet:t2:l{k}", "toplanti", 16.85, sy, "+x")
    chair(f"meet:t2:r{k}", "toplanti", 19.15, sy, "-x")
chair("meet:t2:top", "toplanti", 18.0, 17.75, "+y")
chair("meet:t2:bot", "toplanti", 18.0, 23.05, "-y")
F("tv", "toplanti", 18.0, 26.5, 2.4, 0.4, 56, "-y")
F("plant", "toplanti", 14.6, 14.6, 0.6, 0.6, 46)
F("plant", "toplanti", 21.4, 26.4, 0.6, 0.6, 46)

# ============================================================ STAJYER
for sid, (px, py, pf) in zip(["kaan", "sedat", None, None], [(24.4, 16.8, "+y"), (26.0, 16.8, "+y"), (24.4, 17.6, "-y"), (26.0, 17.6, "-y")]):
    station(sid, "stajyer", px, py, pf, "dual" if sid else "single")
F("long_table", "stajyer", 26.0, 22.2, 4.6, 1.2, 26)
for k, sx in enumerate((24.4, 26.0, 27.6)):
    chair(f"meet:nexa:a{k}", "stajyer", sx, 21.15, "+y")
    chair(f"meet:nexa:b{k}", "stajyer", sx, 23.25, "-y")
F("whiteboard", "stajyer", 22.35, 22.2, 0.25, 2.6, 72, "+x", notes=["Sprint · hedefler", "Demo · Cuma", "Sunum · Pazar"])
F("plant", "stajyer", 29.4, 26.4, 0.6, 0.6, 46)


# ============================================================ FELLOWSHIP & GENEL OFİS
def pod6(x0, yc):
    return [(x0 + 0.8 + i * 1.6, yc - 0.4, "+y") for i in range(3)] + [(x0 + 0.8 + i * 1.6, yc + 0.4, "-y") for i in range(3)]


podA, podB, podC = pod6(33.8, 18.0), pod6(40.4, 18.0), pod6(33.8, 23.4)
for oid, p in zip(["forge", "kernel", "patch", "socket", "pixel", "palette"], podA):
    station(oid, "fellowship", *p, setup="dual")
for oid, p in zip(["gozde", "tuana", "kutay", "mustafa", "ledger", "signal"], podB):
    station(oid, "fellowship", *p, setup="dual")
# son üç masa yeni fellow'lar için boş
for oid, p in zip(["elif", "duygu", "alper", None, None, None], podC):
    station(oid, "fellowship", *p, setup="dual" if oid else "single")
F("round_table", "fellowship", 47.6, 23.6, 1.1, 1.1, 26)
chair("meet:fellow:0", "fellowship", 46.7, 23.6, "+x")
chair("meet:fellow:1", "fellowship", 48.5, 23.6, "-x")
chair("meet:fellow:2", "fellowship", 47.6, 22.7, "+y")
F("whiteboard", "fellowship", 32.35, 18.0, 0.25, 2.6, 72, "+x", notes=["Fellowship · hafta", "Okuma listesi", "Repo incelemesi"])
F("plant", "fellowship", 32.6, 26.4, 0.6, 0.6, 46)
F("plant", "fellowship", 49.4, 26.4, 0.6, 0.6, 46)
F("plant", "fellowship", 49.4, 14.6, 0.6, 0.6, 46)

# ============================================================ WAR ROOM (y 14..21)
F("screen_wall", "warroom", 56.0, 14.9, 10.0, 0.3, 70, "+y", z=18, ops=True)
for k, sx in enumerate((52.4, 54.6, 57.4, 59.6)):
    seat(f"war:stand{k}", sx, 16.6, "-y", None, "warroom")
for oid, px in zip(["docker", "sentinel", None, None], (52.2, 54.4, 57.6, 59.8)):
    station(oid, "warroom", px, 18.4, "-y", "dual")
F("plant", "warroom", 61.4, 20.4, 0.6, 0.6, 46)

# ============================================================ İÇERİK STÜDYOSU (y 21..27)
F("rug", "studyo", 53.4, 24.2, 3.4, 3.0, 1, color="#3a1f3a")
F("podcast_table", "studyo", 53.4, 24.2, 1.3, 1.3, 24)
chair("studio:pod0", "studyo", 52.35, 24.2, "+x")
chair("studio:pod1", "studyo", 54.45, 24.2, "-x")
chair("studio:pod2", "studyo", 53.4, 23.15, "+y")
F("green_screen", "studyo", 50.35, 23.4, 0.2, 3.0, 84, "+x")
F("ring_light", "studyo", 51.4, 22.0, 0.3, 0.3, 70)
F("camera", "studyo", 51.6, 26.0, 0.5, 0.5, 46)
for oid, px in zip(["caption", "frame", "reel"], (57.4, 59.2, 61.0)):
    station(oid, "studyo", px, 22.2, "-y", "dual", key=nkey("studio:desk"))
F("onair", "studyo", 59.2, 26.6, 2.2, 0.2, 40, "-y")

# ============================================================ PROJE ODALARI (her projenin ortak çalışma odası)
for i, (pid, zname, color) in enumerate(PROJECTS):
    x0, _ = BX[i % 3]
    y0 = 29 if i < 3 else 37.5
    rid = f"oda_{pid}"
    station(None, rid, x0 + 6.4, y0 + 2.5, "+y", "triple", w=2.2, d=1.0, boss=True, key=f"seat:{pid}")
    F("desk_lamp", rid, x0 + 7.2, y0 + 2.2, 0.2, 0.2, 14, z=26)
    station(None, rid, x0 + 7.6, y0 + 5.1, "-x", "dual", key=f"seat:{pid}:b")
    F("round_table", rid, x0 + 3.6, y0 + 2.3, 0.9, 0.9, 26)
    chair(f"meet:{pid}:0", rid, x0 + 2.8, y0 + 2.3, "+x")
    chair(f"meet:{pid}:1", rid, x0 + 4.4, y0 + 2.3, "-x")
    F("rug", rid, x0 + 3.4, y0 + 4.2, 3.6, 2.6, 1, color="#5a2f4a")
    F("sofa", rid, x0 + 3.0, y0 + 5.85, 2.6, 0.9, 30, "-y", color=("#a85a7a", "#964e6e", "#7a3f5a", "#6a344e"))
    for k, sx in enumerate((x0 + 2.4, x0 + 3.6)):
        seat(f"sofa:{pid}:{k}", sx, y0 + 5.7, "-y", "sofa", rid)
    F("bookshelf", rid, x0 + 0.4, y0 + 3.3, 0.6, 2.4, 72, "+x")
    F("plant", rid, x0 + 8.5, y0 + 0.6, 0.6, 0.6, 46)

# ============================================================ OYUN ALANI (y 29..37)
F("pingpong_table", "oyun", 32.4, 31.6, 2.7, 1.5, 26)
seat("play:pingL", 30.45, 31.6, "+x", None, "oyun")
seat("play:pingR", 34.35, 31.6, "-x", None, "oyun")
F("foosball", "oyun", 39.8, 31.0, 1.4, 0.8, 30)
seat("play:fooA", 39.8, 30.2, "+y", None, "oyun")
seat("play:fooB", 39.8, 31.8, "-y", None, "oyun")
for k, ay in enumerate((30.9, 32.0, 33.1)):
    F("arcade", "oyun", 43.4, ay, 0.8, 0.9, 74, "-x", k=k)
    seat(f"play:arcade{k}", 42.55, ay, "+x", None, "oyun")
F("air_hockey", "oyun", 38.6, 35.2, 1.8, 1.0, 26)
seat("play:hockL", 37.3, 35.2, "+x", None, "oyun")
seat("play:hockR", 39.9, 35.2, "-x", None, "oyun")
F("aquarium", "oyun", 29.4, 35.0, 0.7, 2.4, 52, "+x")
seat("play:fish0", 30.4, 34.4, "-x", None, "oyun")
seat("play:fish1", 30.4, 35.6, "-x", None, "oyun")
F("rug", "oyun", 33.6, 35.6, 3.2, 1.8, 1, color="#6b4a1a")
F("tv", "oyun", 33.6, 34.3, 2.4, 0.4, 56, "+y")
for k, sx in enumerate((32.5, 33.6, 34.7)):
    F("pouf", "oyun", sx, 36.1, 0.6, 0.6, 14, k=k)
    seat(f"play:bean{k}", sx, 36.1, "-y", "pouf", "oyun")
F("cat_tree", "oyun", 43.3, 36.3, 1.0, 1.0, 96)
seat("cat:fistik:tree", 43.3, 36.3, "-x", "cat_tree", "oyun")
F("robot_dock", "oyun", 43.5, 30.0, 0.5, 0.45, 8, "-x", led="#ff6b6b")

# ============================================================ AMFİ (y 37..44) — genel toplantı, pazar sunumları, demo günü
F("screen_wall", "amfi", 36.4, 37.35, 5.0, 0.25, 54, "+y", z=18, stage=True)
F("rug", "amfi", 36.4, 38.5, 6.0, 1.3, 1, color="#3a2a52")
F("standup_table", "amfi", 39.6, 38.4, 0.6, 0.6, 36)
seat("meet:amfi:spk", 39.6, 38.95, "+y", None, "amfi")
_k = 0
for ry in (40.0, 41.4, 42.8):
    for rx in (31.4, 32.4, 33.4, 34.4, 38.4, 39.4, 40.4, 41.4):
        chair(f"meet:amfi:{_k}", "amfi", rx, ry, "-y"); _k += 1
F("plant", "amfi", 43.4, 43.4, 0.6, 0.6, 46)
F("plant", "amfi", 29.6, 43.4, 0.6, 0.6, 46)

# ============================================================ SPOR SALONU
for k, tx in enumerate((45.6, 47.2, 48.8)):
    F("treadmill", "spor", tx, 33.2, 0.9, 2.0, 30, "-y", k=k)
    seat(f"gym:tread{k}", tx, 33.6, "-y", "treadmill", "spor")
F("weight_rack", "spor", 52.9, 39.5, 0.7, 2.6, 50, "-x")
F("bench", "spor", 50.4, 39.5, 1.6, 0.6, 16)
seat("gym:bench", 50.4, 39.5, "+y", "bench", "spor")
for k, by in enumerate((38.2, 40.4)):
    F("bike", "spor", 46.0, by, 1.2, 0.5, 34, "+x")
    seat(f"gym:bike{k}", 46.0, by, "+x", "bike", "spor")
for k, mx in enumerate((49.0, 51.0)):
    F("yoga_mat", "spor", mx, 42.6, 0.8, 1.8, 1, color="#2fb7a8" if k == 0 else "#e06a8a")
    seat(f"gym:mat{k}", mx, 42.6, "-y", None, "spor")
F("water_cooler", "spor", 53.4, 30.0, 0.5, 0.5, 44)
F("robot_dock", "spor", 53.5, 31.0, 0.5, 0.45, 8, "-x", led="#ffd166")

# ============================================================ ARAŞTIRMA LAB
for rx in (55.6, 56.4, 57.2, 58.0, 60.4, 61.2, 62.0, 62.8):
    F("server_rack", "lab", rx, 33.0, 0.8, 1.0, 86, "+y")
for rx in (55.6, 56.4, 57.2, 58.0, 60.4, 61.2, 62.0, 62.8):
    F("server_rack", "lab", rx, 36.6, 0.8, 1.0, 86, "-y")
for k, sx in enumerate((56.0, 57.6, 60.6, 62.2)):
    seat(f"lab:rack{k}", sx, 34.8, "+y", None, "lab")
for oid, px in zip(["tensor", "gradient", "sigma", "quark", "neuron"], (55.6, 57.3, 59.0, 60.7, 62.4)):
    station(oid, "lab", px, 41.6, "+y", "triple" if oid == "tensor" else "dual")
F("plant", "lab", 54.6, 43.4, 0.6, 0.6, 46)

# ============================================================ TABELALAR
sign("NEXA", "back", 1.0, 6.0, "#e8b64c", z=(114, 140), size=19)
sign("YAVER", "back", 8.0, 12.0, "#f0c75e", size=16)
sign("TARÇIN'IN EVİ", "back", 14.6, 19.4, "#ff9a62", z=(116, 136), size=13)
sign("CAFE · BAR", "back", 22.6, 27.4, "#e0b07a", size=15)
sign("SICAK ÇİKOLATA", "back", 29.0, 32.8, "#ff8a5c", seasonal=True, z=(84, 104), size=11)
sign("LOUNGE", "back", 34.6, 39.4, "#c78bd6", hide_seasonal=True, size=16)
sign("MUTLU YILLAR · 2027", "back", 33.6, 40.6, "#ff4d6d", seasonal=True, z=(116, 140), size=15)
sign("LOUNGE", "glass", 35.8, 40.6, "#c78bd6", seasonal=True, edge_y=12, z=(68, 86), size=11)
sign("BOARDROOM", "back", 42.6, 50.4, "#6aa7ff", size=16)
sign("KÜTÜPHANE", "back", 53.6, 62.4, "#8fbf8a", size=16)
sign("NEXA EKİP", "left", 25.5, 15.5, "#f2a65a", z=(106, 128), size=15)
sign("NEXA PROJELER", "left", 43.0, 30.0, "#8fd0ff", z=(106, 128), size=15)
for txt, col, a, b, ey in [("TOPLANTI", "#5ec8d8", 14.6, 21.4, 14), ("STAJYER", "#7bd389", 22.4, 27.6, 14),
                           ("FELLOWSHIP", "#b48cff", 36.6, 43.6, 14), ("WAR ROOM", "#ff6b6b", 51.0, 56.0, 14),
                           ("STÜDYO", "#ff5a8a", 57.0, 61.0, 21), ("OYUN", "#ffd166", 37.4, 42.0, 29), ("AMFİ", "#f4a259", 30.0, 34.0, 37),
                           ("SPOR", "#4ecdc4", 45.0, 50.4, 29), ("AR-GE LAB", "#57a0ff", 54.4, 57.8, 29)]:
    sign(txt, "glass", a, b, col, edge_y=ey, z=(68, 86), size=11)

# ============================================================ KORİDOR YÜRÜYÜŞ NOKTALARI
WALK = [(2.0, 13.0), (10.0, 13.0), (18.5, 13.0), (26.0, 13.0), (34.0, 13.0), (42.0, 13.0), (50.0, 13.0), (58.0, 13.0), (63.0, 13.2),
        (2.0, 28.0), (12.0, 28.0), (21.0, 28.0), (31.0, 28.0), (38.0, 28.0), (47.0, 28.0), (56.0, 28.0), (63.0, 28.0),
        (31.0, 17.5), (31.0, 24.0), (63.0, 17.5), (63.0, 24.0), (4.0, 36.5), (13.0, 36.5), (22.0, 36.5), (28.0, 32.0), (28.0, 41.0)]

# ============================================================ MASKOTLAR
# Robot süpürgeler: her birinin şarj istasyonu ve kendi bölgesi (koridor noktaları).
BOTS = [
    {"id": "piril", "name": "Pırıl", "led": "#4cc9f0", "dock": (32.2, 4.4),
     "area": [(29.0, 9.0), (25.5, 9.0), (2.0, 13.0), (20.0, 13.0), (44.0, 13.0), (63.0, 13.0), (27.0, 5.8)]},
    {"id": "isil", "name": "Işıl", "led": "#ffd166", "dock": (53.0, 31.0),
     "area": [(51.75, 30.2), (63.0, 28.0), (63.0, 20.5), (28.0, 28.0), (28.0, 36.5), (2.0, 36.5), (1.0, 28.0)]},
    {"id": "simsek", "name": "Şimşek", "led": "#ff6b6b", "dock": (43.0, 30.0),
     "area": [(37.0, 30.4), (34.6, 30.4), (39.75, 28.0), (39.75, 25.5), (45.0, 25.5), (45.0, 20.75), (31.0, 20.75)]},
]
# Kediler: evleri ve uğradıkları yerler (spot anahtarları).
CATS = [
    {"id": "tarcin", "name": "Tarçın", "color": "#e8893a", "dark": "#b8601e", "belly": "#fde7c8",
     "home": "cat:tarcin:bed", "spots": ["cat:tarcin:bed", "cat:tarcin:tree", "cat:tarcin:bowl", "cat:visit:kafe", "cat:visit:lounge"],
     "desks": True},
    {"id": "pamuk", "name": "Pamuk", "color": "#f2efe9", "dark": "#c9c4ba", "belly": "#ffffff",
     "home": "cat:pamuk:bed", "spots": ["cat:pamuk:bed", "cat:tarcin:bowl", "cat:visit:kutuphane", "cat:visit:lounge"],
     "desks": False},
    {"id": "fistik", "name": "Fıstık", "color": "#8a8f9c", "dark": "#5e626e", "belly": "#c9ccd4",
     "home": "cat:fistik:tree", "spots": ["cat:fistik:tree", "cat:visit:oyun", "cat:visit:spor", "cat:tarcin:tree"],
     "desks": True},
]
seat("cat:visit:kafe", 29.2, 9.6, "+y", None, "kafe")
seat("cat:visit:lounge", 35.4, 10.4, "+y", None, "lounge")
seat("cat:visit:kutuphane", 58.4, 4.4, "+y", None, "kutuphane")
seat("cat:visit:oyun", 36.3, 36.4, "+y", None, "oyun")
seat("cat:visit:spor", 51.6, 35.0, "+y", None, "spor")
