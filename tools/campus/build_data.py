"""Turns tools/campus/out/campus.json into the two files the site loads:

- public/campus/scene.json : the static isometric scene (one HTML string), fetched at runtime
- src/campus/data.json     : obstacles, spots, roster, zones and minimap data for the engine

Template holes from the generator ({{sky}}, {{pingBall}} ...) become CSS classes, so the
scene is inserted once and the live state is driven from classes on the campus root.
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
d = json.load(open(os.path.join(HERE, "out", "campus.json")))
OX, OY = d["origin"]
SW, SH = d["stage"]


def P(x, y):
    return (OX + (x - y) * 32, OY + (x + y) * 16)


ZONES = [
    ("Görkem · ofis", "#ffd166", (0.3, 0.3, 9.2, 7.4)), ("Görkem · ajanlar", "#ffd166", (9.25, 0.2, 20.8, 9.0)),
    ("Mehmet Sağdıç", "#ff8a5b", (0.3, 10.0, 5.1, 18.2)), ("Kedi köşesi", "#ff9f6b", (5.5, 10.0, 10.3, 18.2)),
    ("Emirhan Kocaker", "#5be3a0", (10.7, 10.0, 15.5, 18.2)), ("Kafe & bar", "#e0b07a", (21.4, 0.0, 32.6, 8.6)),
    ("NEXA stajyer odası", "#38d9c0", (33.6, 0.2, 44.3, 9.2)), ("Fellowship & genel", "#aab3d9", (44.3, 0.2, 56.0, 9.2)),
    ("Toplantı 2", "#ffb547", (17.1, 10.0, 22.1, 18.2)), ("Boardroom", "#a99cff", (22.5, 10.0, 31.4, 18.2)),
    ("War room", "#4cbcff", (31.8, 10.0, 44.0, 18.2)), ("Araştırma lab", "#4fe0c8", (44.6, 10.0, 56.0, 18.2)),
    ("Kütüphane", "#d29bff", (0.3, 20.0, 9.2, 31.6)), ("Oyun alanı", "#ffb547", (10.8, 20.0, 20.4, 31.6)),
    ("Lounge", "#7fd0e0", (22.0, 20.0, 32.6, 31.6)), ("Spor salonu", "#ece35e", (33.8, 20.0, 44.0, 31.6)),
    ("İçerik stüdyosu", "#ff5a6e", (44.6, 20.0, 56.0, 28.2)), ("Focus odası", "#ff9f6b", (44.6, 28.2, 56.0, 31.6)),
]
zones = []
for name, col, r in ZONES:
    X, Y = P((r[0] + r[2]) / 2, (r[1] + r[3]) / 2)
    zones.append({"name": name, "color": col, "r": r, "c": [round(X), round(Y - 20)], "w": round((r[2] - r[0] + r[3] - r[1]) * 32)})

MS = 0.075
MW, MH = round(SW * MS), round(SH * MS)


def mp(x, y):
    X, Y = P(x, y)
    return [round(X * MS, 1), round(Y * MS, 1)]


mini = [{"pts": [mp(0, 0), mp(56, 0), mp(56, 32), mp(0, 32)], "color": "#2a3260", "base": True}]
for name, col, r in ZONES:
    mini.append({"pts": [mp(r[0], r[1]), mp(r[2], r[1]), mp(r[2], r[3]), mp(r[0], r[3])], "color": col})

data = {"origin": d["origin"], "stage": d["stage"], "map": [56, 32], "mini": {"w": MW, "h": MH, "s": MS, "zones": mini},
        "obst": d["obst"], "big": d["big"], "spots": d["spots"], "roster": d["roster"], "home": d["home"], "look": d["look"], "zones": zones,
        "windows": d["windows"]}


def add_class(tag, cls):
    if re.search(r'\sclass="', tag):
        return re.sub(r'\sclass="([^"]*)"', lambda m: f' class="{(m.group(1) + " " + cls).strip()}"', tag, count=1)
    return re.sub(r"^<(\w+)", lambda m: f'<{m.group(1)} class="{cls}"', tag)


def transform(html):
    def fix(m):
        tag = m.group(0)
        if "{{" not in tag:
            return tag
        if 'fill="{{sky}}"' in tag:
            tag = add_class(tag.replace(' fill="{{sky}}"', ""), "c-sky")
        if 'opacity="{{cityLights}}"' in tag:
            tag = add_class(tag.replace(' opacity="{{cityLights}}"', ""), "c-city")
        if 'opacity="{{lampGlow}}"' in tag:
            tag = add_class(tag.replace(' opacity="{{lampGlow}}"', ""), "c-lamp")
        tag = tag.replace('class="{{pingBall}}"', 'class="c-ball"').replace('class="{{bagClass}}"', 'class="c-bag"')
        tag = re.sub(r'class="\{\{belt(\d)\}\}"', lambda m: f'class="c-belt c-belt{m.group(1)}"', tag)
        tag = re.sub(r'class="\{\{arcade(\d)\}\}" opacity="\{\{arcadeOp\d\}\}"', lambda m: f'class="c-arcade c-arcade{m.group(1)}"', tag)
        return tag
    out = re.sub(r"<[^<>]+>", fix, html)
    assert "{{" not in out, out[out.index("{{") - 200: out.index("{{") + 100]
    # smaller file, same drawing: empty shapes self-close (valid inside <svg>), 12.0 -> 12
    out = re.sub(r"<(polygon|line|rect|circle|ellipse|path|use)((?:\s[^<>]*?)?)></\1>", r"<\1\2/>", out)
    out = re.sub(r"(?<=\d)\.0(?!\d)", "", out)
    return out


scene = transform(d["floor"] + "".join(d["items"]))
os.makedirs(os.path.join(ROOT, "public", "campus"), exist_ok=True)
json.dump({"stage": [SW, SH], "html": scene}, open(os.path.join(ROOT, "public", "campus", "scene.json"), "w"), ensure_ascii=False)
json.dump(data, open(os.path.join(ROOT, "src", "campus", "data.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print("scene bytes", len(scene), "data bytes", len(json.dumps(data)))
