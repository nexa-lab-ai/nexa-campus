"""Google Form yanıtlarını src/content/team.json'a aktarır.

Kullanım:
  1. Forms → Yanıtlar → E-Tablolar'da görüntüle → Dosya → İndir → CSV
  2. python3 tools/team/import_form.py yanitlar.csv            (önizleme, dosyaya yazmaz)
     python3 tools/team/import_form.py yanitlar.csv --write    (team.json'u günceller)

Sütunlar soru başlığının başına göre eşleşir (aşağıdaki FIELDS). Aynı kişi formu iki kez
doldurduysa son yanıt geçerli olur. Yayın onayı vermeyen kişinin bilgileri sitede gösterilmez.
"""
import csv
import json
import re
import sys
import unicodedata
from pathlib import Path

TEAM = Path(__file__).resolve().parents[2] / "src" / "content" / "team.json"

# soru başlığının başlangıcı -> alan
FIELDS = [
    ("Ad Soyad", "name"),
    ("Kampüsteki yerin", "team"),
    ("Rolün", "role"),
    ("Okul", "school"),
    ("Kısa biyografi", "bio"),
    ("Şu an odaklandığın", "focus"),
    ("Yetkinlikler", "skills"),
    ("LinkedIn", "linkedin"),
    ("GitHub", "github"),
    ("Portföy", "portfolio"),
    ("Sitede görünecek e-posta", "email"),
    ("Profil fotoğrafı", "photo"),
    ("Karakterinin saçı", "style"),
    ("Karakterinin aksesuarı", "acc"),
    ("Karakterinin rengi", "color"),
    ("Molada nerede", "hangout"),
    ("Asistanının adı", "assistantName"),
    ("Yayın onayı", "consent"),
]
TEAMS = {"NEXA Ekip": "ekip", "NEXA Stajyer": "stajyer", "NEXA Fellow": "fellow"}
STYLE = {"Kısa": "short", "Uzun": "long", "Topuz": "bun", "Kıvırcık": "curly", "Şapka": "cap"}
ACC = {"Yok": "none", "Gözlük": "glasses", "Kulaklık": "phones"}
COLOR = {"Turkuaz": "#38d9c0", "Mor": "#9d8cff", "Turuncu": "#ff8a5b", "Pembe": "#ff7ec8", "Sarı": "#ffd166", "Mavi": "#4cbcff", "Yeşil": "#5be3a0", "Kırmızı": "#ff5a6e"}
HANG = {"Kafe": "kafe", "Oyun alanı": "oyun", "Spor salonu": "spor", "Kütüphane": "kutuphane", "Lounge": "lounge", "War room": "war"}


def norm(s):
    s = unicodedata.normalize("NFKD", s.lower().replace("ı", "i")).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def url(v, prefix=""):
    v = v.strip()
    if not v:
        return ""
    if prefix and not v.startswith("http") and "/" not in v:
        v = prefix + v.lstrip("@")
    return v if v.startswith("http") else "https://" + v


def main(path, write):
    data = json.loads(TEAM.read_text(encoding="utf-8"))
    people = data["people"]
    with open(path, encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))
    if not rows:
        sys.exit("CSV boş")
    cols = {}
    for h in rows[0].keys():
        for pre, field in FIELDS:
            if h.strip().startswith(pre):
                cols[field] = h
    missing = [f for _, f in FIELDS if f not in cols]
    if missing:
        print("Uyarı — eşleşmeyen alanlar:", ", ".join(missing))
    next_fellow = 1 + sum(1 for p in people if p["team"] == "fellow")
    for row in rows:
        g = lambda k: (row.get(cols.get(k, ""), "") or "").strip()
        name = g("name")
        if not name:
            continue
        team = TEAMS.get(g("team"), "fellow")
        # mevcut kişiyle eşleştir: tam ad ya da yalnız ilk ad (stajyerler sitede ilk adla duruyor)
        person = next((p for p in people if norm(p["name"]) == norm(name)), None) or next(
            (p for p in people if p["team"] == team and norm(p["name"]) == norm(name.split()[0])), None)
        consent = g("consent").lower().startswith(("evet", "kabul", "onay"))
        if not person and not consent:
            print(f"–  atlandı  {name} (yayın onayı yok, siteye eklenmedi)")
            continue
        if not person:
            pid = f"fellow{next_fellow}" if team == "fellow" else norm(name).split()[0]
            next_fellow += team == "fellow"
            person = {"id": pid, "name": name, "team": team, "role": "", "school": "", "bio": "", "focus": "", "skills": [],
                      "links": {"linkedin": "", "github": "", "portfolio": "", "email": ""}, "photo": "",
                      "avatar": {"style": "", "acc": "", "color": ""}, "hangout": "", "consent": False}
            people.append(person)
        if not consent:
            person["consent"] = False
            print(f"✗ onay yok  {person['id']:<10} {person['name']} (bilgileri gizli kalacak)")
            continue
        person.update({
            "name": name if team != "stajyer" else person["name"],
            "team": team, "role": g("role"), "school": g("school"), "bio": g("bio")[:240], "focus": g("focus")[:140],
            "skills": [s.strip() for s in re.split(r"[,;\n]", g("skills")) if s.strip()][:6],
            "photo": g("photo"), "hangout": HANG.get(g("hangout"), ""), "consent": consent,
        })
        person["links"] = {"linkedin": url(g("linkedin"), "https://www.linkedin.com/in/"), "github": url(g("github"), "https://github.com/"),
                           "portfolio": url(g("portfolio")), "email": g("email")}
        person["avatar"] = {"style": STYLE.get(g("style"), ""), "acc": ACC.get(g("acc"), ""), "color": COLOR.get(g("color"), "")}
        if person.get("assistant") and g("assistantName"):
            person["assistantName"] = g("assistantName")[:16]
        print(f"✓  {person['id']:<10} {name}")
    if write:
        TEAM.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("team.json güncellendi. Kontrol et: npm run dev → #/ekip")
    else:
        print("\nÖnizleme. Yazmak için --write ekle.")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1], "--write" in sys.argv)
