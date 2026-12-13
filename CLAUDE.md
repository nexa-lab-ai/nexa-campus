# NEXA Campus — çalışma kuralları

- Dil: arayüz metinleri Türkçe. Kod ve commit mesajları İngilizce olabilir.
- Site statik kalır: API anahtarı, sunucu, takip kodu ekleme. İki istisna: başvuru formu Web3Forms'a gönderir (`APPLY.accessKey` herkese açık olacak şekilde tasarlanmış bir anahtardır, gizli değildir). Canlı ofis Supabase anon (publishable) anahtarıyla yalnız okur (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, repo Variables); anahtar herkese açık olacak şekilde tasarlanmıştır, yazma RLS ile kapalıdır. service_role / `sb_secret_` anahtarı asla repoya girmez. Değişkenler yoksa site simülasyonla çalışır. İçerik `src/content/` ve `tools/campus/` üzerinden değişir.
- Kampüs sahnesini elle düzenleme: oda/eşya/oturma yerleşimi `tools/campus/layout.py`, çizim ve kadro `tools/campus/campus.py`; bunları değiştir, `npm run campus` çalıştır, üretilen `public/campus/scene.json` ve `src/campus/data.json` dosyalarını da commit'le.
- Her kampüs değişikliğinden sonra `npm run test:routes` geçmeli (unreachable 0, through-furniture 0, blocked entries 0) ve `npm run build` hatasız bitmeli.
- Kişiler hakkında doğrulanmamış bilgi yazma; boş biyografi boş kalır, ekip kendisi doldurur.
- Kişisel veriler (ders notları, Yaver verisi, token) bu repoya girmez.
