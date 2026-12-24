// Ana sayfadaki yürüyüşün metinleri. Sıra, src/maket/plan.ts içindeki STOPS ile aynıdır.
// Kural: her cümle doğrulanabilir bir bilgi verir; kaynağı yanında yazar. Kaynağı olmayan sayı, müşteri ya da ödül yazılmaz.

export type Work = {
  id: 'dayframe' | 'spotbox' | 'digidaze' | 'solbound' | 'findthebest';
  name: string;
  kind: string;
  status: string;
  live: boolean;
  text: string;
  note?: string;
  link?: { href: string; label: string };
  /** what the real screen in public/isler/<id>.webp shows; taken from the live product, its store page or its public repository */
  shot?: string;
  /** what the object does when touched */
  poke: string;
};

export const WORKS: Work[] = [
  {
    // gorkemergune.com uygulama listesi, dayframe-sigma.vercel.app
    id: 'dayframe',
    name: 'Dayframe',
    kind: 'Haftalık planlayıcı, web',
    status: 'Yayında',
    live: true,
    text: 'Görevler, rutinler ve kendi belirlediğin ölçümler tek haftalık görünümde duruyor. Görkem kendi haftasını da bununla planlıyor.',
    link: { href: 'https://dayframe-sigma.vercel.app', label: 'Dayframe’i aç' },
    shot: 'Dayframe’in açılış ekranı: Günlerini planla. Temponu kur.',
    poke: 'Günü başlat'
  },
  {
    // App Store sayfası (id6749022005), gorkemergune.com
    id: 'spotbox',
    name: 'SpotBox',
    kind: 'Sosyal harita, iOS',
    status: 'App Store’da',
    live: true,
    text: 'Haritada gerçek bir noktaya fotoğraf kutusu bırakıyorsun. Yakındaki biri kutuyu buluyor, istek gönderiyor ve sohbet başlıyor.',
    link: { href: 'https://apps.apple.com/tr/app/spotbox-drop-your-photos/id6749022005', label: 'App Store’da gör' },
    shot: 'SpotBox’ın haritası: kırmızı, mavi ve sarı fotoğraf kutuları',
    poke: 'Tavşanı zıplat'
  },
  {
    // DigiDaze deposunun README'si, gorkemergune.com (durum: geliştiriliyor)
    id: 'digidaze',
    name: 'DigiDaze',
    kind: 'Fotoğraf uygulaması, iPhone',
    status: 'Geliştiriliyor',
    live: false,
    text: 'Galerideki sıradan bir fotoğrafı flaşlı kompakt kamerayla çekilmiş gibi gösteriyor. Tek kuralı var: fotoğraftaki kişi aynı kalıyor.',
    poke: 'Flaşı patlat'
  },
  {
    // github.com/gorkemergune/solbound README, Görkem'in ve Gözde'nin portföyleri (Ankara, ilk 10)
    id: 'solbound',
    name: 'Solbound',
    kind: 'Hayatta kalma oyunu, web',
    status: 'Tarayıcıda oynanıyor',
    live: true,
    text: 'Dört kişilik ekibini Ay’da ya da Mars’ta 30 gün hayatta tutuyorsun. Oyundaki güneş fırtınaları NASA’nın DONKI kayıtlarından geliyor.',
    note: 'Görkem ve Gözde’nin yer aldığı LoversGG takımı, METU NASA Space Apps 2026 için yaptı ve Ankara’da ilk 10’a girdi. Resmî bir NASA ürünü değildir.',
    link: { href: 'https://solbound.vercel.app', label: 'Solbound’u oyna' },
    shot: 'Solbound’dan bir an: Mars’taki üs, enerji, oksijen, su ve yiyecek göstergeleri',
    poke: 'Kalkış yap'
  },
  {
    // github.com/gorkemergune/find-the-best README, gorkemergune.com yarışmalar
    id: 'findthebest',
    name: 'FindTheBest',
    kind: 'Fiyat karşılaştırma, web prototipi',
    status: 'Kodu açık',
    live: false,
    text: 'Aynı ürünün fiyatını pazaryerleri arasında karşılaştırıyor, sahte yorum ihtimalini işaretliyor ve Gemini ile alım önerisi veriyor.',
    note: 'Görkem, Mayıs 2026’daki BTK Hackathon’un e-ticaret kategorisi için geliştirdi.',
    link: { href: 'https://github.com/gorkemergune/find-the-best', label: 'Kodu incele' },
    shot: 'FindTheBest’in karşılaştırma ekranı: dört telefonun fiyatı, puanı ve güven oranı',
    poke: 'Fiyatları karıştır'
  }
];

/** Ekip durakları: kısa metin, masadaki obje ve dokununca ne yaptığı. Uzun biyografi team.json'dan, Ekip sayfasında. */
export const DESKS: Record<string, { text: string; object: string; poke: string }> = {
  gorkem: {
    // team.json biyografisi, gorkemergune.com (rol tanımı)
    text: 'NEXA’yı kurdu. Ekibi seçiyor, haftalık işi yürütüyor; ürünleri, Yaver ajan altyapısını ve bu siteyi geliştiriyor.',
    object: 'Bu maketin maketi',
    poke: 'Odaları kaldır'
  },
  gozde: {
    // gozdekcr.github.io/portfolio (LoversGG, Space Apps) + team.json yetkinlikler. Ekip sayfasındaki biyografisi boş: kendisi doldurana kadar boş kalır.
    text: 'METU NASA Space Apps’te Solbound’u yapan takımdaydı. Python, Java ve Figma kullanıyor; veri yapıları ve algoritma çalışıyor.',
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
