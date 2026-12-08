"""Turns tools/campus/out/campus.json into the two files the site loads:

- public/campus/scene.json : the static isometric scene (one HTML string), fetched at runtime
- src/campus/data.json     : obstacles, spots, roster, zones and minimap data for the engine

Template holes from the generator ({{sky}}, {{pingBall}} ...) become CSS classes, so the
scene is inserted once and the live state is driven from classes on the campus root.
"""
import hashlib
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


ZONES = d["zones"]
w, depth = d["map"]
zones = []
for name, col, r in ZONES:
    X, Y = P((r[0] + r[2]) / 2, (r[1] + r[3]) / 2)
    zones.append({"name": name, "color": col, "r": r, "c": [round(X), round(Y - 20)], "w": round((r[2] - r[0] + r[3] - r[1]) * 32)})

MS = 0.075
MW, MH = round(SW * MS), round(SH * MS)


def mp(x, y):
    X, Y = P(x, y)
    return [round(X * MS, 1), round(Y * MS, 1)]


mini = [{"pts": [mp(0, 0), mp(w, 0), mp(w, depth), mp(0, depth)], "color": "#2a3260", "base": True}]
for name, col, r in ZONES:
    mini.append({"pts": [mp(r[0], r[1]), mp(r[2], r[1]), mp(r[2], r[3]), mp(r[0], r[3])], "color": col})

data = {"origin": d["origin"], "stage": d["stage"], "map": d["map"], "mini": {"w": MW, "h": MH, "s": MS, "zones": mini},
        "obst": d["obst"], "big": d["big"], "spots": d["spots"], "roster": d["roster"], "home": d["home"], "look": d["look"], "zones": zones,
        "windows": d["windows"], "pets": d["pets"]}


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
# The site fetches the scene as scene.json?v=<hash>: a new scene gets a new URL, so browsers and the CDN
# never pair a fresh engine (data.json is bundled) with a stale cached scene.
data["sceneVersion"] = hashlib.md5(scene.encode("utf8")).hexdigest()[:10]
json.dump({"stage": [SW, SH], "html": scene}, open(os.path.join(ROOT, "public", "campus", "scene.json"), "w", encoding="utf8"), ensure_ascii=False)
json.dump(data, open(os.path.join(ROOT, "src", "campus", "data.json"), "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print("scene bytes", len(scene), "data bytes", len(json.dumps(data)))
