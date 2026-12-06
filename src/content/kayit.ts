// Sitedeki Arşiv bölümü (#/arsiv): kayıt, başvuru ve sınav tek yerde.
// Kayıt formu (#/arsiv/kayit) kabul alanların doldurduğu tek formdur: kişisel bilgi + katılım + Taahhütname + KVKK.
// Eski bağlantılar (#/arsiv/bilgi, #/kayit/fellow, #/kayit/stajyer) da bu forma açılır.
// Dönem bitince `active: false` yap: kayıt bölümü "Bu form kapandı." gösterir.

export type Role = 'fellow-1' | 'fellow-2' | 'stajyer';

export const KAYIT = {
  active: true,
  term: 'NEXA Lab 2. Ekip Alımı',
  deadline: '9 Aralık 2026 Çarşamba 23.59',
  roles: [
    {
      id: 'fellow-1',
      title: 'Fellow 1',
      tag: '10–16 saat / hafta',
      text: 'Daha az ödev. Fazladan 1 ay ek çalışma süresi, sonra staja geçiş.',
      color: '#9d8cff'
    },
    {
      id: 'fellow-2',
      title: 'Fellow 2',
      tag: '12–18 saat / hafta',
      text: 'Daha çok ödev, daha hızlı ilerleme. 2 ayın sonunda staja geçiş.',
      color: '#9d8cff'
    },
    {
      id: 'stajyer',
      title: 'Stajyer',
      tag: 'Sektör projeleri',
      text: 'İlk 1–2 ay gelişim dönemi, sonra proje sahipliği.',
      color: '#38d9c0'
    }
  ] as { id: Role; title: string; tag: string; text: string; color: string }[],
  fellowNote:
    'Fellow kabul aldıysan ekibini sen seçersin (1 ya da 2): daha çok çalışana daha çok ödev. Bazı haftalar yoğunluğa göre task hacmi değişebilir.',
  stajyer: {
    hours: ['10 saatten az', '10–20 saat', '20–30 saat', '30 saatten fazla'],
    process:
      'İlk 1–2 ay gelişim dönemidir ve maaş yoktur. Sonrasında proje sana verilir; kazanç, sahibi olduğun projenin getirisinden gelir.'
  },
  rules: [
    'Testleri ve ödevleri zamanında vermemek programdan çıkarılma sebebidir.',
    'Zorlanıyorsan erken söyle: ekipte en pahalı hata sessizliktir.'
  ],
  areas: ['Frontend', 'Backend', 'Mobil', 'AI & veri', 'Otomasyon', 'Tasarım / UI', 'Araştırma', 'İçerik & video'],
  attend: ['Evet, her hafta katılabilirim', 'Çoğu hafta katılabilirim', 'Bu saatler bana uymuyor'],
  classes: ['Hazırlık', '1. sınıf', '2. sınıf', '3. sınıf', '4. sınıf', 'Yüksek lisans', 'Mezun']
};

export type ArsivSection = 'kayit' | 'basvuru' | 'sinav';

export const ARSIV = {
  title: 'Arşiv',
  choices: [
    {
      id: 'kayit',
      title: 'Kayıt',
      text: 'Kabul aldıysan: tek form. Bilgilerin, rolün, KVKK ve Taahhütname.',
      color: 'var(--mint)'
    },
    {
      id: 'basvuru',
      title: 'Başvuru',
      text: 'NEXA Lab Fellowship ya da NEXA Stajyer başvurusu.',
      color: 'var(--violet)'
    },
    {
      id: 'sinav',
      title: 'Sınav',
      text: 'Fellow ve Stajyer değerlendirme testleri.',
      color: 'var(--gold)'
    }
  ] as { id: ArsivSection; title: string; text: string; color: string }[],
  apply: [
    {
      title: 'Fellowship başvurusu',
      text: 'Alana yeni girenler için hazırlık dönemi. CV istemiyoruz.',
      href: '#/basvur/fellow',
      color: 'var(--violet)'
    },
    {
      title: 'Stajyer başvurusu',
      text: 'Gerçek ürün deneyimi olanlar için. CV linki zorunlu.',
      href: '#/basvur/stajyer',
      color: 'var(--teal)'
    }
  ],
  tests: [
    { title: 'Fellow değerlendirme testi', text: '7 dakika · tek vaka, yazılı · Türkçe', href: '#/test/fellow' },
    {
      title: 'Stajyer değerlendirme testi',
      text: '7 dakika · 12 çoktan seçmeli · Türkçe ve İngilizce',
      href: '#/test/stajyer'
    }
  ]
};
