# Katkı rehberi

Kısa kurallar. Ayrıntılar için [README](README.md) ve [CLAUDE.md](CLAUDE.md).

## Kurulum

- Node 22+ (`nvm use` → `.nvmrc`)
- Kampüsü yeniden üreteceksen Python 3 (`python3` komutu PATH'te olmalı, ek paket gerekmez)

```bash
npm ci
npm run dev
```

## İçerik güncellemek

| Ne                                                                        | Dosya                   |
| ------------------------------------------------------------------------- | ----------------------- |
| Kişi kartları, biyografiler, ajan notları, fellowship masa sayısı         | `src/content/team.json` |
| Hizmetler, süreç, ürünler, haftalık ritim, örnek görev akışları, iletişim | `src/content/site.ts`   |

- Arayüz metinleri Türkçe.
- Kişiler hakkında doğrulanmamış bilgi yazma. Boş biyografi boş kalır; kişi kendisi doldurur.
- Site statik kalır: API anahtarı, sunucu ya da takip kodu ekleme.
- Kişisel veriler (ders notları, Yaver verisi, token) bu repoya girmez.

## Kampüsü değiştirmek

`public/campus/scene.json` ve `src/campus/data.json` üretilmiş dosyalardır, **elle düzenleme**.

1. `tools/campus/campus.py` dosyasını değiştir.
2. `npm run campus` çalıştır (Windows'ta önce `PYTHONUTF8=1` ayarla; yoksa Türkçe karakterler bozulur).
3. `npm run test:routes` geçmeli: `unreachable 0 · through-furniture 0 · blocked entries 0`.
4. `npm run build` hatasız bitmeli.
5. Üretilen iki JSON dosyasını da commit'le.

## Dal ve PR akışı

1. `main`'den dal aç: `feat/…`, `fix/…`, `content/…`, `chore/…`.
2. Küçük, tek konulu commit'ler at.
3. PR'ı `main`'e aç ve şablonu doldur. Kampüs değiştiyse `test:routes` çıktısını, görsel değişiklik varsa ekran görüntüsünü ekle.
4. CI (typecheck → lint → build → test:routes) yeşil olmalı.
5. `main`'e giren her commit GitHub Pages'e otomatik yayınlanır.

PR açmadan önce yerelde:

```bash
npm run typecheck && npm run lint && npm run build && npm run test:routes
npm run format   # Prettier ile biçimlendir
```

## Commit mesajları

[Conventional Commits](https://www.conventionalcommits.org/) kullanıyoruz:

```
<tür>(<kapsam>): <kısa açıklama>
```

Türler: `feat`, `fix`, `content`, `docs`, `style`, `refactor`, `chore`, `ci`.

Örnekler:

```
feat(campus): toplantı odasına ikinci masa
fix(lab): mini haritada rota çizgisi kayıyor
content(team): biyografi güncellemesi
docs: README'ye kurulum adımları
```
