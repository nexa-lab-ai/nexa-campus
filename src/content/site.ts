// NEXA sayfasının içeriği. Metinleri buradan düzenle.
export const CONTACT = {
  github: 'https://github.com/nexa-lab-ai',
  email: 'nexacommunity0@gmail.com' // işbirliği ve sponsorluk
};

// Stajyer / Fellow başvuru formu. Web3Forms anahtarı herkese açık olacak şekilde tasarlanmıştır (gizli değildir).
// web3forms.com → e-posta olarak nexacommunity0@gmail.com gir → gelen anahtarı buraya yapıştır.
// Boş kalırsa form "E-postayla başvur" düğmesine döner.
export const APPLY = {
  endpoint: 'https://api.web3forms.com/submit',
  accessKey: '8397d1e8-e947-4d12-abcf-47bb7d73138c'
};

export const SERVICES = [
  {
    k: '01',
    title: 'Özel uygulamalar',
    text: 'İşine göre tasarlanmış web ve mobil uygulamalar. Hazır şablon değil, senin akışın.'
  },
  {
    k: '02',
    title: 'Otomasyonlar',
    text: 'Tekrarlayan işleri, e-postaları, tabloları ve entegrasyonları kendi kendine çalışan akışlara çeviriyoruz.'
  },
  {
    k: '03',
    title: 'AI ajanları',
    text: 'Takvimini, dosyalarını ve ekibini bilen, işi doğru kişiye yönlendiren asistanlar — Yaver gibi.'
  },
  {
    k: '04',
    title: 'Prototip & MVP',
    text: 'Fikrini birkaç haftada denenebilir bir ürüne çeviriyor, kullanıcıyla test edip büyütüyoruz.'
  }
];

export const PROCESS = [
  { title: 'Keşif', text: 'Sorunu ve mevcut akışı birlikte çıkarıyoruz.' },
  { title: 'Prototip', text: 'Tıklanabilir ilk sürüm; hızlı geri bildirim.' },
  { title: 'Geliştirme', text: 'Haftalık teslimlerle gerçek ürün.' },
  { title: 'Teslim & bakım', text: 'Yayına alma, eğitim ve sürekli iyileştirme.' }
];

// Yayınlanan uygulamalar. Açıklamaları ve bağlantıları ekip doldurur.
export const PRODUCTS: { name: string; text?: string; url?: string; color: string }[] = [
  { name: 'Dayframe', text: 'Alışkanlık takibi ve haftalık program bir arada kişisel planlayıcı.', color: '#38d9c0' },
  { name: 'Spotbox', color: '#4cbcff' },
  { name: 'DigiDaze', color: '#ff7ec8' },
  { name: 'Solbound', color: '#ffb547' },
  { name: 'FindTheBest', color: '#9d8cff' }
];

export const RHYTHM = [
  {
    day: 'Pazartesi',
    title: 'Görev dağıtımı',
    text: 'Haftanın işleri repodaki haftalık klasöre düşer; Yaver herkesin masasına dağıtır.'
  },
  {
    day: 'Hafta içi',
    title: 'Üretim',
    text: 'Ekip ve ajanlar kendi odalarında çalışır; takıldığında toplantı odaları açık.'
  },
  { day: 'Haftalık toplantı', title: 'Sunum', text: 'Herkes o hafta yaptığı projeyi ekibe sunar, geri bildirim alır.' },
  {
    day: 'Her commit',
    title: 'Kampüs güncellenir',
    text: "Ekip sayfası ve ajan notları team.json'dan gelir; commit'le, site yenilenir."
  }
];

// Kampüste örnek görev akışları (rota görselleştirmesi). Gerçek görev değil, nasıl aktığını gösterir.
export const MISSIONS = [
  {
    id: 'demo',
    title: 'Müşteri için otomasyon demosu',
    color: '#38d9c0',
    steps: [
      { id: 'gorkem', label: 'İsteği aldı' },
      { id: 'yaver', label: 'İşi böldü' },
      { id: 'kaan', label: 'Akışı kurdu' },
      { id: 'forge', label: 'Entegrasyon' },
      { id: 'patch', label: 'Test' },
      { id: 'gorkem', label: 'Teslim onayı' }
    ]
  },
  {
    id: 'content',
    title: 'NEXA tanıtım videosu',
    color: '#ff7ec8',
    steps: [
      { id: 'gorkem', label: 'Brief' },
      { id: 'creator', label: 'Senaryo' },
      { id: 'tuana', label: 'Çekim planı' },
      { id: 'reel', label: 'Çekim' },
      { id: 'frame', label: 'Kurgu' },
      { id: 'gorkem', label: 'Yayın onayı' }
    ]
  },
  {
    id: 'research',
    title: 'Araştırma özeti',
    color: '#7ee0ff',
    steps: [
      { id: 'gozde', label: 'Soru' },
      { id: 'lyra', label: 'Kaynak taraması' },
      { id: 'tensor', label: 'Deney tasarımı' },
      { id: 'sigma', label: 'Analiz' },
      { id: 'gozde', label: 'Rapor' }
    ]
  },
  {
    id: 'fellow',
    title: 'Fellow ilk haftası',
    color: '#aab3d9',
    steps: [
      { id: 'fellow1', label: 'Katıldı' },
      { id: 'docker', label: 'Ortam kurulumu' },
      { id: 'mehmet', label: 'Mentor eşleşmesi' },
      { id: 'atlas', label: 'İlk görev' },
      { id: 'fellow1', label: 'Haftalık sunum' }
    ]
  }
];
