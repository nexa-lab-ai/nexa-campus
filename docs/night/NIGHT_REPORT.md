# Gece raporu · 2026-12-01

Dal: `night/2026-12-01` · Kuyruktaki 12 görevin hepsi yapıldı, atlanan görev yok.

- Her görev ayrı commit olarak gitti. Kontroller her commit'ten önce geçti: typecheck, lint, format:check, build, kampüse dokunulduysa test:routes (`unreachable 0 · through-furniture 0 · blocked entries 0`).
- Ben `main`'e push ya da merge yapmadım. Gece `main`'e giren başvuru değişikliğini (`d172c8c`) PR çakışmasın diye bu dala merge ettim (`72f5b99`). Merge temiz geçti ve kontroller yeşil.

> **Not:** 1–8. görevler, 00:24'te senin açıp merge ettiğin **PR #2** ile zaten `main`'de (head `fc7b794`, merge `d2d3e19`). "Deploy site" yeşil bitti, yani bu görevler canlıda. Bu gecenin PR'ı (#3) yalnızca kalan 9–12. görevleri ve bu raporu içeriyor.

## Özet tablo

| #   | Görev                            | Commit    | Ekran görüntüsü                                                                                                   |
| --- | -------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------- |
| —   | Ekran görüntüsü aracı            | `d03115f` | —                                                                                                                 |
| 1   | Gerçek zamanlı gün döngüsü       | `ff1c21f` | [1440](01-gun-dongusu-1440.png) · [390](01-gun-dongusu-390.png)                                                   |
| 2   | Ortam canlılığı                  | `57699b1` | [1440](02-ortam-canliligi-1440.png) · [390](02-ortam-canliligi-390.png)                                           |
| 3   | Oda kartları                     | `a3a84a9` | [1440](03-oda-kartlari-1440.png) · [390](03-oda-kartlari-390.png)                                                 |
| 4   | Fotoğraf modu                    | `dd999ca` | [1440](04-fotograf-modu-1440.png) · [390](04-fotograf-modu-390.png)                                               |
| 5   | Kaydırmalı anlatım               | `82e8abd` | [1440](05-kaydirmali-anlatim-1440.png) · [390](05-kaydirmali-anlatim-390.png)                                     |
| 6   | Haftalık ritim                   | `25c223a` | [1440](06-haftalik-ritim-1440.png) · [390](06-haftalik-ritim-390.png)                                             |
| 7   | Aralık teması                    | `03fc870` | [1440](07-aralik-temasi-1440.png) · [390](07-aralik-temasi-390.png)                                               |
| 8   | Klavye ile kampüs                | `fc7b794` | [1440](08-klavye-1440.png) · [390](08-klavye-390.png)                                                             |
| 9   | Ekip sayfası cilası              | `8173ab6` | [1440](09-ekip-sayfasi-1440.png) · [390](09-ekip-sayfasi-390.png) · vurgu: [1440](09-ekip-sayfasi-vurgu-1440.png) |
| 10  | Performans turu                  | `bf67369` | [1440](10-performans-1440.png) · [390](10-performans-390.png)                                                     |
| 11  | SEO ve paylaşım                  | `ef6f412` | [1440](11-seo-404-1440.png) · [390](11-seo-404-390.png) · [og-image](../../public/og-image.png)                   |
| 12a | Serbest: konuşma baloncukları    | `4ce29b1` | [1440](12a-baloncuklar-1440.png) · [390](12a-baloncuklar-390.png)                                                 |
| 12b | Serbest: Yaver'in görev uçakları | `222ad2a` | [1440](12b-gorev-ucaklari-1440.png) · [390](12b-gorev-ucaklari-390.png)                                           |

Ekran görüntüleri her görev için iki boyutta alındı: `NN-ad-1440.png` (1440x900) ve `NN-ad-390.png` (390x844). Hepsini yeniden üretmek için `tools/screens/shoot.mjs` yeterli. `?at=` ile saat, `?weather=` ile hava sabitlenebilir.

## Görevler

### 1. Gerçek zamanlı gün döngüsü

**Saat ve gökyüzü**

- Kampüs İstanbul saatiyle çalışıyor (`src/campus/clock.ts`, `Europe/Istanbul`).
- Gün doğumu ve batımı yılın gününe göre hesaplanıyor (±5 dk). Örneğin 1 Aralık'ta güneş 08:12'de doğup 17:36'da batıyor.
- Gökyüzü renk geçişlerle değişiyor: gece → şafak → sabah → gündüz → gün batımı → akşam → gece. Gün batımında kampüsün üstüne hafif sıcak bir ton düşüyor, gece ise karanlık katman koyulaşıyor (`daylight.ts`).

**Işıklar**

- Akşam şehir pencereleri, yeni masa lambaları (yalnızca dolu masalarda) ve ayaklı lambalar dört kademede, birer birer yanıyor.

**Yağmur**

- Saatlerin yaklaşık altıda birinde camlarda yağmur damlaları kayıyor (`Weather.tsx`).
- Hangi saatte yağacağı tarih ve saatten hesaplanıyor; o saatte herkes aynı havayı görüyor.

**Saat çipi ve inceleme parametreleri**

- Haritanın üstünde küçük bir çip duruyor: "17:25 · gün batımı · yağmurlu · İstanbul".
- İnceleme için `?at=2026-12-01T17:30` ve `?weather=rain|snow|clear` parametreleri eklendi.

### 2. Ortam canlılığı

**Pırıl**

- Pırıl, özgün bir robot süpürge maskotu. Hiçbir markaya ya da bilinen bir karaktere benzemiyor.
- Koridorlarda, kafede ve spor salonunda A* rotasıyla dolaşıyor. Arada akışa "süpürme turu bitti · Kafe & bar" diye yazıyor.

**Diğer hareketler**

- Bir masada biri çalışırken o masanın monitörlerinde kod satırları kayıyor. Boş masalarda ekranlar sabit kalıyor.
- Bitkiler sallanıyor, espresso makinelerinden buhar çıkıyor.
- Harita sürüklenirken sahne animasyonları duruyor, bu da sürüklemenin akıcı kalmasını sağlıyor.

### 3. Oda kartları

**Kartı açma**

- Haritada bir odaya tıklamak kartı açıyor.
- "Bölgeye git" listesi de kartı açıyor; klavyeyle seçilince odak karta geçiyor.

**Kartın içeriği**

- Oda adı ve kullanım amacı (metinler `src/content/rooms.ts`'de).
- O an içeride kim var: canlı, kişi çiplerine tıklanabiliyor.
- Varsa süren toplantı ve katılımcı sayısı.

**Davranış**

- Açık oda kesikli bir çizgiyle çevreleniyor.
- Esc kartı kapatıyor. Bir kişi seçilince oda kartı kapanıp yerini kişi paneli alıyor.
- Mobilde toplantı bandının araç düğmelerinin üstüne binmesini de düzelttim.

### 4. Fotoğraf modu

**Açma ve sinematik tur**

- Araç çubuğundaki kamera düğmesi ya da `H` tuşu fotoğraf modunu açıyor.
- Bu modda tüm arayüz gizleniyor ve yavaş, sinematik bir kamera turu başlıyor. Tur, hareket azaltma tercihi açıksa kapalı.

**Alt çubuk**

- Alt çubukta dört düğme var: Turu durdur, PNG indir, Tam ekran, Çık.
- Çubuk boşta kalınca görünmez oluyor. `Esc` ya da `H` moddan çıkarıyor.

**PNG indirme**

- Görünen alanı (sahne, karakterler, Pırıl, hava ve günün ışığı) tek bir SVG'de birleştirip PNG'ye çeviriyor.
- Yeni bağımlılık eklenmedi.
- Görüntünün altına "NEXA LAB kampüsü · simülasyon · tarih saat" yazılıyor.
- 1440x900 ekranda indirme yaklaşık 1 saniye sürüyor.

### 5. Ana sayfada kaydırmalı anlatım

1000 px ve üstü ekranlarda kampüs sağda sabit kalıyor. Hizmetler aşağı kaydıkça kamera ilgili odaya uçuyor ve odayı çevreliyor:

| Hizmet           | Gidilen oda                                   |
| ---------------- | --------------------------------------------- |
| Özel uygulamalar | Ekip masaları (NEXA stajyer odası)            |
| Otomasyonlar     | War room                                      |
| AI ajanları      | Görkem'in ajanları                            |
| Prototip & MVP   | Araştırma lab (benim seçimim, sabah kararı 3) |

En üste dönünce olağan tur kaldığı yerden devam ediyor. 1000 px'in altında sayfa eski, sade düzende kalıyor.

### 6. Haftalık ritim

- İstanbul takvimine göre Cuma "Ödevlendirme", Pazar "Sunum günü".
- O gün Boardroom'da ilk toplantı bu oluyor, sonra da çok daha sık başlıyor (yaklaşık %65 olasılıkla).
- Haritanın ve ana sayfa önizlemesinin üstünde ★ rozeti çıkıyor. Rozete tıklayınca Boardroom kartı "Bugün cuma: ödevlendirme günü" notuyla açılıyor.

### 7. Aralık teması

Aralık ve ocakta şunlar otomatik açılıyor, şubatta kendiliğinden kapanıyor:

- **Lounge:** ışıkları yanıp sönen bir yılbaşı ağacı ve hediye kutuları.
- **Camlar:** pencere pervazlarında kar, köşelerde buğu.
- **Kafe:** "Sıcak çikolata" tahtası, tezgâhta kakao kupaları ve elindeki kupası kakaoya dönen karakterler. Akışa ara sıra "sıcak çikolata almaya gidiyor" yazıyor.
- **Hava:** yağışlı saatlerde yağmur yerine kar yağıyor.

### 8. Klavye ile kampüs

- Harita odaklanabiliyor. Ekran okuyucuya bir bölge olarak, tuş ipuçlarıyla birlikte tanıtılıyor.

| Tuş       | İşlev                                             |
| --------- | ------------------------------------------------- |
| ← ↑ → ↓   | Kaydır (Shift ile daha büyük adım)                |
| `+` / `−` | Yakınlaştır / uzaklaştır                          |
| `0`       | Tüm kampüs                                        |
| `Tab`     | Karakterler arasında gez; kamera odaktakine gider |
| `Enter`   | Detay paneli                                      |
| `H`       | Fotoğraf modu                                     |
| `Esc`     | Kapat                                             |

- Klavye odağı haritadayken altta bir tuş ipucu çubuğu görünüyor.

### 9. Ekip sayfası cilası

- Karakter çizimi `src/campus/Character.tsx`'e taşındı; harita ve ekip kartları aynı çizimi kullanıyor.
- Her kartın sağ üstünde kişinin kampüsteki karakteri duruyor.
- "Kampüste gör"e basınca kamera kişiye uçuyor ve karakter birkaç saniye bir ışık halkası ve zıplayan bir okla vurgulanıyor.
- **Hata düzeltmesi:** `#/lab/<id>` derin bağlantısında ilk "ekrana sığdır" adımı kamerayı geri alıyordu, düzelttim. Artık kamera bir kez yerleştikten sonra pencere boyutu değişince yalnızca sınırlar içinde tutuluyor, tüm görünüme dönmüyor.

### 10. Performans turu

**Neler değişti**

- **Sahne dosyası:**
  - Tekrarlanan sandalye, klavye ve düz monitörler bir kez çizilip `<use>` ile yerleştiriliyor (300 kullanım, 14 şekil).
  - Raf LED'leri tek tek değil 18 grup hâlinde yanıp sönüyor (önce 336 ayrı animasyon vardı).
  - Sarmalayıcı stiller CSS'e taşındı, boş etiketler kendini kapatıyor, `.0` ekleri atıldı.
  - Çizim aynı kaldı; eski ve yeni sahneyi yan yana karşılaştırdım.
- **Çalışma anı:**
  - Karakterler ve Pırıl artık `left/top` yerine `transform` ile hareket ediyor. En büyük kazanç bu: yürürken her karede yerleşim hesabı yapılmıyor.
  - Görünür alanın dışındaki öğeler animasyonu durduruyor.
  - Uzak zoom'da görünmeyecek kadar küçük detaylar (buhar, grafik çubukları, neon titremesi, bitkiler, kod) duruyor. Bu detaylar yakın zoom'da saniyede birkaç kare güncelleniyor.
  - Kampüs ekran dışındaysa ya da sekme arka plandaysa simülasyon ve animasyonlar duruyor.
  - Sprite'lar `memo` ile sarıldı.
  - Kod ekranları `<style>` yeniden yazmak yerine sınıf açıp kapatıyor.

**Ölçüm**

`tools/screens/perf.mjs` ile üretim derlemesinde ölçtüm: 1440x900, CPU 4 kat yavaşlatılmış (orta seviye bir telefonu taklit eder). Sayılar ölçümden ölçüme oynuyor, aralık olarak verdim. Arka planda sürekli çalışan iş süresi (long task) 15 saniyelik pencere içinde ölçüldü.

| Ölçüm                                | Öncesi (dal, görev 9'dan sonra) | `main` (canlı, bu gece öncesi) | Sonrası                      |
| ------------------------------------ | ------------------------------- | ------------------------------ | ---------------------------- |
| `scene.json`                         | 1.063.533 B                     | 1.029.146 B                    | **686.523 B** (−35 %)        |
| `scene.json` gzip                    | 141,4 kB                        | —                              | **104,9 kB**                 |
| Sahne DOM düğümü                     | 9.228                           | 8.854                          | **7.132**                    |
| Sahneyi ayrıştırma ve yerleştirme    | 33–39 ms                        | 35–36 ms                       | 26–32 ms                     |
| Tüm kampüs, boşta                    | 10 fps, long task 14 s/15 s     | 12–13 fps                      | **117–134 fps, long task 0** |
| Tüm kampüs, sürüklerken              | 15–19 fps                       | 9,6–9,7 fps                    | **91–104 fps**               |
| Yakın zoom (Görkem · ajanlar), boşta | 23–31 fps\*                     | —                              | **71–76 fps**                |
| Yakın zoom, sürüklerken              | 22–23 fps\*                     | —                              | **52–55 fps**                |

\* Yakın zoom'un "öncesi" ölçümü görev 10'un ortasında alındı: görünürlük ve zoom düzeyi ayarı açık, `transform` geçişi henüz yoktu. Asıl "öncesi" daha kötüydü.

**Paket boyutu**

| Paket                                           | Önce      | Sonra     | Değişim            |
| ----------------------------------------------- | --------- | --------- | ------------------ |
| Ana JS (`index-*.js`)                           | 349.792 B | 367.115 B | +%5,0 (bütçe +%30) |
| Kampüs parçası (`Campus-*.js`, tembel yüklenir) | 15,8 kB   | 32,4 kB   |                    |

Ana JS artışının yaklaşık 6,3 kB'ı gece `main`'e giren başvuru değişikliğinden geliyor; bu dalın payı yaklaşık +11 kB (+%3).

### 11. SEO ve paylaşım

- **Etiketler:**
  - Open Graph ve Twitter etiketleri, canonical bağlantı, `site.webmanifest`.
  - Paylaşım adresleri GitHub Pages adresine sabit yazıldı (sabah kararı 2).
- **Paylaşım görseli:**
  - `public/og-image.png` 1200x630 boyutunda.
  - Canlı kampüsün fotoğraf modunda çekilmiş bir anı ve üstünde NEXA başlığı var.
  - Görselin altında "kampüs simülasyondur" yazıyor.
- **İkonlar:**
  - `favicon-32`, `apple-touch-icon` (180), `icon-192` ve `icon-512` `favicon.svg`'den üretildi.
  - `tools/screens/brand.mjs` hepsini yeniden üretiyor.
- **`404.html` (GitHub Pages):**
  - Bilinen yollar hash'e yönleniyor: `/nexa-campus/ekip` → `#/ekip`, `/nexa-campus/lab/gozde` → `#/lab/gozde`, `/nexa-campus/basvur/stajyer` → `#/basvur/stajyer`.
  - Bilinmeyen bir yolda Türkçe bir 404 sayfası açılıyor.
  - Hepsini test ettim; sayfa GitHub Pages'in davranışını taklit eden yönlendirmeyle açıldı.
- **Uygulama içi 404:** bilinmeyen bir `#/...` artık sessizce ana sayfayı açmıyor, kısa bir 404 görünümü gösteriyor.

### 12. Serbest gece (2 fikir)

Bu ikisini seçtim. İkisi de simülasyonun zaten ürettiği veriyi görünür kılıyor, yeni içerik ya da kişi bilgisi gerektirmiyor. Kampüsü "canlı" hissettiren şey insanların ne yaptığını görmek.

1. **Konuşma baloncukları:**
   - Biri bir yere varınca başının üstünde birkaç saniyeliğine bir baloncuk çıkıyor: ☕ kafe, 🏓 masa tenisi, ⚽ langırt, 💪 spor salonu, 💬 toplantı, 📖 kütüphane…
   - Masalarda ara sıra 💡 ya da 🤔 beliriyor.
   - Ucuz, çünkü yalnızca `transform` ve `opacity` ile canlandırılıyor.
2. **Yaver'in görev uçakları:**
   - 16–30 saniyede bir Yaver, masasında çalışan birine kâğıt uçak fırlatıyor; bu yeni bir görevi temsil ediyor.
   - Uçak kavisli bir yoldan uçuyor (`offset-path`) ve arkasında silinen kesikli bir iz bırakıyor.
   - Akışa "görev uçağı gönderdi → Docker" yazılıyor, uçak indiğinde alıcının üstünde 📨 çıkıyor.
   - Sitedeki "Yaver herkesin masasına dağıtır" ritmini görsel hâle getiriyor.
   - Hareket azaltma tercihi açıksa uçaklar gizli.

## Sınırlar

- **Dokunulmayanlar:** `team.json`, kişi bilgileri, iletişim e-postası, Web3Forms anahtarı ve akışı, KVKK metinleri ve `deploy.yml`.
- **Yeni gerçek kişi, isim, müşteri, rakam ya da başarı eklenmedi.**
  - Pırıl ve görev uçakları kurgusal.
  - PNG altyazısı, og-image ve oda kartı metinleri kampüsün bir simülasyon olduğunu belirtiyor.
- **Yeni runtime bağımlılığı yok.** Yalnızca geliştirme bağımlılığı olarak `playwright-core` eklendi; tarayıcı indirmiyor, yerel Chrome'u kullanıyor.
- **Ağ, analitik ve sunucu:** analitik ya da takip kodu, sunucu ve yeni bir harici istek eklenmedi.
- **Hareket azaltma tercihi:** açıkken animasyonlar, sinematik tur, yağmur damlası hareketi ve uçaklar kapalı.
- **Erişilebilirlik:** yeni düğmeler klavyeyle kullanılabiliyor ve `aria-label` taşıyor. Rozetler ve çipler koyu zemin üstünde açık renk.

## Sabah senin karar vermen gerekenler

1. **Haftalık ritim çelişkisi:** NEXA LAB sayfasındaki "Haftalık ritim" bölümü (`src/content/site.ts` → `RHYTHM`) hâlâ "Pazartesi · Görev dağıtımı" diyor. Kampüs ve yeni başvuru metni (`program.ts`) ise Cuma ödevlendirme, Pazar sunum diyor. Metne dokunmadım; `RHYTHM` güncellensin mi?
2. **Paylaşım adresleri:** og:url, og:image ve canonical `https://nexa-lab-ai.github.io/nexa-campus/`'a sabit. Özel alan adına geçersen `index.html`'deki bu satırların güncellenmesi gerekecek.
3. **"Prototip & MVP" eşlemesi:** kaydırmalı anlatımda bu hizmeti Araştırma lab'e bağladım. Başka bir oda mı olsun?
4. **Ekran görüntüleri depoda:** `docs/night/*.png` toplam yaklaşık 11 MB. PR incelendikten sonra silinsin mi, depoda mı kalsın?
5. **Tahtadaki rakam:** Araştırma lab beyaz tahtasında eskiden beri "WER ↓ 23.4%" yazıyor; bu gece eklemedim, ama doğrulanmamış bir rakam gibi duruyor. Kalsın mı?
6. **Davranış değişiklikleri:**
   - Bilinmeyen bir `#/...` artık ana sayfa yerine 404 gösteriyor.
   - Kamera elle yerleştirildikten sonra pencere boyutu değişince tüm görünüme dönmüyor.
     İkisi de istenen davranış mı?
7. **Hava ve maskot ayarı:** yağmur saatlerin yaklaşık altıda birinde, Aralık–Ocak'ta kar yağıyor. Sıklık uygun mu? Maskotun adı Pırıl olarak kalsın mı?
8. **Depo kökündeki zip:** `nexa-basvuru-yollari.zip` depo kökünde, izlenmeyen bir dosya olarak duruyor; gece boyunca hiçbir commit'e girmedi. Silinsin mi?

## Araçlar

| Komut                                                                                         | Ne yapar                                                        |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `node tools/screens/shoot.mjs --name … --path "#/lab" --at 2026-12-04T15:00 --q weather=rain` | İki boyutta ekran görüntüsü alır                                |
| `node tools/screens/perf.mjs [--exp zoom]`                                                    | Performans ölçer (`vite preview --port 5200` ister)             |
| `node tools/screens/brand.mjs`                                                                | og-image ve ikonları yeniden üretir (geliştirme sunucusu ister) |
