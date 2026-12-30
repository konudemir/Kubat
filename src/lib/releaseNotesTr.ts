/**
 * Turkish release notes, keyed by BUILD_LABEL (same entries and bullet counts as
 * releaseNotes.ts; a test checks). Add one with every new English entry.
 */
import type { ReleaseNote } from './releaseNotes';

export const RELEASE_NOTES_TR: Record<string, Pick<ReleaseNote, 'title' | 'notes'>> = {
  '2026-12-30.5': {
    title: "Bugünün adımlarını düzelt",
    notes: [
      "Health Connect yalnızca bağladığın andan itibaren sayar, bu yüzden ilk gün düşük çıkabilir",
      "Kalori kartındaki adım düğmesine dokun, sağlık uygulamandaki sayıyı yaz ve Bugünün adımlarını düzelt'e dokun",
      "Sonra attığın adımlar üstüne eklenir, ertesi gün yine sıfırdan başlar",
    ],
  },
  '2026-12-30.4': {
    title: "0'da kalan adımlar",
    notes: [
      "Kubat artık Health Connect'in kendi toplamına katmadığı adımları da buluyor",
      "Hiçbir uygulama adım paylaşmadıysa kart 0 yerine her zamanki sayını kullanıyor",
      "Neyin eksik olduğunu ve nasıl düzelteceğini görmek için kalori kartındaki adım düğmesine dokun",
    ],
  },
  '2026-12-30.3': {
    title: "Gerçek adımların",
    notes: [
      "Kalori kartı artık tahmin yerine gerçek adımlarını kullanabiliyor. Karttaki adım düğmesine, sonra Gerçek adımlarımı kullan'a dokun",
      "Adımlar Health Connect'ten gelir. Samsung Health ya da Google Fit'te adımları Health Connect ile paylaşmayı aç",
      "Bugün için o ana kadar attığın adımlar sayılır, yani yürüdükçe yaktığın artar",
      "Geçmiş günler o günün adımlarını kullanır; adım verisi olmayan günlerde her zamanki sayın geçerli",
      "Yalnızca adım sayısı okunur ve telefonunda kalır",
    ],
  },
  '2026-12-30.2': {
    title: "Makrolarını kilitle",
    notes: [
      "Hedefler: protein, karbonhidrat veya yağı kilitle. Kalorini değiştirince Makroları ayarla yalnızca kilitsiz olanları değiştirir",
      "Yeni Yüzdeyle paylaştır: örneğin 140 g protein kilitli, kalanın %60'ı karbonhidrat, %40'ı yağ. Kalorini değiştirince gramlar da uyar",
      "Hedeflerin artık kendiliğinden değişmiyor: otomatik ayarlama herkes için kapatıldı",
      "Geri mi istiyorsun? Hedefler'de otomatik kalori ayarını aç; kilitli makroların korunur",
    ],
  },
  '2026-12-30.1': {
    title: "Karın antrenmanları doğru sayılıyor",
    notes: [
      "Setlerinin yarısından fazlası karın çalıştıran antrenman artık karın antrenmanı sayılıyor; kardiyo setleri hesaba katılmıyor",
      "İçe aktardığın ya da kendin eklediğin karın hareketleri adından tanınıyor",
      "Adı Karın olan antrenman her zaman karın antrenmanı sayılıyor",
      "Tahmin yanlışsa antrenmanı aç ve Karın antrenmanı düğmesini değiştir (karın antrenmanlarını ayrı takip ediyorsan)",
    ],
  },
  '2026-12-28.2': {
    title: "İçe aktarma temizliği",
    notes: [
      "Bu akşamki hatalı Strong aktarımı, hareketleri ve setleriyle birlikte silindi",
      "Kubat'ta kaydettiğin antrenmanlar olduğu gibi duruyor",
      "Strong dosyanı doğru birimle yeniden içe aktarabilirsin",
    ],
  },
  '2026-12-28.1': {
    title: "Günlük kalori açığın",
    notes: [
      "Beslenme ve Bugün ekranlarındaki büyük sayı artık başka bir şey yemezsen bütün günün kalori açığı",
      "Hemen altında: bütün gün yaktığın ve yediğin kalori",
      "Yaktığından fazla yersen onun yerine kalori fazlanı gösterir",
    ],
  },
  '2026-12-27.2': {
    title: "Önce yakılan ve yenen",
    notes: [
      "Beslenme sayfası artık önce o gün şu ana kadar yaktığın kaloriyi, sonra yediklerini gösteriyor",
      "Altında küçük yazıyla: gün sonunda ne kadar yakmış olacağın ve kalori açığın ya da fazlan",
      "Kalan kalori tek bir küçük satıra indi; üstteki düğme eski kartı yine geri getirir",
      "Bugün ekranı ve takvimdeki gün sayfası da aynı kartı gösterir",
    ],
  },
  '2026-12-27.1': {
    title: "Günlük kalori yakımın",
    notes: [
      "Bugün ekranı artık gün sonuna kadar yaklaşık kaç kalori yakacağını gösteriyor",
      "Dinlenme yakımını, genelde attığın adımları ve o gün bitirdiğin antrenmanları hesaba katar",
      "Hemen altında, yediklerine göre kalori açığını ya da fazlanı görürsün",
      "Genelde ne kadar yürüdüğünü ayarlamak için kartın üstündeki adım düğmesine dokun",
      "Eski kartı mı istiyorsun? Sağ üstteki küçük düğme kalan kaloriye geçirir ve geri döndürür",
    ],
  },
  '2026-12-25.2': {
    title: "Bütün bir antrenmanı paylaş",
    notes: [
      "Antrenmanlarından birini aç ve üstte, düzenle düğmesinin yanındaki yeni paylaş düğmesine dokun",
      "Arkadaşın her hareketi setleri, tekrarları, dinlenmeleri ve süpersetleriyle görür, hesap gerekmez",
      "Kubat hesabı varsa tek dokunuşla kendi antrenmanlarına ekler, senin özel hareketlerin de dahil",
      "Ağırlıkların ve notların asla bağlantıda yer almaz",
    ],
  },
  '2026-12-25.1': {
    title: "Egzersize göre libre ya da kilo",
    notes: [
      "Artık her egzersizin kendi ağırlık birimi var: makineler ve kablolar libre, dambıllar kilo ile başlar",
      "Antrenmanda ağırlıkların üstündeki kg ya da lb başlığına dokunarak, şablon düzenleyicide veya egzersiz sayfasında değiştirebilirsin",
      "Geçmiş, rekorlar, plaka hesaplayıcı ve ısınma setleri egzersizin birimini kullanır; toplamlar uygulama biriminde kalır",
      "Strong'dan içe aktarma artık yeni dosyaları da okur, dinlenme sürelerini atlar ve daha çok egzersizi adından tanır",
      "Strong'a makine librelerini kilo olarak yazdıysan içe aktarırken \"Hep libre (lb)\" seç",
    ],
  },
  '2026-12-24.2': {
    title: "Egzersiz paylaş",
    notes: [
      "Herhangi bir egzersizi aç ve üstteki paylaş düğmesine dokunarak arkadaşına gönder, kendi egzersizlerin de dahil",
      "Bağlantı her tarayıcıda açılır, bakmak için hesap gerekmez",
      "Kubat hesabı olan biri paylaşılan egzersizi tek dokunuşla kendi listesine ekleyebilir",
      "Yalnızca egzersiz paylaşılır; antrenmanların, ağırlıkların ve adın asla paylaşılmaz",
    ],
  },
  '2026-12-24.1': {
    title: "Daha akıcı, daha hızlı Kubat",
    notes: [
      "Egzersiz listesi, egzersiz sayfaları ve egzersiz çizimleri daha hızlı açılıyor ve akıcı kayıyor",
      "Bir şey yüklenirken iki kez dokunmak artık onu iki kez açmıyor, iki kez geri gitmiyor ve iki kez kaydetmiyor",
      "Çok egzersizli bir antrenmanda ağırlık yazmak ve setleri işaretlemek daha hızlı",
      "Arka planda kaydetme ve eşitleme artık uygulamayı takıltmıyor",
      "Yenileme simgesi yalnızca sen aşağı çektiğinde görünüyor",
    ],
  },
  '2026-12-13.2': {
    title: "İçecekler, alternatifler, seriler, paylaşım ve widget",
    notes: [
      "Beslenme'de kahve, çay, enerji içeceği ve alkol kaydedebilirsin; İçecekler sayfası bugünkü kafeini ve alkolü gösterir",
      "Yeni promil sayfası: kaydettiğin içeceklere göre tahmini kandaki alkol seviyeni gör, kaydetmeden içecek ekleyip çıkararak dene",
      "Bir egzersize alternatif ekle (şablonda ya da egzersiz sayfasında), antrenmanda kartını yana kaydırarak değiştir",
      "Bugün'de seriler: besin kaydı, protein, su, antrenman, kreatin ve alkolsüz günler, en iyi serinle birlikte",
      "İlerleme kartı paylaş: gün, hafta, ay ya da yıl seç ve kartta görmek istediğin değerleri belirle",
      "Bugünkü kalori, protein ve suyu gösteren ana ekran widget'ı (yeni uygulama kurulumu gerekir)",
    ],
  },
  '2026-12-13.1': {
    title: "Öğünlerinde kreatin",
    notes: [
      "Bir öğünü kaydederken ya da düzenlerken yeni \"Kreatin ekle\" düğmesiyle kreatin ekleyebilirsin",
      "İçinde kreatin olan bir öğün ya da kayıtlı öğün, o gün kreatini ayrıca dokunmadan alındı olarak işaretler",
      "Yapay zekâ sohbetinde kreatinden bahsedersen öğüne ekler; bahsetmezsen hiç sormaz",
      "Yapay zekâ sohbeti artık kaydetmeden önce her öğünün kalorisinin yanında protein, karbonhidrat ve yağını da gösterir",
    ],
  },
  '2026-12-06.2': {
    title: "Yapay zekâya sor: ne gönderileceğini sen seç",
    notes: [
      "Yapay zekâya sor ekranında artık her veri türü için bir kutu var: Spor, Besin, Su, Kilo, Ölçüler, Kreatin, Aralıklı oruç ve Hakkımda",
      "Kubat'ın kaydettiği her şey gidebilir: kreatin günleri ve dozu, oruçlar ve koruma kalorisi tahminin",
      "Bir kutuya dokunarak aç ya da kapat; sadece su, ya da spor ve kilo, istediğin her karışımı gönder",
      "Üstteki Tümünü seç / Temizle hepsini birden değiştirir",
    ],
  },
  '2026-12-06.1': {
    title: "İlerlemeni yapay zekâya sor",
    notes: [
      "Bugün ekranında, Yakılan kalori'nin altında yeni: \"İlerlemeni yapay zekâya sor\"",
      "Bir dönem (bir gün, bir hafta, bir ay ya da istediğin tarihler) ve ne gönderileceğini seç: Spor, Beslenme, İkisi ya da Tümü",
      "Kubat antrenmanlarını, yediklerini, suyunu ve kilonu tek bir metne yazar ve ChatGPT, Claude ya da Gemini'yi bu metinle açar",
      "Yapay zekâ metni okur ve ne öğrenmek istediğini sorar; ilerlemen hakkında her şeyi sorabilirsin",
      "Göndermeden önce metnin tamamını okuyabilirsin; Kubat kendisi hiçbir şey göndermez",
    ],
  },
  '2026-12-05.3': {
    title: "Kas haritası: atladıklarını gör",
    notes: [
      "3D vücut artık parmağını takip ediyor: sağa sürüklersen sağa döner",
      "Hiç set almayan kaslar kırmızı, az çalışılanlar turuncu; böylece eksikler çalışılan kasların yanında hemen göze çarpar",
      "Ana kaslarda (göğüs, sırt, bacak, kalça, yan omuz) eksikler en belirgin; küçük kaslarda hafif",
      "Yeni Denge puanı ve atlanan kaslar listesi, en önemliden başlayarak — birine dokun, vücutta göster",
      "İlerleme kartı o aralıkta atladığın ana kasları yazıyor",
    ],
  },
  '2026-12-05.2': {
    title: "Karın antrenmanları ayrı — istersen",
    notes: [
      "Hedefler → Antrenmanlar'da yeni anahtar: \"Karın antrenmanlarını ayrı takip et\". Varsayılan olarak kapalı",
      "Kapalıyken: takvim halkası her antrenmanı üst üçte birin tamamında gösterir ve tek bir haftalık antrenman hedefin olur",
      "Açıkken: üst üçte bir, normal antrenman ve karın antrenmanı parçalarına bölünür",
      "Açıkken: haftalık hedefin ikiye ayrılır, salon antrenmanı ve karın antrenmanı; Antrenmanlar sekmesinde her birinin kendi çubuğu olur",
    ],
  },
  '2026-12-05.1': {
    title: "3B kas haritası",
    notes: [
      "Yeni 3B kas haritası (İlerleme → Güç): vücudu döndürmek için kaydır, ne kadar çalıştığını görmek için bir kasa dokun",
      "Kaslar haftalık set sayısına göre yanar: biraz, koruma, 10–20 setlik gelişim bölgesi ya da çok yüksek",
      "Son haftayı, ayı, yılı ya da istediğin gün sayısını seç",
      "Her hareket artık bir setin her kası ne kadar çalıştırdığını gösteriyor (ör. bench press: göğüs tam set, arka kol yarım), kas çalışmalarına dayanarak",
      "Birçok hareketin kas listesi düzeltildi: squat artık arka bacak sayılmıyor, deadlift ve hip thrust kalçayı doğru sayıyor",
    ],
  },
  '2026-12-04.1': {
    title: "Daha akıllı antrenman kalorisi ve karın günleri",
    notes: [
      "Yakılan kalori artık kaydettiğin antrenmanları set set hesaplıyor: her hareketin çalıştırdığı kaslar, tekrar ya da süren ve setler arası dinlenme",
      "Bacak ve sırt günleri kol ya da karın günlerinden fazla sayılır; yoğun 45 dakika, yavaş 90 dakikadan fazla sayılır",
      "Koşu bandı, bisiklet ve kürek setlerinde mesafe girdiysen hızın kullanılır",
      "Tüm takvimlerde gün halkasının antrenman kısmı artık ikiye bölündü: normal antrenman büyük sol parçayı, karın antrenmanı küçük sağ parçayı yakar",
      "Setlerinin %80'inden fazlası karın kaslarını çalıştırıyorsa antrenman karın antrenmanı sayılır",
    ],
  },
  '2026-12-02.1': {
    title: "Protein aralığın",
    notes: [
      "Protein artık Bugün ve Beslenme ekranlarında karbonhidrat ve yağın üstünde kendi çubuğuna sahip",
      "Gölgeli bant kişisel aralığını gösterir (vücut ağırlığının kilosu başına 1,6–2,2 g, kilo verirken biraz daha fazla)",
      "Küçük bir işaret günlük protein hedefini gösterir; hedefin aynı kalır",
      "Çubuğun altındaki satır aralığa ne kadar kaldığını ve daha ne kadarının işine yarayacağını söyler",
    ],
  },
  '2026-12-01.1': {
    title: "Malzemelerden oluşan öğünler",
    notes: [
      "Öğündeki her besin artık miktarı olan bir malzeme: + ya da −'ye dokun (veya sayı yaz), kalori ve makrolar da değişsin",
      "Birimi anında değiştir: dilimden grama, yemek kaşığından ml'ye",
      "Malzemelerim: peynir dilimlerin gibi markalı ürünleri kaydet, sonra tek dokunuşla istediğin öğüne ekle",
      "Kayıtlı malzemelerin yapay zekâ istemine eklenir; onlardan bahsettiğinde yapay zekâ tam değerlerini kullanır",
      "Geçmiş bir öğünü değiştirerek tekrar kaydet: Son öğünlerden (kalem) ya da kayıtlı öğüne uzun basarak",
      "Yapay zekâ artık öğünleri malzemelerine ayırıyor ve hangi ürünleri kaydedeceğini önerebiliyor",
    ],
  },
  '2026-11-29.3': {
    title: "Tempo ve saatteki kalori",
    notes: [
      "Yakılan kalori: yürüyüş, koşu ve doğa yürüyüşünde mesafe yerine temponu (km ya da mil başına dk:sn) yazabilirsin",
      "Bisiklette ortalama hızını yaz",
      "Saatinden ya da makineden bir sayı mı var? Aktif ya da toplam kalori olarak ekle, Kubat olduğu gibi kullanır",
      "Kubat karşılaştırabilmen için kendi tahminini de sayının yanında gösterir",
    ],
  },
  '2026-11-29.2': {
    title: "Yakılan kalori hesaplayıcı",
    notes: [
      "Yeni Yakılan kalori sayfası: Bugün ekranından ya da + düğmesinden aç",
      "Adımlarını yaz, koşudan tenise, bahçe işine kadar yaklaşık 50 aktivitelik katalogdan seç ya da istediğin başka bir şeyi ekle",
      "O gün kaydettiğin antrenmanlar tahminiyle birlikte kendiliğinden görünür",
      "Yaşını, cinsiyetini, boyunu ve kilonu kullanır; profiline dokunmadan yalnızca bu tahmin için değiştirebilirsin",
      "Daha isabetli bir tahmin için mesafe ya da ortalama nabız ekleyebilirsin",
      "Yalnızca yardımcı bir araç: hiçbir şey kaydedilmez, hedeflerin aynı kalır",
    ],
  },
  '2026-11-29.1': {
    title: "Yapay zekâ her zamanki yemeklerini hatırlar",
    notes: [
      "Yapay zekâ öğün istemi artık sohbetten, daha önce bahsettiğin yemekleri (ör. \"her zamanki omletim\") geçmişte aramasını ister",
      "Bulduğu markayı, miktarı ve değerleri kullanır, sana tekrar sormaz",
      "Türkçe ve İngilizcede çalışır",
    ],
  },
  '2026-11-28.1': {
    title: "Şifreni değiştir",
    notes: [
      "Profil → Hesap → Şifreyi değiştir ile giriş yapmışken yeni bir şifre belirleyebilirsin",
      "Yeni şifre kayıttaki kurallara uyar ve emin olmak için iki kez yazarsın",
      "Şifreyi değiştirdikten sonra telefonda da webde de oturumun açık kalır",
    ],
  },
  '2026-11-27.2': {
    title: "Her takvimde eşit halkalar",
    notes: [
      "Gün halkası artık üç eşit parça: antrenman, kalori ve protein üçte birer pay alır",
      "Uygulamadaki her tarih seçici halkaları gösterir, böylece seçerken o günün nasıl geçtiğini görürsün",
      "Antrenman takvimi de düz noktalar yerine aynı halkaları kullanır",
    ],
  },
  '2026-11-27.1': {
    title: "Kubat artık tarayıcında",
    notes: [
      "Kubat artık web uygulaması olarak da çalışıyor: aynı hesapla giriş yap, her şey orada",
      "Dizüstü ya da masaüstü bilgisayarda alttaki çubuğun yerini kenar menüsü alır, sayfalar ortada tek sütunda durur",
      "Hatırlatıcılar, barkod kamerası ve panodan okuma telefon uygulamasında kalır; web'de barkod numarasını yazar, yapay zekâ cevabını yapıştırırsın",
      "Açık web sekmeleri yeni sürüm hazır olunca haber verir: yenilemek için tıkla",
    ],
  },
  '2026-11-26.1': {
    title: "Bir bakışta okunan takvim",
    notes: [
      "Katıldığın günden beri her günün takvimde bir halkası var",
      "Antrenman yaptıysan üst yarı, kalori hedefinin altında kaldıysan sol alt, protein hedefinin %80'ine ulaştıysan sağ alt dolar",
      "Dolu ve kalın yay hedefin tuttuğunu, ince ve soluk yay yaklaştığını gösterir",
      "Ay özeti artık hem kalori hem protein hedefini tuttuğun günleri gösterir",
      "Beslenme ve Antrenman geçmişindeki tarih seçici de aynı halkaları kullanır",
    ],
  },
  '2026-11-25.5': {
    title: "Daha kısa ve sakin yapay zekâ sohbetleri",
    notes: [
      "Yapay zekâ istemi çok kısa cevaplar ister: her öğün için kalorisiyle bir satır, sonra tek bir soru",
      "Artık her mesajın sonunda \"Sıra sende\" yok",
      "Yalnızca son cevap \"Bitti\" ile biter: kodu kopyala ve Kubat'a yapıştır",
      "Yapay zekâ yalnızca değerleri gerçekten değiştirecekse soru sorar; yoksa normal bir porsiyon varsayar",
    ],
  },
  '2026-11-25.4': {
    title: "Barkod okuyucu ve daha güvenli giriş (yeni APK)",
    notes: [
      "Barkod okut: Beslenme → Öğün kaydet → Barkod okut, paketli gıdayı Open Food Facts'ten okur; miktarı seç ve öğününe ekle",
      "Girişin artık normal uygulama depolaması yerine telefonun güvenli deposunda tutuluyor; oturumun açık kalır",
      "Kubat verileri artık Google telefon yedeklerine kopyalanmıyor",
      "Verilerimi dışa aktar → Paylaş artık boyutu ne olursa olsun gerçek bir .json dosyası gönderir",
      "Bu güncelleme yeni APK gerektirir: bir kez kur, sonra güncellemeler her zamanki gibi gelir",
    ],
  },
  '2026-11-25.3': {
    title: "Salon araçları, oruç sayacı, özetler ve içe aktarma",
    notes: [
      "Antrenman: her egzersiz menüsünde plaka hesaplayıcı, egzersiz sayfasında 1TM yüzdesi ve tekrar maksimumu tablosu, İlerleme → Güç'te kas başına haftalık set",
      "Beslenme: isteğe bağlı oruç sayacı (Profil → Tercihler'den aç), haftalık özette tutan hedefler ve bir besinin miktarını değiştirince (150 g → 200 g) kalori ve makroları da değişir",
      "Kilo: her tartının yanında eğilim kilosu; İlerleme → Vücut, bu hızla hedef kilona ne zaman ulaşacağını gösterir",
      "Yeni ay ve yıl özeti (İlerleme → Ay ve yıl özeti)",
      "İçe aktarma: bir Kubat yedeğini geri yükle ya da antrenmanlarını Strong veya Hevy'den getir (Profil → Verilerin → Veri içe aktar)",
    ],
  },
  '2026-11-25.2': {
    title: "Yapay zekâ cevabını kopyalamak daha kolay",
    notes: [
      "Yapay zekâ son cevabını bir kod kutusuna koyar; metni seçmek yerine Kopyala düğmesine dokunabilirsin",
      "Her yapay zekâ mesajı, sıradaki adımı açıkça söyleyen bir satırla biter",
      "Cevap hazır olduğunda yapay zekâ BİTTİ der: kopyala ve Kubat'a yapıştır",
    ],
  },
  '2026-11-25.1': {
    title: "Şablonlar antrenmanlarını takip eder",
    notes: [
      "Şablonundan farklı bir antrenmanı bitirdiğinde Kubat ne yapacağını sorar: sadece ağırlık ve tekrarları güncelle, şablonu bu antrenmanla değiştir veya olduğu gibi bırak",
      "Push şablonun artık az önce yaptığın Push antrenmanıyla aynı (tek seferlik güncelleme)",
      "Kubat sadece gerçekten bir şey değiştiyse sorar; soruyu kapatırsan şablon olduğu gibi kalır",
    ],
  },
  '2026-11-24.6': {
    title: "21 yeni salon egzersizi",
    notes: [
      "Yeni makineler: arka kol açma, tek taraflı kürek, arka omuz açış, oturarak bacak pres, eğimli göğüs pres, yana açış, pazu bükme, mekik, bacak açma ve kapama, destekli barfiks",
      "Ayrıca yeni: ters eğimli bench, Smith makinesinde bench ve çömelme, dambıl pullover, dik kürek, omuz silkme, EZ bar pazu, konsantrasyon pazu, baldır pres, kabloyla arkaya bacak tekme, altıgen bar ölü kaldırış",
      "Dambıl Pazu Bükme artık Pazu Bükme (Dambıl) adını taşıyor",
      "İtiş, Çekiş ve Bacak antrenmanların artık tam bu makineleri kullanıyor",
    ],
  },
  '2026-11-24.5': {
    title: "Kendi İtiş, Çekiş ve Bacak antrenmanların",
    notes: [
      "İtiş, Çekiş ve Bacak antrenmanları artık kendi makine programını, ağırlık ve tekrarlarınla birlikte içeriyor",
      "İtiş: göğüs pres, pec deck, omuz pres, yana açış, triseps pushdown",
      "Çekiş: lat pulldown, oturarak kürek, arka omuz açış, dambıl curl, çekiç curl. Bacak: bacak uzatma, bacak pres",
      "Mevcut İtiş, Çekiş ve Bacak antrenmanların bir kez güncellendi; adları aynı kalıyor",
    ],
  },
  '2026-11-24.4': {
    title: "Kaydırma ve dokunma yeniden çalışıyor",
    notes: [
      "Düzeltildi: bir sekmede kaydırmak veya dokunmak Kubat'ı kapatabiliyor ya da tepkisiz bırakabiliyordu",
      "Sekmeler arasında sağa sola kaydırma şimdilik kapalı. Alttaki sekme çubuğunu kullan",
      "Sekmeler kayarak değil, yeniden yumuşakça belirerek açılıyor",
    ],
  },
  '2026-11-24.2': {
    title: "Boğa Kubat ile tanış, kaydırma düzeldi",
    notes: [
      "Düzeltildi: sekme değiştirmek için sola veya sağa kaydırmak uygulamayı kapatıyordu. Artık sekmeler arasında olması gerektiği gibi geçiyor",
      "Ekranın tam kenarından başlayan kaydırmalar Android'e bırakılır; böylece geri hareketi çalışmaya devam eder",
      "Geri tuşu diğer sekmelerden Bugün'e götürür; Bugün'de Kubat'tan çıkmak için iki kez geri bas",
      "Profil → Uygulama'da yeni Çökme kaydı: bir şey ters giderse ayrıntılar telefonuna kaydedilir, düzeltme için kopyalayabilirsin",
      "Yeni logo: Boğa Kubat; uygulama simgesinde, açılış ekranında ve giriş ekranında",
    ],
  },
  '2026-11-24.1': {
    title: "Daha sade Bugün, kaydırarak silme, yeni açılış ekranı",
    notes: [
      "Bugün sayfasındaki kalori kartının ince bir çerçevesi var, böylece arka plandan ayrılıyor",
      "Bugün sayfasında bir öğünü sola kaydırarak silebilirsin, tıpkı Beslenme'deki gibi (Geri al ile)",
      "Sola veya sağa kaydırınca Bugün, Antrenman, Beslenme ve İlerleme arasında daha güvenilir geçilir; yukarı aşağı kaydırmak sekmeyi asla değiştirmez",
      "Vitamin ve mineraller kaldırıldı; yapay zekâ istemi artık bunları sormuyor",
      "Koşu ve GPS kaldırıldı: Kubat artık konumunu istemiyor",
      "Açılış ekranı artık uygulamanın açık kil renklerini kullanıyor",
    ],
  },
  '2026-11-23.4': {
    title: "Kurulum bitince bitmiş kalır",
    notes: [
      "Düzeltildi: kurulumu bitirdikten sonra Kubat tüm kurulum sorularını yeniden sorabiliyordu (örneğin yapay zekâ uygulamasından döndüğünde). Cevapların artık hemen hesabına kaydediliyor",
      "Adın e-postanın son kısmından önerilir; yani soyadın değil adın",
      "Bu güncellemeden sonra kurulum bir kez daha gelirse bir kez daha bitir, artık bitmiş kalacak",
    ],
  },
  '2026-11-23.3': {
    title: "Daha basit öğün kaydı, daha canlı egzersiz resimleri",
    notes: [
      "Beslenme artık tek bir öğün listesi: kahvaltı, öğle, akşam ve ara öğün ayrımı yok. Tek büyük bir Öğün kaydet düğmesi",
      "Öğün kaydı net bir seçimle başlar: yapay zekâ sohbeti, besinlerin, sadece kalori veya kendin girmek",
      "Yapay zekâ yolunun numaralı adımları var: istemi kopyala, yapay zekâ uygulamasına yapıştırıp öğününü anlat, cevabını kopyala, buraya yapıştır",
      "Egzersiz resimleri daha büyük, gerçek bir vücut gibi görünüyor ve tekrarın tamamında akıcı şekilde hareket ediyor",
      "6 saatten uzun süre açık kalan bir antrenman, Kubat'ı açtığında temizlenir: boşsa silinir, değilse kaydetmek mi silmek mi istediğin sorulur",
    ],
  },
  '2026-11-23.2': {
    title: "Kubat artık Türkçe, sekmeler arasında kaydır",
    notes: [
      "Tüm uygulama artık Türkçe veya İngilizce: her ekran, mesaj, bildirim ve yapay zekâ istemi",
      "Dili Profil → Tercihler → Dil'den seç (Telefon, English veya Türkçe)",
      "92 egzersizin hepsinin Türkçe adı, adımları, form ipuçları ve sık yapılan hataları var",
      "Sayılar ve tarihler dili izler (Türkçede 82,5 kg ve 23 Kasım)",
      "Bugün, Antrenmanlar, Beslenme ve İlerleme arasında geçmek için herhangi bir yerde sağa veya sola kaydır. Beslenme'de günü değiştirmek için tarihi kaydır",
    ],
  },
  '2026-11-23.1': {
    title: "Daha temiz İngilizce ve Türkçe metinler",
    notes: [
      "Hukuki ekranlar ve metinler artık tamamen tek dilde: İngilizcede Türkçe, Türkçede İngilizce kelime yok",
      "Türkçe telefonda hesabını silerken DELETE yerine SİL yazman istenir",
      "Tüm verilerini silerken soru ve onay artık telefonunun dilinde",
      "Metin sürümleri İngilizcede “draft”, Türkçede “taslak” olarak görünür",
      "Hesap silme web sayfası bir seferde tek dil gösterir ve dil değiştirme bağlantısı vardır",
    ],
  },
  '2026-11-22.6': {
    title: "Daha akıllı antrenmanlar, vitaminler, hatırlatıcılar ve haftalık değerlendirme",
    notes: [
      "Tamamlanan antrenmanlar düzenlenebilir: Geçmiş'ten birini aç ve setleri, egzersizleri, tarihi veya süreyi değiştirmek için Düzenle'ye dokun",
      "Süreli ve kardiyo setleri (ön köprü, kürek, koşu…), ısınma, azaltmalı ve tükeniş setleri ve süper setler: bir egzersizi menüsünden sonrakine bağla",
      "Egzersiz kütüphanesi 92 egzersize çıktı; her birinde adımlar, form ipuçları ve sık yapılan hatalar var",
      "Yapay zekâ ile kaydet artık vitamin ve mineralleri de tahmin ediyor; Beslenme'de yeni bir kartta görünür",
      "İsteğe bağlı hatırlatıcılar: tartım (Kubat bir kez sorar), kreatin ve su Tercihler'de. Ayrıca Bugün'de Haftalık değerlendirme",
      "Bir kayıt reddedilirse artık Tekrar dene düğmeli bir uyarı görürsün; Kubat daha küçük çevrimdışı önbellekle daha hızlı açılır",
    ],
  },
  '2026-11-22.5': {
    title: "Yeni renkler: Çöl Kili ve Kor Gecesi",
    notes: [
      "Açık tema artık Çöl Kili: kiremit vurgulu sıcak kil tonları",
      "Koyu tema artık Kor Gecesi: parlayan kehribar vurgulu sıcak kömür rengi",
      "Tema artık yalnızca Açık veya Koyu (varsayılan Açık). Sistem'i kullanıyorsan artık Açık'tasın",
      "Palet önizlemesi Tercihler'den kaldırıldı",
    ],
  },
  '2026-11-22.4': {
    title: "Profilin her yerde, dürüst seriler",
    notes: [
      "Profil resmin artık Bugün, Antrenmanlar, Beslenme ve İlerleme'nin sağ üstünde. Profilini açmak için dokun",
      "Seriler ve kayıtlı günler yalnızca besin kaydettiğin günleri sayar. Tek başına su, tartım veya antrenman artık sayılmaz",
      "Bugün'deki hafta şeridindeki noktalar da aynı kuralı izler",
      "Profil → Kayıtlı günler ve Gün serisi de bunu kullanır",
    ],
  },
  '2026-11-22.3': {
    title: "Önce yapay zekâ, hızlı eklemede kreatin, Kubat tarzı onaylar",
    notes: [
      "Öğün kaydetmek artık + düğmesinden de Yapay zekâya anlat ile açılır. Besin arama bir dokunuş uzakta",
      "Hızlı ekle (+) suyun üstünde bir Kreatin kutucuğu içerir: aldığında dokun, geri almak için tekrar dokun",
      "Beslenme'de Kreatin kartı artık suyun üstünde",
      "“Antrenmandan vazgeçilsin mi?” gibi sorular artık sade telefon pencereleri yerine Kubat sayfaları olarak görünür",
    ],
  },
  '2026-11-22.2': {
    title: "Daha düzenli yapay zekâ kayıt düğmeleri",
    notes: [
      "Yapay zekâ istemini kopyala artık en üstte, hemen altında Yapay zekâda aç; ikisi de tam genişlikte",
      "Yapay zekâda aç; ChatGPT, Claude ve Gemini'yi adıyla listeler ve her durumda istemi senin için kopyalar",
      "Yapay zekâ sohbetinde istemden sonra öğününü anlat; sorduğunda hangi öğünlerin düzenli öğün olarak kalacağını söyle",
    ],
  },
  '2026-11-22.1': {
    title: "Daha akıllı yapay zekâ kaydı, antrenmanların ve ölçülen koruma kalorisi",
    notes: [
      "Yapay zekâ ile öğün kaydı: istemi kopyala veya ChatGPT, Claude ya da Gemini için “Yapay zekâda aç”a dokun, sonra öğününü sohbette anlat. Yapay zekâ hangi öğünlerin düzenli kalacağını sorar ve bunlar Kayıtlı öğünler'e eklenir",
      "Antrenmanlar: en üstte düzenle, arşivle ve sil düğmeleriyle “Antrenmanların”. Her egzersizi, seti ve ağırlığı görmek için birine dokun, sonra Antrenmanı başlat. Geçmiş ve yeni antrenman takvimi sağ üstte",
      "Koruma kalorisi (TDEE) artık 14 tam günün olduğunda yediklerinden ve kilo eğiliminden ölçülür; kalori hedefin onu takip eder (Hedefler → Kaloriyi otomatik ayarla)",
      "Çok az yiyecek kaydedilen günler için tek bir hızlı soru: tam bir gün müydü? Hayır dediğin günler ortalamalarına dahil edilmez",
      "Beslenme'de yeni Kreatin kartı: aldığında dokun. Başlangıcı kilo grafiğinde görünür",
      "Tartım ipucu ve isteğe bağlı günlük tartım hatırlatıcısı (Beslenme → Kilo veya Profil → Tercihler)",
    ],
  },
  '2026-11-21.13': {
    title: "Gizlilik, onay ve hesap silme",
    notes: [
      "Yeni Profil → Gizlilik: neyi ne zaman onayladığını gör, her metni İngilizce veya Türkçe oku ve sağlık verisi açık rızanı geri al",
      "Hesabı sil artık girişini ve tüm verilerini kalıcı olarak kaldırır (onaylamak için yaz, istersen önce dışa aktar). “Tüm verileri sil” hesabı korur",
      "Kubat, Kullanım Koşulları'nı kabul etmeni ve sağlık verilerin için açık rıza vermeni bir kez ister. Kayıt sırasında doğum yılın sorulur (yalnızca 18+)",
      "İlk Yapay zekâ ile kaydet'ten önce tam olarak neyin gönderildiğini görürsün: yalnızca öğün metni",
      "Egzersiz resimleri artık Kubat'ın kendi çizimleri; yeni adım adım talimatlarla",
      "Profil → Hakkında sağlık uyarısını ve açık kaynak lisanslarını gösterir. Kaloriyi güvenli alt sınırın altına ayarlarsan bir uyarı çıkar",
    ],
  },
  '2026-11-21.12': {
    title: "Daha güvenli hesap ve veriler",
    notes: [
      "Yeni hesaplar e-postalarını 6 haneli bir kodla doğrular ve şifreler artık en az 8 karakter olmalı (güç ipucuyla)",
      "Çıkış yapmak artık Kubat'ın telefonda sakladığı her şeyi temizler; aynı telefonda başka bir hesap giriş yaparsa verilerini asla göremez",
      "Yapay zekâ ile kaydet yalnızca öğün metnini gönderir, cevabı kullanmadan önce kontrol eder ve günlük bir sınırı vardır",
      "Arka planda: verilerinin yalnızca senin tarafından okunabilmesi için daha sıkı veritabanı kuralları",
    ],
  },
  '2026-11-21.11': {
    title: "Mürekkep ve Nane, Gece Yarısı Limonu",
    notes: [
      "Seçtiklerin artık Kubat'ın renkleri: açık temada Mürekkep ve Nane, koyu temada Gece Yarısı Limonu",
      "Açık: temiz, beyaza yakın zemin, siyah düğmeler ve kaloriler için nane yeşili",
      "Koyu: antrenman sırasında kolayca görülen elektrik limon yeşiliyle siyaha yakın zemin",
      "Açık ve koyu arasında Profil → Tercihler → Tema'dan geçiş yap",
      "Tekrar karşılaştırmak istersen palet önizlemesi şimdilik Tercihler'de duruyor",
    ],
  },
  '2026-11-21.10': {
    title: "10 yeni renk paletini dene",
    notes: [
      "Geçici: Profil → Tercihler → Paletler (önizleme) 10 yeni görünüm içerir: 7 açık ve 3 koyu",
      "Her palet kendi renkleriyle gösterilir. Birine dokun, tüm uygulama anında değişir",
      "Açık: Mercan Resifi, İskandinav Ayazı, Matcha, Şeftali ve Erik, Narenciye, Mürekkep ve Nane, Çöl Kili",
      "Koyu: Gece Yarısı Limonu, Derin Okyanus, Kor Gecesi",
      "En sevdiğin açık ve koyu paleti seç ve Claude'a söyle. Diğerleri kaldırılacak",
    ],
  },
  '2026-11-21.9': {
    title: "Taze yeni görünüm: Yulaf ve Menekşe",
    notes: [
      "Kubat artık varsayılan olarak açık; sıcak yulaf rengi arka planlar ve ana düğmeler için cesur bir menekşe. Koyu tema da aynı dokunuşu aldı (Profil → Tercihler'den değiştir)",
      "Her kategorinin her yerde kendi rengi var: kalori menekşe, protein ahududu, karbonhidrat bal, yağ camgöbeği, su mavi, antrenman turuncu",
      "Önemli kartlar hafifçe renklendirildi: kalori, su ve haftalık antrenmanların",
      "Bir bakışta okunması kolay, daha büyük ve kalın sayılar",
      "Kurulum ve koşu ekranları yeni stile uyuyor",
    ],
  },
  '2026-11-21.8': {
    title: "Hedeflerin, senin yolun",
    notes: [
      "Yeni Hedefler ekranı (Profil → Hedefler): kalori, protein, karbonhidrat, yağ (kalori yüzdesiyle), su, hedef kilo ve hız, haftalık antrenman",
      "Önerilen değerler her hedefin yanında Kullan ve Önerilene sıfırla ile kalır",
      "Kalorini değiştirince Kubat makrolarını aynı dağılımla yeniden ölçeklemeyi önerir",
      "Neyin hedefte sayılacağını ve iki su düğmenin boyutunu ayarla",
      "Halkalar, çubuklar, takvim noktaları ve Antrenmanlar sekmesi hedeflerini izler",
    ],
  },
  '2026-11-21.7': {
    title: "Öğünleri doğrudan Bugün'den kaydet",
    notes: [
      "Bugün'de önerilen antrenman yerine artık bir Öğün kaydet kartı var",
      "Günün bu saatine uygun öğünü ve şimdiye kadar ona kaydettiklerini gösterir",
      "Tek dokunuşla besin ara, yapay zekâ istemini kopyala veya (Premium) Yapay zekâ ile kaydet",
      "Son öğününü tek dokunuşla tekrarla; düzenlemek için kayıtlı bir öğüne dokun",
      "Devam eden bir antrenman, sekmelerin üstündeki çubukta hâlâ bir dokunuş uzakta",
    ],
  },
  '2026-11-21.6': {
    title: "Daha sakin, daha hızlı bir Kubat",
    notes: [
      "Yeni görünüm: daha sakin renkler, tek vurgu rengi, küçük birimli büyük ve net sayılar ve her yerde tek simge seti",
      "Antrenmanlar: her set geçen sefer kaldırdığını gösterir. Bir seti işaretle, dinlenme zamanlayıcısı kendiliğinden başlar; altta −15 / +15 / Atla",
      "Antrenman başlığı her zaman süre, hacim ve setleri gösterir. Küçültmek için oka dokun: uygulamayı kullanırken sekmelerin üstündeki çubukta kalır",
      "Süre, hacim, set ve kişisel rekorlarla yeni antrenman özeti",
      "Besin kaydı aramayla başlar: üstte son ve sık öğünler, yalnızca kalori ve makrolar için Hızlı ekle, yapay zekâ seçenekleri bir dokunuş uzakta",
      "Sayılar hizalanır ve artık zıplamaz; büyük sayılar büyük sistem yazısında da okunaklı kalır",
    ],
  },
  '2026-11-21.5': {
    title: "Premium: Yapay zekâ ile kaydet",
    notes: [
      "Premium üyeler yeni bir Yapay zekâ ile kaydet düğmesi alır: öğünü anlat, makrolar hemen gelsin",
      "Bir şey kaydedilmeden önce her şeyi gözden geçirme ekranında yine sen kontrol edersin",
      "Yapay zekâ istemini kopyalamak herkes için ücretsiz kalır",
      "Premium etkinken profilinde küçük bir Premium rozeti görünür",
    ],
  },
  '2026-11-21.4': {
    title: "Verilerini dışa aktar",
    notes: [
      "Profil'de yeni: Verilerin → Verilerimi dışa aktar",
      "Kaydettiğin her şeyi içeren tek bir dosya oluşturur: antrenmanlar, setler, şablonlar, öğünler, besinler, su, tartımlar ve ölçüler",
      "Drive'a, e-postaya veya sohbete paylaş ya da dosyayı doğrudan telefonundaki bir klasöre kaydet",
      "Henüz senkronize edilmemiş değişiklikler de dahil",
    ],
  },
  '2026-11-21.3': {
    title: "Daha hızlı yapay zekâ öğün kaydı",
    notes: [
      "Yapay zekâ istemini mi kopyaladın? Döndüğünde Kubat cevabı panondan okuyup gözden geçirme ekranını senin için açabilir",
      "Kubat panoyu okumadan önce bir kez sorar — İzin ver, Şimdi değil veya Asla'yı seç",
      "Yalnızca geçerli bir öğün cevabı kullanılır; panodaki diğer her şeye dokunulmaz",
      "İstediğin zaman Profil → Tercihler'den aç veya kapat",
    ],
  },
  '2026-11-21.2': {
    title: "Daha kolay su, kendi hedeflerin, hazır antrenmanlar",
    notes: [
      "Suyu Küçük bardak ve Büyük bardak düğmeleriyle kaydet — veya istediğin miktarı yazmak için Özel'e dokun",
      "Kendi kalori, protein, karbonhidrat, yağ ve su hedeflerini belirle — önerilen değerler yanlarında görünmeye devam eder",
      "Fikrini mi değiştirdin? “Kullan”a veya “Tümünü önerilene sıfırla”ya dokun",
      "Antrenmanlar'da yeni İtme, Çekme ve Bacak antrenman şablonları seni bekliyor",
    ],
  },
  '2026-11-21.1': {
    title: "Daha akıcı kurulum",
    notes: [
      "Hedefini ve aktiviteni seçmek artık zıplamak yerine akıcı şekilde kayıyor",
      "Daha sakin cetveller: sürekli titreşim yerine birkaç adımda bir hafif tık",
      "Cetveller canlandı: çizgiler merkezden geçerken büyür ve kaydırırken sayı parlar",
      "Boy ve kilo ayarlarken yaşını ve BMI aralığını gösteren yeni canlı özet",
      "Erkek / kadın için akıcı kayar anahtar",
    ],
  },
  '2026-11-20.10': {
    title: "Cilalar ve düzeltmeler",
    notes: [
      "Klavye artık sayfalardaki, formlardaki ve girişteki metin kutularını kapatmıyor",
      "Bugün ve Beslenme gece yarısından sonra kendiliğinden yeni güne geçiyor",
      "Takvimden öğün düzenleme çalışıyor; silmek için kaydırmak artık günü değiştirmiyor",
      "Küçük ekranlara daha iyi uyum: uzun adlar ve istatistikler artık kesilmiyor",
      "“Yenilikler” artık son güncellemenden beri kaçırdığın her şeyi gösteriyor",
    ],
  },
  '2026-11-20.9': {
    title: "Besin kaydı artık harika hissettiriyor",
    notes: [
      "Yapay zekâ cevabını yapıştırınca kısa bir “öğünün okunuyor…” anı, sonra öğelerin tek tek beliriyor",
      "Öğün kaydederken kart öğün yerine uçuyor ve düğme onay işaretine dönüşüyor",
      "“Kalan kcal” bir kilometre sayacı gibi dönüyor ve hedefe ulaşınca halka parlıyor",
      "Her +250 ml'de bir su bardağı doluyor — ve hedefe ulaşınca su sıçratıyor",
      "Bir öğünü silmek için sola kaydır (Geri al ile); yeniden kaydedilen öğünler halkana doğru “+520 kcal” olarak süzülüyor",
    ],
  },
  '2026-11-20.8': {
    title: "Takvim",
    notes: [
      "Yeni takvim: her günün antrenman, beslenme ve tartımlarını bir bakışta gör",
      "Yeşil nokta = kalori hedefte, kehribar = fazla veya eksik, mor = tartım veya ölçü",
      "Kaydettiğin her şeyi görmek için herhangi bir güne dokun — ve o güne öğün, su, kilo veya geçmiş bir antrenman ekle",
      "Bugün ekranındaki tarihten aç veya hafta şeridinde bir güne basılı tut",
      "Aylık özet: antrenmanlar, hedefteki günler ve kilo değişimi",
    ],
  },
  '2026-11-20.7': {
    title: "Kişisel planın",
    notes: [
      "Yeni hızlı kurulum: birkaç eğlenceli soruyu cevapla, Kubat kalori, makro ve su hedeflerini oluştursun",
      "Boy ve kilo için cetvelleri kaydır — yazmana gerek yok",
      "Hızını seçerken hedef kilona ne zaman ulaşacağını gör",
      "Sonra bir şeyi değiştirmek mi istiyorsun? Profil → Kurulumu yeniden yap",
    ],
  },
  '2026-11-20.6': {
    title: "Yepyeni bir Profil",
    notes: [
      "Profilin yenilendi: büyük profil resmi, bir bakışta istatistiklerin ve daha temiz bir ayar düzeni",
      "Adını değiştirmek için ona dokun — Bugün'deki selamlamada görünür",
      "Yeni: vücut ölçülerini kaydet (bel, göğüs, kalça, kol, uyluk, boyun, vücut yağı) ve eğilimlerini izle",
      "Ölçü grafikleri İlerleme → Vücut'ta da görünür",
      "Günlük hedefler artık mini halkalar olarak gösteriliyor — değiştirmek için Düzenle'ye dokun",
    ],
  },
  '2026-11-20.5': {
    title: "Taze yeni görünüm",
    notes: [
      "Yeni Bugün ekranı: kalorin, antrenmanın, suyun, kilon ve serin bir bakışta",
      "Hızlı kayıt için + düğmeli yeni yüzen gezinme çubuğu (antrenman, öğün, tartım, su)",
      "Vücut, güç ve beslenme grafikleriyle yeni İlerleme sekmesi — değerleri görmek için bir grafiğe dokun veya sürükle",
      "Profil artık Bugün ekranındaki profil resminden açılıyor",
      "Daha akıcı animasyonlar, yeni yazı tipi ve her yerde daha temiz kart tasarımı",
    ],
  },
};
