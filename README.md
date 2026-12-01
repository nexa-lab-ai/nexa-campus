# NEXA Campus

**Site: [nexacampus.tech](https://nexacampus.tech/)** · Ekip: [nexacampus.tech/#/ekip](https://nexacampus.tech/#/ekip) · Kampüs: [nexacampus.tech/#/lab](https://nexacampus.tech/#/lab)

NEXA'nın web sitesi ve içine gömülü canlı ofis. İki sekme var:

- **NEXA** — şirket: ne yaptığımız, süreç, ürünler, sponsorluk. Sağdaki pencerede kampüs canlı döner.
- **NEXA LAB** — kampüs: ekip ve ajanların çalıştığı izometrik ofis. Sürükle, yakınlaştır, birine tıkla, takip et; görev akışlarının rotasını haritada izle.

Site statik; API ya da sunucu yok. İçerik repodaki dosyalardan gelir, **commit = güncelleme**.

| NEXA                                       | NEXA LAB · canlı kampüs                               | Ekip                                   |
| ------------------------------------------ | ----------------------------------------------------- | -------------------------------------- |
| ![NEXA ana sayfası](docs/readme/nexa.jpg)  | ![NEXA LAB izometrik kampüs](docs/readme/lab.jpg)     | ![Ekip sayfası](docs/readme/ekip.jpg)  |
| İşine özel uygulama, otomasyon ve AI ajanı | Ekip ve ajanlar aynı ofiste; gerçek zamanlı gün akışı | Kurucu, ekip, stajyerler ve fellow'lar |

## Çalıştırma

Gereksinimler: Node 22+ (`.nvmrc`), kampüsü yeniden üretmek için Python 3.

```bash
npm ci
npm run dev          # http://localhost:5173/
```

| Komut                 | Ne yapar                                                          |
| --------------------- | ----------------------------------------------------------------- |
| `npm run dev`         | Geliştirme sunucusu                                               |
| `npm run build`       | Tip kontrolü + üretim derlemesi (`dist/`)                         |
| `npm run preview`     | `dist/` çıktısını yerelde sunar                                   |
| `npm run typecheck`   | TypeScript tip kontrolü                                           |
| `npm run lint`        | ESLint                                                            |
| `npm run format`      | Prettier ile biçimlendirir (`format:check` yalnızca kontrol eder) |
| `npm run campus`      | Kampüs sahnesini `tools/campus/campus.py`'dan yeniden üretir      |
| `npm run test:routes` | Kimse mobilyanın içinden geçmiyor mu, her nokta erişilebilir mi?  |

PR'larda `.github/workflows/ci.yml` typecheck → lint → build → test:routes çalıştırır.
`main`'e push'lanınca `.github/workflows/deploy.yml` siteyi GitHub Pages'e yayınlar
(Settings → Pages → Source: **GitHub Actions**). Site [nexacampus.tech](https://nexacampus.tech/) alan adının kökünden
yayınlanır (`public/CNAME`); bir alt yoldan yayınlamak gerekirse `BASE=/alt-yol/ npm run build`.

Katkı akışı, commit formatı ve kampüs değişiklik adımları için: [CONTRIBUTING.md](CONTRIBUTING.md).

## İçeriği güncellemek

| Ne                                                                                 | Dosya                                       |
| ---------------------------------------------------------------------------------- | ------------------------------------------- |
| Kişi kartları, biyografiler, ajan notları, fellowship masa sayısı                  | `src/content/team.json`                     |
| Başvuru dönemi: tarihler, program metni, nitelikler (form üstündeki bilgilendirme) | `src/content/program.ts`                    |
| Hizmetler, süreç, ürünler, haftalık ritim, örnek görev akışları, iletişim          | `src/content/site.ts`                       |
| Kampüsteki odalar, masalar, kadro (kim nerede oturuyor)                            | `tools/campus/campus.py` → `npm run campus` |

### Ekip profilleri (EKİP sekmesi, `#/ekip`)

Profiller ekip formundan gelir. Google Forms → Yanıtlar → E-Tablolar → Dosya → İndir → CSV, sonra:

```bash
python3 tools/team/import_form.py yanitlar.csv           # önizleme
python3 tools/team/import_form.py yanitlar.csv --write   # team.json'u günceller
```

Yayın onayı vermeyen kişinin bilgileri gösterilmez (yeni kişi hiç eklenmez). Fotoğraflar `public/team/<id>.jpg` altına konup
`photo` alanına `team/<id>.jpg` yazılır. Formdaki karakter seçimleri (saç, aksesuar, renk) ve mola yeri kampüsteki karakteri de değiştirir.

> Form yanıtlarını (CSV) repo dışında tut; içinde onay vermeyenlerin bilgileri de var. Komutu dışarıdaki dosyayla çalıştır:
> `python3 tools/team/import_form.py ~/Downloads/yanitlar.csv --write`

`npm run campus` sahneyi yeniden üretir: `public/campus/scene.json` (statik izometrik sahne, ~1 MB, çalışma anında yüklenir) ve `src/campus/data.json` (engeller, noktalar, kadro, bölgeler).

## Yapı

```
src/
  App.tsx                 sekmeler (#/ ve #/lab), üst menü, alt bilgi
  main.tsx                giriş noktası
  pages/NexaPage.tsx      NEXA sekmesi
  pages/LabPage.tsx       NEXA LAB sekmesi: kampüs, görev akışı, ekip, fellowship
  campus/engine.ts        simülasyon: A* yol bulma, aktiviteler, toplantılar, derinlik sıralaması
  campus/Campus.tsx       kampüs bileşeni: kamera (sürükle/zoom/pinch), karakterler, mini harita, panel, rota
  campus/data.json        üretilmiş: engeller, noktalar, kadro, bölgeler (elle düzenleme)
  components/             ortak bileşenler (Logo)
  content/                düzenlenebilir içerik (team.json, site.ts)
public/
  campus/scene.json       üretilmiş: statik izometrik sahne (elle düzenleme)
tools/campus/
  campus.py               izometrik sahne üreticisi (Python 3, ek paket yok)
  build_data.py           üretici çıktısını siteye hazırlar
  verify_routes.mjs       rota testi
.github/
  workflows/ci.yml        PR kontrolleri
  workflows/deploy.yml    main → GitHub Pages
  ISSUE_TEMPLATE/         içerik güncelleme, kampüs hatası
```

## Görkem'in ajanları

Kampüste Görkem'in grubundaki ajanlar (Yaver ve 8 uzman) `live` modunda işaretli. Ekip sitesinde son commit'teki halleri görünür;
Görkem'in yerel kurulumunda aynı bileşen Yaver backend'ine (SSE) bağlanacak şekilde tasarlandı. Diğer herkes `commit` modunda.

## Lisans

[Apache 2.0](LICENSE)
