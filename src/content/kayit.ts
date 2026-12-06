// Kabul alan adayların dolduracağı katılım formu: #/kayit/fellow ve #/kayit/stajyer.
// Test sayfaları gibi sitede link verilmez; bağlantı yalnızca kabul e-postasında paylaşılır.
// Dönem bitince `active: false` yap: sayfalar "Bu form kapandı." gösterir.
// Taahhütname başvuru formunda onaylandı; burada yalnızca katılım ve çalışma düzeni alınır.

export type KayitTrack = 'fellow' | 'stajyer';

export const KAYIT = {
  active: true,
  term: 'NEXA Lab 2. Ekip Alımı',
  deadline: '9 Aralık 2026 Çarşamba 23.59',
  meetings: [
    { day: 'Cuma 20.00', title: 'Ödevlendirme', text: 'Görevler, hedefler, saat tahmini.' },
    { day: 'Pzt · Çar', title: 'Ara teslimler', text: 'İşin bir kısmı haftanın ortasında push edilir.' },
    { day: 'Cuma 18.00', title: 'Teslim', text: 'Form + repo + README. Form yoksa teslim yok.' },
    { day: 'Pazar 19.00', title: 'Demo ve sunum', text: 'Mentor ve akran geri bildirimi.' }
  ],
  rules: [
    'Testleri ve ödevleri zamanında vermemek programdan çıkarılma sebebidir.',
    'Zorlanıyorsan erken söyle: ekipte en pahalı hata sessizliktir.',
    'Başvuruda onayladığın Gizlilik ve Çalışma Taahhütnamesi geçerlidir.'
  ],
  fellow: {
    title: 'NEXA Lab Fellowship',
    kicker: 'Fellowship · katılım formu',
    groups: [
      {
        id: 'grup-1',
        name: 'Grup 1',
        hours: '10–16 saat / hafta',
        text: 'Daha az ödev. Fazladan 1 ay ek çalışma süresi, sonra staja geçiş.'
      },
      {
        id: 'grup-2',
        name: 'Grup 2',
        hours: '12–18 saat / hafta',
        text: 'Daha çok ödev, daha hızlı ilerleme. 2 ayın sonunda staja geçiş.'
      }
    ],
    groupNote: 'Bazı haftalar yoğunluğa göre task hacmi değişebilir.'
  },
  stajyer: {
    title: 'NEXA Stajyer',
    kicker: 'Staj · katılım formu',
    hours: ['10 saatten az', '10–20 saat', '20–30 saat', '30 saatten fazla'],
    process:
      'İlk 1–2 ay gelişim dönemidir ve maaş yoktur. Sonrasında proje sana verilir; kazanç, sahibi olduğun projenin getirisinden gelir.'
  },
  areas: ['Frontend', 'Backend', 'Mobil', 'AI & veri', 'Otomasyon', 'Tasarım / UI', 'Araştırma', 'İçerik & video'],
  attend: ['Evet, her hafta katılabilirim', 'Çoğu hafta katılabilirim', 'Bu saatler bana uymuyor']
};

// Sitedeki Arşiv bölümü (#/arsiv): kabul alanların formları ve değerlendirme testleri tek yerde.
export type ArsivSection = 'kayit' | 'basvuru' | 'sinav';

export const ARSIV = {
  title: 'Arşiv',
  choices: [
    {
      id: 'kayit',
      title: 'Kayıt',
      text: 'Kabul aldıysan: kişisel bilgi formu ve katılım formu.',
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
  steps: [
    {
      no: '01',
      title: 'Kişisel bilgi formu',
      text: 'İletişim, okul ve bölüm bilgilerin; kısa tanıtımın. KVKK ve Taahhütname onayı burada.',
      href: '#/arsiv/bilgi',
      color: 'var(--mint)'
    },
    {
      no: '02',
      title: 'Fellow katılım formu',
      text: 'Çalışma grubunu seç (Grup 1 · 10–16 saat, Grup 2 · 12–18 saat).',
      href: '#/kayit/fellow',
      color: 'var(--violet)'
    },
    {
      no: '02',
      title: 'Stajyer katılım formu',
      text: 'Alanların, haftalık saatin ve başlangıç tarihin.',
      href: '#/kayit/stajyer',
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
  ],
  classes: ['Hazırlık', '1. sınıf', '2. sınıf', '3. sınıf', '4. sınıf', 'Yüksek lisans', 'Mezun']
};
