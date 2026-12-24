// Ana sayfadaki yürüyüşün metinleri. Sıra, src/maket/plan.ts içindeki STOPS ile aynıdır.
// Kural: her cümle doğrulanabilir bir bilgi verir; kaynağı yanında yazar. Kaynağı olmayan sayı, müşteri ya da ödül yazılmaz.

export type Service = {
  id: 'uygulama' | 'otomasyon' | 'ajan' | 'prototip';
  name: string;
  text: string;
  /** araçlar: team.json'daki yetkinliklerden */
  uses?: string;
  link?: { href: string; label: string };
  /** what the object does when touched */
  poke: string;
};

/** Ne yapıyoruz: NEXA'nın kendi hizmet tanımları (sitenin ilk sürümündeki "Ne yapıyoruz" bölümü). Ürün adı ve müşteri adı yazılmaz. */
export const SERVICES: Service[] = [
  {
    id: 'uygulama',
    name: 'Uygulama',
    text: 'İşinin akışına göre tasarlanan web ve mobil uygulamalar yapıyoruz. Hazır şablon kullanmıyoruz.',
    uses: 'React, TypeScript, Node.js, PostgreSQL, C# ve .NET',
    poke: 'Katmanlarını topla'
  },
  {
    id: 'otomasyon',
    name: 'Otomasyon',
    text: 'Tekrarlayan işleri, e-postaları, tabloları ve programlar arası bağlantıları kendi kendine çalışan akışlara çeviriyoruz.',
    uses: 'Python, Node.js ve yapay zekâ araçları',
    poke: 'Bandı hızlandır'
  },
  {
    // Yaver: team.json (Görkem) + canlı ofisteki kadro
    id: 'ajan',
    name: 'Yapay zekâ ajanı',
    text: 'Takvimini, dosyalarını ve ekibini bilen, gelen işi doğru kişiye yönlendiren asistanlar kuruyoruz. Kendi ekibimizde bu işi Yaver yapıyor.',
    link: { href: '#/lab/yaver', label: 'Yaver’i canlı ofiste gör' },
    poke: 'İş ver'
  },
  {
    id: 'prototip',
    name: 'Prototip',
    text: 'Fikrini birkaç haftada denenebilir bir ürüne çeviriyoruz. Kullanıcıyla test ediyor, sonuca göre büyütüyoruz.',
    uses: 'Figma, React ve Python',
    poke: 'Baştan göster'
  }
];

/** Ekip durakları: kısa metin, masadaki obje ve dokununca ne yaptığı. Uzun biyografi team.json'dan, Ekip sayfasında. */
export const DESKS: Record<string, { text: string; object: string; poke: string }> = {
  gorkem: {
    // team.json biyografisi, gorkemergune.com (rol tanımı)
    text: 'NEXA’yı kurdu. Ekibi seçiyor, haftalık işi yürütüyor; Yaver ajan altyapısını ve bu siteyi geliştiriyor.',
    object: 'Bu kampüsün küçük bir modeli',
    poke: 'Odaları kaldır'
  },
  gozde: {
    // gozdekcr.github.io/portfolio (About, Learning path) + team.json yetkinlikler
    text: 'Mesajları, konuşma kayıtlarını ve belgeleri düzenli veriye çeviren yapay zekâ araçları geliştiriyor. Python yazıyor, veri yapıları ve algoritma çalışıyor.',
    object: 'İkili arama ağacı',
    poke: 'Ağacı sırayla gez'
  },
  tuana: {
    text: 'TEKNOFEST takımı Kozmos Havacılık’ta haberleşme sistemlerinden ve yer istasyonu arayüzlerinden sorumluydu. Demiryolu arıza tespit sistemiyle UDHAM Ar-Ge Teşvik Ödülü aldı.',
    object: 'Uçağı izleyen yer istasyonu anteni',
    poke: 'Sinyal gönder'
  },
  kutay: {
    text: 'YOLO, OCR ve NER modellerini birleştirip raftaki ürünü görüntüden tanıyan bir perakende simülasyonu geliştirdi. Node.js ve PostgreSQL ile REST API stajı yaptı.',
    object: 'Raf tarayan kamera',
    poke: 'Taramayı hızlandır'
  },
  mustafa: {
    // team.json biyografisi + github.com/nexa-lab-ai/nexa-bench README
    text: 'Elektrik-elektronik okuyor, Java ve Python ile yazılıma geçiyor. NEXA-Bench’in elektrik ve elektronik hesap sorularını o yazıyor.',
    object: 'Devre kartı',
    poke: 'LED’leri yak'
  },
  kaan: {
    text: 'İşi birden çok yapay zekâ aracına dağıtan masaüstü ajanı Mixen’i geliştiriyor. Yapay zekâ araçları için ortak hafıza Ortak Beyin de onun projesi.',
    object: 'İş dağıtıcı: tek giriş, üç araç',
    poke: 'İş yağdır'
  },
  sedat: {
    text: 'C# ve .NET ile çalışıyor, CTF etkinlikleriyle siber güvenliğe ilerliyor. React ve TypeScript ile bir Pomodoro uygulaması geliştirdi.',
    object: 'CTF bayrağı',
    poke: 'Bayrağı kap'
  }
};

/** github.com/nexa-lab-ai/nexa-bench README'sindeki alan tablosu. */
export const BENCH = {
  url: 'https://github.com/nexa-lab-ai/nexa-bench',
  fields: [
    { id: 'sedat', field: 'Türkçe özet ve uydurma bilgi' },
    { id: 'tuana', field: 'Görsel üretimde sayma ve sahneye sadakat' },
    { id: 'kaan', field: 'Video modellerinde karakter tutarlılığı' },
    { id: 'mustafa', field: 'Elektrik ve elektronik hesapları' },
    { id: 'kutay', field: 'Ders notundan sınav sorusu' }
  ]
};

/** program.ts haftalık planı + gorkemergune.com (ara teslim, canlı demo, 20 ölçüt / 100 puan). */
export const WEEK = [
  { day: 'Cuma', text: 'Haftanın görevleri dağıtılır, hedefler konuşulur.' },
  { day: 'Hafta içi', text: 'İşin bir kısmı ara teslim olarak paylaşılır.' },
  { day: 'Pazar', text: 'Biten iş ekibe canlı gösterilir.' },
  { day: 'Her teslim', text: '20 ölçüt üzerinden 100 puanla değerlendirilir; herkes yazılı geri bildirim alır.' }
];

export const STEPS = [
  { title: 'Keşif', text: 'Sorunu ve şu anki iş akışını birlikte çıkarırız.' },
  { title: 'Prototip', text: 'Tıklanabilen ilk sürümü denersin.' },
  { title: 'Geliştirme', text: 'Her hafta çalışan bir parça teslim ederiz.' },
  { title: 'Yayın ve bakım', text: 'Yayına alır, kullanmayı gösterir, bakımını yaparız.' }
];
