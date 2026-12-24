// İletişim bilgileri, form anahtarı ve canlı ofisin örnek görev akışları. Ana sayfa metinleri: home.ts

export const CONTACT = {
  github: 'https://github.com/nexa-lab-ai',
  instagram: 'https://www.instagram.com/nexacampuss/',
  email: 'nexacommunity0@gmail.com' // işbirliği ve sponsorluk
};

// Stajyer / Fellow başvuru formu. Web3Forms anahtarı herkese açık olacak şekilde tasarlanmıştır (gizli değildir).
// web3forms.com → e-posta olarak nexacommunity0@gmail.com gir → gelen anahtarı buraya yapıştır.
// Boş kalırsa form "E-postayla başvur" düğmesine döner.
export const APPLY = {
  endpoint: 'https://api.web3forms.com/submit',
  accessKey: '8397d1e8-e947-4d12-abcf-47bb7d73138c'
};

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
      { id: 'neuron', label: 'Kaynak taraması' },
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
      { id: 'kutay', label: 'Katıldı' },
      { id: 'docker', label: 'Ortam kurulumu' },
      { id: 'yaver', label: 'Mentor eşleşmesi' },
      { id: 'tensor', label: 'İlk görev' },
      { id: 'kutay', label: 'Haftalık sunum' }
    ]
  }
];
