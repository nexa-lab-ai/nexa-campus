# NEXA Campus

**Site: [nexacampus.tech](https://nexacampus.tech/)** · Ekip: [#/ekip](https://nexacampus.tech/#/ekip) · Canlı ofis: [#/lab](https://nexacampus.tech/#/lab) · Başvuru: [#/basvur](https://nexacampus.tech/#/basvur)

NEXA'nın web sitesi. Ana sayfa, ekibin kampüsünün beyaz bir mimari maketi: three.js ile gerçek zamanlı çiziliyor, kaydırdıkça kamera odadan odaya geçiyor. Ekip sayfası aynı makette masaları tek tek gezer. Objeler beyaz durur, sıra kendilerine gelince renklenir.

| Ana sayfa · 3D maket                               | Canlı ofis                                   | Ekip                                  |
| -------------------------------------------------- | -------------------------------------------- | ------------------------------------- |
| ![NEXA ana sayfası](docs/readme/nexa.jpg)          | ![İzometrik canlı ofis](docs/readme/lab.jpg) | ![Ekip sayfası](docs/readme/ekip.jpg) |
| Dört hizmet, NEXA-Bench, haftalık düzen ve başvuru | Sürükle, yakınlaştır, birine tıkla, takip et | On kişi ve masalarındaki objeler      |

Site statik; içerik repodaki dosyalardan gelir, **commit = güncelleme**.

## Çalıştırma

```bash
npm install
npm run dev
```

## Neyi nerede değiştiririm?

| Ne                                       | Nerede                                                           |
| ---------------------------------------- | ---------------------------------------------------------------- |
| Ana sayfa metinleri, masalardaki objeler | `src/content/home.ts`                                            |
| Ekip bilgileri                           | `src/content/team.json`                                          |
| Başvuru programı                         | `src/content/program.ts`, `src/content/kayit.ts`                 |
| Maketin durakları ve yerleşimi           | `src/maket/plan.ts`                                              |
| Bina, hizmet modelleri, masadaki objeler | `src/maket/building.ts`, `works.ts`, `desks.ts`, `fellows.ts`    |
| Canlı ofisin odaları ve çizimi           | `tools/campus/layout.py`, `campus.py`, ardından `npm run campus` |

Maket değişince geliştirme sunucusu açıkken iki komut çalışır:

```bash
node tools/screens/stills.mjs   # durak fotoğrafları: ekip sayfası, hareketi azaltılmış ve WebGL'siz görünüm
node tools/screens/brand.mjs    # paylaşım görseli ve ikonlar
```

## Kontroller

```bash
npm run build
npm run lint
npm run test:routes       # canlı ofiste ulaşılamayan yer, eşyadan geçen yol var mı
npm run test:assessment   # sınav akışı; gerçek gönderim yapmaz
```

## Lisans

Kod [Apache 2.0](LICENSE). Bütün 3D modeller ve dokular bu repodaki kodla üretilir, dışarıdan model kullanılmaz. [three.js](https://github.com/mrdoob/three.js) MIT; Mona Sans ve Atkinson Hyperlegible Mono yazı tipleri SIL OFL 1.1 lisanslıdır.
