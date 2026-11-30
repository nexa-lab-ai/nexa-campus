// Kampüsteki odaların kısa açıklamaları (oda kartı). Anahtar: bölge adı (tools/campus/build_data.py → ZONES).
// Metinler kampüsün simülasyonunu anlatır; gerçek bir etkinlik ya da rakam iddiası içermez.
export const ROOM_INFO: Record<string, string> = {
  'Görkem · ofis': "Görkem'in ve Yaver'in odaları. Yaver haftanın işlerini buradan herkesin masasına dağıtır.",
  'Görkem · ajanlar': "Görkem'in uzman ajanlarının masaları. Yaver standup'ı burada yapılır.",
  'Mehmet Sağdıç': "Mehmet'in odası. Asistanı Atlas ile brifingler bu masada.",
  'Gözde Kacar': "Gözde'nin odası. Asistanı Lyra ile brifingler bu masada.",
  'Emirhan Kocaker': "Emirhan'ın odası. Asistanı Nova ile brifingler bu masada.",
  'Kafe & bar': 'Kahve molaları, ayaküstü sohbetler ve atıştırmalıklar.',
  'NEXA stajyer odası': 'NEXA stajyer ekibinin masaları ve stajyer toplantılarının yapıldığı uzun masa.',
  'Fellowship & genel': 'Fellow masaları ve ofisin ortak ajanları. Köşedeki masa mentorluk görüşmeleri için.',
  'Toplantı 2': 'Küçük toplantı odası: fellowship oryantasyonu ve NEXA × Görkem görüşmeleri.',
  Boardroom:
    'Büyük toplantı odası: liderler toplantısı ve genel ofis sync. Cuma günleri ödevlendirme, pazar günleri sunumlar burada.',
  'War room': 'Operasyon ekranları. Süren işler ve acil konular burada takip edilir.',
  'Araştırma lab': 'Araştırma ajanlarının laboratuvarı ve sunucu rafları.',
  Kütüphane: 'Sessiz çalışma ve okuma alanı.',
  'Oyun alanı': 'Masa tenisi, langırt, arcade makineleri ve akvaryum.',
  Lounge: 'Kanepeler ve sehpa; mola ve sohbet alanı.',
  'Spor salonu': 'Koşu bantları, ağırlıklar, kürek makineleri ve basket potası.',
  'İçerik stüdyosu': 'Podcast masası, çekim alanı ve kurgu masaları; içerik ajanları burada çalışır.',
  'Focus odası': 'Odaklanmak için sessiz masalar; araştırma okuma saati burada yapılır.'
};
