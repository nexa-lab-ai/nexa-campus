// NEXA Lab başvuru dönemi. Her yeni dönemde tarihleri ve metinleri buradan güncelle.
export const PROGRAM = {
  title: 'NEXA Lab 2. Ekip Alımı',
  deadline: '2026-12-02', // son başvuru günü (bu gün dahil)
  results: '2026-12-04', // sonuçların e-postayla bildirileceği gün
  facts: [
    { k: 'Süre', v: '3 ay' },
    { k: 'Haftalık', v: '10–24 saat' },
    { k: 'Konum', v: 'Uzaktan · ayda bir İstanbul' },
    { k: 'Ücret', v: 'Ücretsiz program' }
  ],
  about:
    'NEXA, her müşterinin ihtiyacına göre özel uygulamalar, yazılımlar ve yapay zekâ destekli otomasyonlar geliştiren bir girişim. Ekibimizde yeni bir dönem başlıyor ve bu yolculuğu bizimle birlikte büyütecek kişileri arıyoruz.',
  lab: [
    'NEXA Lab, NEXA ekibine katılmak isteyenler için hazırladığımız 3 aylık fellowship programı. Bu süreçte gerçek ihtiyaçlardan çıkan görevler üzerinde çalışacak, düzenli geri bildirim alacak ve teknik olarak gelişeceksin. Biz seni çalışırken tanıyacağız, sen de ekibimizi ve çalışma şeklimizi yakından göreceksin.',
    "Program sonunda ekipte kalıcı olmaya hak kazananlar NEXA'da gerçek bir ekip üyesi ya da stajyer olarak müşteri projelerinde çalışmaya başlayacak."
  ],
  how: [
    'Süre: 3 ay',
    'Haftalık yük: görevin kapsamına göre haftada 10–24 saat (sınav haftaları dahil en az 10 saat)',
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
  sampleTasks:
    'Makale okuma ve özetleme, repo inceleme, rakip analizi, ürün testi, benchmarking, full stack uygulama geliştirme.',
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
    "Başarılı fellow'lar için NEXA ekibinde kalıcı yer",
    "Ekip olarak İstanbul'daki hackathon, seminer ve girişimcilik etkinliklerine katılma fırsatı"
  ],
  note: 'Profesyonel bir CV hazırlamana gerek yok. Kısa bir CV linki ya da birkaç paragraflık bir ön yazı yeterli; soruları kısa ve samimi cevaplaman yeterli.'
};

const fmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
export const dateTR = (iso: string) => fmt.format(new Date(iso + 'T12:00:00'));
/** Başvurular son gün sonuna kadar açık (İstanbul saatiyle 23:59). */
export const isOpen = (now = new Date()) => now.getTime() <= new Date(PROGRAM.deadline + 'T23:59:59+03:00').getTime();
