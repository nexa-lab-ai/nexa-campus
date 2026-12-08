// Kampüsteki odaların kısa açıklamaları (oda kartı). Anahtar: bölge adı (tools/campus/layout.py → room(..., name)).
// Metinler kampüsün simülasyonunu anlatır; gerçek bir etkinlik ya da rakam iddiası içermez.
export const ROOM_INFO: Record<string, string> = {
  'Görkem · ofis':
    'Görkem’in çalışma odası. Altın görev hattı buradan başlar: yan kapıdan Yaver’e, oradan ajanların standup çemberine uzanır.',
  Yaver: 'Chief of staff Yaver’in odası. Görev dağıtımı ve kanban panosu burada; Görkem’in ofisine iç kapıyla bağlı.',
  'Kedi köşesi':
    'Tarçın’ın evi: şömine, kedi yatağı, kedi ağacı ve mama kapları. Kanepede sıcak çikolata molası verilir.',
  'Kafe & bar':
    'Kahve makineleri, pastane vitrini, bar adası ve yuvarlak masalar. Robot süpürge Pırıl’ın istasyonu burada.',
  Lounge: 'Karşılıklı kanepeler ve sehpa; mola ve sohbet alanı. Yılbaşında büyük çam ağacı ve hediyeler burada.',
  Boardroom:
    'Büyük toplantı odası: bursiyer buluşmaları ve genel ofis sync. Cuma günleri ödevlendirme, pazar günleri sunumlar burada.',
  Kütüphane:
    'Sessiz okuma koltukları, raflar ve okuma masası. Araştırma okuma saati burada; Pamuk pencere önünde uyur.',
  'Görkem · ajanlar':
    'Görkem’in sekiz uzman ajanının masaları. Yaver standup’ı köşedeki ayakta toplantı masasında yapılır.',
  'Toplantı odası': 'Küçük toplantı odası: fellowship oryantasyonu ve NEXA × Görkem görüşmeleri.',
  'NEXA stajyer odası': 'NEXA stajyer ekibinin (Kaan, Sedat) masaları ve stajyer toplantılarının yapıldığı uzun masa.',
  'Fellowship & genel':
    'Fellow’ların (Gözde, Tuana, Kutay, Mustafa) masaları ve ofisin ortak ajanları. Boş masalar yeni fellow’lar için; köşedeki masa mentorluk görüşmeleri için.',
  'War room':
    'Operasyon ekranları; DevOps ve güvenlik ajanlarının masaları. Süren işler ve acil konular burada takip edilir.',
  'İçerik stüdyosu': 'Podcast masası, yeşil perde ve kamera; içerik ajanlarının metin, kurgu ve video masaları.',
  'Mehmet Sağdıç': 'Bursiyer Mehmet’in odası (sponsorluk & network). Asistanı Atlas ile brifingler bu masada.',
  'Emirhan Kocaker': 'Bursiyer Emirhan’ın odası (e-ticaret). Asistanı Nova ile brifingler bu masada.',
  'Anonim oda 1': 'Bursiyer kanadındaki özel oda; şimdilik isimsiz bir ajan çalışıyor.',
  'Anonim oda 2': 'Bursiyer kanadındaki özel oda; şimdilik isimsiz bir ajan çalışıyor.',
  'Anonim oda 3': 'Bursiyer kanadındaki özel oda; şimdilik isimsiz bir ajan çalışıyor.',
  'Anonim oda 4': 'Bursiyer kanadındaki özel oda; şimdilik isimsiz bir ajan çalışıyor.',
  'Oyun alanı': 'Masa tenisi, langırt, arcade makineleri, akvaryum ve TV köşesi. Fıstık’ın kedi ağacı burada.',
  'Spor salonu': 'Koşu bantları, bisikletler, ağırlık istasyonu ve yoga matları.',
  'Araştırma lab': 'Sunucu rafları ve araştırma ajanlarının masaları.'
};
