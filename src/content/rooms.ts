// Kampüsteki odaların kısa açıklamaları (oda kartı). Anahtar: bölge adı (tools/campus/layout.py → room(..., name)).
// Metinler kampüsün simülasyonunu anlatır; gerçek bir etkinlik ya da rakam iddiası içermez.
export const ROOM_INFO: Record<string, string> = {
  'Görkem · ofis':
    'Görkem’in çalışma odası. Altın görev hattı buradan başlar: yan kapıdan Yaver’e, oradan ajanların strateji masasına uzanır.',
  Yaver: 'Chief of staff Yaver’in odası. Görev dağıtımı ve kanban panosu burada; Görkem’in ofisine iç kapıyla bağlı.',
  'Kedi köşesi':
    'Tarçın’ın evi: şömine, kedi yatağı, kedi ağacı ve mama kapları. Kanepede sıcak çikolata molası verilir.',
  'Kafe & bar':
    'Kahve makineleri, pastane vitrini, bar adası ve yuvarlak masalar. Robot süpürge Pırıl’ın istasyonu burada.',
  Lounge: 'Karşılıklı kanepeler ve sehpa; mola ve sohbet alanı. Yılbaşında büyük çam ağacı ve hediyeler burada.',
  Boardroom:
    'Büyük toplantı odası: genel ofis sync ve ekip toplantıları. Cuma günleri ödevlendirme burada; pazar sunumları amfide.',
  Kütüphane:
    'Sessiz okuma koltukları, raflar ve okuma masası. Araştırma okuma saati burada; Pamuk pencere önünde uyur.',
  'Görkem · ajanlar':
    'Görkem’in sekiz uzman ajanının masaları. Görkem, Yaver ve sekiz ajan strateji toplantısını alt taraftaki 10 kişilik masada yapar.',
  'Toplantı odası': 'Küçük toplantı odası: fellowship oryantasyonu ve NEXA × Görkem görüşmeleri.',
  'NEXA stajyer odası': 'NEXA stajyer ekibinin (Kaan, Sedat) masaları ve stajyer toplantılarının yapıldığı uzun masa.',
  'Fellowship & genel':
    'Fellow’ların (Gözde, Tuana, Kutay, Mustafa, Elif Naz, Duygu, Alper) masaları ve ofisin ortak ajanları. Boş masalar yeni fellow’lar için; köşedeki masa mentorluk görüşmeleri için.',
  'War room':
    'Operasyon ekranları; DevOps ve güvenlik ajanlarının masaları. Süren işler ve acil konular burada takip edilir.',
  'İçerik stüdyosu': 'Podcast masası, yeşil perde ve kamera; içerik ajanlarının metin, kurgu ve video masaları.',
  'Uygulama atölyesi':
    'Web ve mobil uygulamaların ortak çalışma odası. Masaların sabit sahibi yok; o hafta üzerinde çalışan oturur.',
  'Otomasyon atölyesi': 'Tekrarlayan işleri akışa çeviren otomasyonların odası.',
  'Ajan atölyesi': 'Yaver’in ve ekibin kullandığı yapay zekâ ajanlarının geliştirildiği oda.',
  'Prototip atölyesi': 'Yeni fikirlerin tıklanabilir ilk sürümünün yapıldığı oda.',
  'Tasarım atölyesi': 'Arayüz çizimleri ve kullanıcı denemeleri burada.',
  'NEXA-Bench': 'Ekibin ortak kıyaslama projesi NEXA-Bench’in odası. Sorular burada incelenir.',
  'Oyun alanı':
    'Masa tenisi, langırt, hava hokeyi, arcade makineleri, akvaryum ve TV köşesi. Fıstık’ın kedi ağacı burada.',
  Amfi: 'Sunum perdesi ve 24 kişilik oturma düzeni: pazar sunumları, demo günleri ve genel toplantılar burada.',
  'Spor salonu': 'Koşu bantları, bisikletler, ağırlık istasyonu ve yoga matları.',
  'Araştırma lab': 'Sunucu rafları ve araştırma ajanlarının masaları.'
};
