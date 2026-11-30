// NEXA Lab başvuru dönemi. Her yeni dönemde tarihleri ve metinleri buradan güncelle.
export type Track = 'fellow' | 'stajyer';

export const PROGRAM = {
  title: 'NEXA Lab 2. Ekip Alımı',
  deadline: '2026-12-02', // son başvuru günü (bu gün dahil)
  results: '2026-12-04', // sonuçların e-postayla bildirileceği gün
  intake: 'Fellowship ve stajyer alımları belirli dönemlerde yapılır.',
  about:
    'NEXA, her müşterinin ihtiyacına göre özel uygulamalar, yazılımlar ve yapay zekâ destekli otomasyonlar geliştiren bir girişim. Ekibimizde yeni bir dönem başlıyor ve bu yolculuğu bizimle birlikte büyütecek kişileri arıyoruz.',
  lab: [
    "NEXA Lab'e iki yoldan katılabilirsin: alana yeni girenler için 3 aylık Fellowship ya da sektördeki projelerde çalışan Stajyer ekibi. Fellowship, stajdan önceki hazırlık dönemidir.",
    'Staja kabul alamayanlar fellowship için kabul alabilir. En az 1 ay stajyer deneyimi olanlar senior gruba geçebilir; senior grup ekipte maaş alır.'
  ],
  how: [
    'Uzaktan ve esnek çalışma, haftada iki ekip buluşması (Cuma ve Pazar)',
    'Her görevin sonunda karşılıklı geri bildirim',
    'Kişisel gelişim için öneriler, kaynaklar ve mentorluk'
  ],
  week: [
    { day: 'Cuma', title: 'Ödevlendirme', text: "Yeni haftanın task'leri atanır, konular ve hedefler konuşulur." },
    {
      day: 'Cuma – Pazar',
      title: 'Feedback',
      text: 'Geçen haftaki projen için ekipten ve mentorlardan geri bildirim alırsın.'
    },
    { day: 'Pazar', title: 'Sunum', text: 'Geçen hafta yapılan projeler ekibe sunulur.' },
    { day: 'Pazar – Cuma', title: 'Çalışma', text: "Haftanın task'leri üzerinde çalışılır ve tamamlanır." }
  ],
  success: [
    'Görevleri zamanında ve özenle teslim edersen',
    'Bilmediğin bir konuda araştırıp kendi çözümünü bulmaya çalışırsan',
    'Geri bildirimi gelişmek için kullanır, kendin de açık ve yapıcı geri bildirim verirsen',
    'Ekip içinde düzenli ve şeffaf iletişim kurarsan'
  ],
  requirements: [
    'Bilgisayar Mühendisliği, Yazılım Mühendisliği veya ilgili bölümlerde okuyor olmak',
    'En az bir programlama dilinde (Python, JavaScript/TypeScript, Swift vb.) temel düzeyde deneyim',
    'Git/GitHub kullanabilmek',
    'Yapay zekâ, otomasyon veya uygulama geliştirmeye ilgi duymak',
    'Yazılı ve sözlü iletişimde açık ve düzenli olmak',
    "Artı: GitHub'da paylaşılmış projeler, hackathon veya yarışma deneyimi, LLM / AI araçlarıyla çalışmış olmak"
  ],
  why: [
    'Gerçek projelerde, ölçülebilir bir gelişim süreci',
    'Kurucuyla birebir çalışma ve doğrudan mentorluk',
    "Fellowship'ten staja, stajdan maaşlı senior gruba ilerleme yolu",
    "Ekip olarak İstanbul'daki hackathon, seminer ve girişimcilik etkinliklerine katılma fırsatı"
  ]
};

export const TRACKS: Record<
  Track,
  {
    title: string;
    tag: string;
    color: string;
    summary: string;
    facts: { k: string; v: string }[];
    points: string[];
    tasks?: string[];
    note: string;
  }
> = {
  fellow: {
    title: 'NEXA Lab Fellowship',
    tag: 'Hazırlık dönemi',
    color: '#9d8cff',
    summary: 'Alana yeni girenler için staj öncesi hazırlık dönemi. Haftalık görevlerle seni sektöre ısındırır.',
    facts: [
      { k: 'Süre', v: '3 ay' },
      { k: 'Haftalık', v: '12–20 saat' },
      { k: 'Bilgilendirme', v: 'Dönem dönem e-posta' },
      { k: 'Ücret', v: 'Ücretsiz program' }
    ],
    points: [
      'Gelişime yeni başlayanlar için; stajdan önceki hazırlık dönemi',
      'Haftada 12–20 saatlik görevler verilir, seni sektöre ısındırır',
      'Program 3 ay sürer; düzenli devam etmeyenler ekipten elenir',
      "Fellow'lara dönem dönem dönüş yapılır, bilgilendirme e-postayla gelir",
      'Staja kabul alamayanlar fellowship için kabul alabilir'
    ],
    tasks: [
      'Makale okuma',
      'Repo inceleme',
      'Ürün testi',
      'Ürün değerlendirme ve analizi',
      'Prompt & vibe coding',
      'AI incelemesi'
    ],
    note: 'CV istemiyoruz. Birkaç kısa soruyu samimi cevaplaman yeterli.'
  },
  stajyer: {
    title: 'NEXA Stajyer',
    tag: 'Sektör projeleri',
    color: '#38d9c0',
    summary: 'Sektördeki gerçek projeler üzerinde çalışır, ekibi geliştirmeye katkı verirsin. Senior grup maaş alır.',
    facts: [
      { k: 'Proje', v: 'Sektördeki işler' },
      { k: 'Geri dönüş', v: 'Her hafta' },
      { k: 'Senior grup', v: 'Maaşlı' },
      { k: 'Seniorluk', v: 'En az 1 ay staj' }
    ],
    points: [
      'Sektördeki projeler üzerinde çalışır, ekibi geliştirmeye çalışırsın',
      'Stajyerlere her hafta düzenli geri dönüş yapılır',
      'Senior olan grup ekipte maaş alır',
      'Seniorluk için en az 1 ay stajyer deneyimi gerekir',
      'Staja kabul alamayanlar fellowship için kabul alabilir'
    ],
    note: "Staj başvurusunda CV linki zorunlu (Drive/PDF, 'bağlantıya sahip herkes görüntüleyebilir' olsun)."
  }
};

const fmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
export const dateTR = (iso: string) => fmt.format(new Date(iso + 'T12:00:00'));
/** Başvurular son gün sonuna kadar açık (İstanbul saatiyle 23:59). */
export const isOpen = (now = new Date()) => now.getTime() <= new Date(PROGRAM.deadline + 'T23:59:59+03:00').getTime();
