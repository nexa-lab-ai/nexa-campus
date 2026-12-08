# NEXA LAB · Yerleşim önerisi 01

Arka duvar boyunca altı özel oda ve kafe gün ışığı alır. Özel odalar haritada isim taşımaz. Mehmet ve Emirhan bursiyerdir. Atlas ve Nova kendi masalarındadır. Dört anonim ajan ayrı özel odalara yerleşir. Bu odalardaki ikinci masalar olası asistanlar için ayrılmıştır.

İkinci sırada Görkem ve Yaver yan kapılarla birbirine açılır. Altın şerit bu geçişi gösterir. Yaver’den uzmanların standup alanına ve ortak çalışma odasına kısa bir yürüyüş vardır. Fellowship odasında altı boş masa bulunur. Mevcut araştırma ve içerik ajanlarının çalışma alanları laboratuvar ve stüdyodadır.

Üçüncü sırada şömine, sekiz kişilik toplantı, on kişilik yönetim kurulu, operasyon, laboratuvar ve stüdyo vardır. Cuma görevlendirmeleri ve pazar sunumları yönetim kurulunda yapılır. Ön sırada kütüphane, oyun, lounge, spor ve kış bahçesi bulunur. Ortak dolaşım sıralar arasındaki geniş koridorlardan geçer. Bitişik oda sınırlarında kalan ince derzler dolaşım alanı değildir.

## Uygulama

Izgara 67 × 47, elmas 64 × 32 px. Mobilya x/y değeri ayak izinin arka köşesi, w/d karo, h piksel. Katmanları x+y derinliğine göre sırala. Sandalye yaklaşımı seats.approach ile belirtilir. Sofa üzerindeki iki yer tek mobilyaya aittir. rooms.doors aralıkları mutlak karo koordinatlarıdır. Dış duvarlar yalnız x=0 ve y=0 üzerinde yükselir. Diğer oda kenarları 54 px camdır. Ortak sınırdaki camı bir kez çiz. Sahne boyutu ve kamera sınırları yeni kat ölçülerinden türetilmelidir.

## Hareket ve ışık

PNG’ler durağan tasarım görselleridir. animations kayıtları hareketli alt parçaların mobilya kimliğini verir. Masa ekranlarında kod, akvaryumda balıklar, şöminede alev, masada tenis topu, koşu bantlarında kayış, arcade ekranlarında döngü ve masa lambalarında gece ışığı ayrı çizilir. İstanbul saatine bağlı gündüz/gece geçişi ve pencere hava durumu mevcut çalışma zamanında bağlanır. Pırıl koridor ve kafede, Tarçın yatak, ağaç, lounge, kafe ve masalar arasında dolaşır. Yılbaşında duvar ışıkları, çelenkler, kar, buz, şömine çorapları, sıcak çikolata tabelası, ağaç ve Tarçın’ın şapkası görünür.

## Kontrol

Tüm oturma yaklaşım noktaları aynı koridordan 1/8 karo çözünürlükte dört yönlü taşma testiyle erişildi. Camlar ile mobilya ayak izlerine sırasıyla 0,18 ve 0,12 karo pay eklendi. Yılbaşı eşyaları da engel sayıldı. Canlı kampüs üreteci ayrı bir aktarım gerektirir. Bu kontrol canlı motorun rota ve build testlerinin yerini tutmaz.
