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
    'Büyük toplantı odası: NEXA Partner buluşmaları ve genel ofis sync. Cuma günleri ödevlendirme burada; pazar sunumları amfide.',
  Kütüphane:
    'Sessiz okuma koltukları, raflar ve okuma masası. Araştırma okuma saati burada; Pamuk pencere önünde uyur.',
  'Görkem · ajanlar':
    'Görkem’in sekiz uzman ajanının masaları. Görkem, Yaver ve sekiz ajan strateji toplantısını alt taraftaki 10 kişilik masada yapar.',
  'Toplantı odası': 'Küçük toplantı odası: fellowship oryantasyonu ve NEXA × Görkem görüşmeleri.',
  'NEXA stajyer odası': 'NEXA stajyer ekibinin (Kaan, Sedat) masaları ve stajyer toplantılarının yapıldığı uzun masa.',
  'Fellowship & genel':
    'Fellow’ların (Gözde, Tuana, Kutay, Mustafa) masaları ve ofisin ortak ajanları. Boş masalar yeni fellow’lar için; köşedeki masa mentorluk görüşmeleri için.',
  'War room':
    'Operasyon ekranları; DevOps ve güvenlik ajanlarının masaları. Süren işler ve acil konular burada takip edilir.',
  'İçerik stüdyosu': 'Podcast masası, yeşil perde ve kamera; içerik ajanlarının metin, kurgu ve video masaları.',
  'Mehmet Sağdıç': 'NEXA Partner Mehmet’in odası (sponsorluk & network). Asistanı Atlas ile brifingler bu masada.',
  'Emirhan Kocaker': 'NEXA Partner Emirhan’ın odası (e-ticaret). Asistanı Nova ile brifingler bu masada.',
  'Talha İşler': 'NEXA Partner Talha’nın odası (marketing ve yatırım).',
  'Partner 1': 'NEXA Partner kanadındaki özel oda. Şu anda kişi bilgisi anonimdir.',
  'Partner 2': 'NEXA Partner kanadındaki özel oda. Şu anda kişi bilgisi anonimdir.',
  'Partner 3': 'NEXA Partner kanadındaki özel oda. Şu anda kişi bilgisi anonimdir.',
  'Oyun alanı':
    'Masa tenisi, langırt, hava hokeyi, arcade makineleri, akvaryum ve TV köşesi. Fıstık’ın kedi ağacı burada.',
  Amfi: 'Sunum perdesi ve 24 kişilik oturma düzeni: pazar sunumları, demo günleri ve genel toplantılar burada.',
  'Spor salonu': 'Koşu bantları, bisikletler, ağırlık istasyonu ve yoga matları.',
  'Araştırma lab': 'Sunucu rafları ve araştırma ajanlarının masaları.'
};
