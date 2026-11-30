# NEXA Campus

NEXA'nın web sitesi ve içine gömülü canlı ofis. İki sekme var:

- **NEXA** — şirket: ne yaptığımız, süreç, ürünler, sponsorluk. Sağdaki pencerede kampüs canlı döner.
- **NEXA LAB** — kampüs: ekip ve ajanların çalıştığı izometrik ofis. Sürükle, yakınlaştır, birine tıkla, takip et; görev akışlarının rotasını haritada izle.

Site statik; API ya da sunucu yok. İçerik repodaki dosyalardan gelir, **commit = güncelleme**.

## Çalıştırma

```bash
npm install
npm run dev          # http://localhost:5173/nexa-campus/
npm run build        # dist/
npm run test:routes  # kimse mobilyanın içinden geçmiyor mu, her nokta erişilebilir mi?
```

`main`'e push'lanınca `.github/workflows/deploy.yml` siteyi GitHub Pages'e yayınlar
(Settings → Pages → Source: **GitHub Actions**). Özel alan adı kullanacaksan `BASE=/ npm run build`.

## İçeriği güncellemek

| Ne                                                                        | Dosya                                       |
| ------------------------------------------------------------------------- | ------------------------------------------- |
| Kişi kartları, biyografiler, ajan notları, fellowship masa sayısı         | `src/content/team.json`                     |
| Hizmetler, süreç, ürünler, haftalık ritim, örnek görev akışları, iletişim | `src/content/site.ts`                       |
| Kampüsteki odalar, masalar, kadro (kim nerede oturuyor)                   | `tools/campus/campus.py` → `npm run campus` |

`npm run campus` sahneyi yeniden üretir: `public/campus/scene.json` (statik izometrik sahne, ~1 MB, çalışma anında yüklenir) ve `src/campus/data.json` (engeller, noktalar, kadro, bölgeler).

## Yapı

```
src/
  App.tsx                 sekmeler (#/ ve #/lab), üst menü, alt bilgi
  pages/NexaPage.tsx      NEXA sekmesi
  pages/LabPage.tsx       NEXA LAB sekmesi: kampüs, görev akışı, ekip, fellowship
  campus/engine.ts        simülasyon: A* yol bulma, aktiviteler, toplantılar, derinlik sıralaması
  campus/Campus.tsx       kampüs bileşeni: kamera (sürükle/zoom/pinch), karakterler, mini harita, panel, rota
  content/                düzenlenebilir içerik
tools/campus/
  campus.py               izometrik sahne üreticisi (Python 3, ek paket yok)
  build_data.py           üretici çıktısını siteye hazırlar
  verify_routes.mjs       rota testi
```

## Görkem'in ajanları

Kampüste Görkem'in grubundaki ajanlar (Yaver ve 8 uzman) `live` modunda işaretli. Ekip sitesinde son commit'teki halleri görünür;
Görkem'in yerel kurulumunda aynı bileşen Yaver backend'ine (SSE) bağlanacak şekilde tasarlandı. Diğer herkes `commit` modunda.
