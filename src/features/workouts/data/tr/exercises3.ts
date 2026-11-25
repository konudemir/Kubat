// Turkish names and coaching for the bundled exercises (own words), part 3.
import type { ExerciseTr } from './types';

export const EXERCISES_TR_3: Record<string, ExerciseTr> = {
  "Sumo_Deadlift": {
    name: "Sumo Ölü Kaldırış",
    steps: ["Geniş duruşla, ayak uçları dışa dönük, kaval kemiklerin bara yakın dur.", "Kolların düz olarak barı dizlerinin içinden kavra.", "Dizlerini dışa it, sırtını düzleştir ve bardaki boşluğu al.", "Yeri iki yana açar gibi iterek kalk, sonra barı aynı şekilde indir."],
    tips: ["Göğsünü dik, kalçanı bara yakın tut", "Dizler tüm kaldırış boyunca ayak uçlarını takip etsin"],
    mistakes: ["Kalçanın önce hızla yükselmesi", "Dizleri dışarıda tutamayacak kadar geniş duruş"],
  },
  "T-Bar_Row": {
    name: "T-Bar Çekiş",
    steps: ["Barın (köşe bar düzeneği veya T-bar makinesi) iki yanına bas ve tutacağı kavra.", "Sırtın düz, dizler hafif bükülü olarak öne eğil.", "Kürek kemiklerini sıkarak tutacağı göğsüne doğru çek.", "Kolların düzleşene kadar indir."],
    tips: ["Gövde açını koru; yalnızca kollar hareket etsin", "Dirseklerinle çek"],
    mistakes: ["Çekerken doğrulmak", "Beli yuvarlamak"],
  },
  "Chest_Supported_Row": {
    name: "Göğüs Destekli Çekiş (Dambıl)",
    steps: ["Sehpayı yaklaşık 30–45°'ye ayarla ve göğsün pedde olacak şekilde yüzüstü uzan.", "Dambılların dümdüz aşağı sarkmasına izin ver.", "Kürek kemiklerini birbirine sıkarak onları kalçana doğru çek.", "Tam esneyene kadar yavaşça indir."],
    tips: ["Sehpa bel yükünü kaldırır, sıkmaya odaklan", "Göğsünü pedde tut"],
    mistakes: ["Ağırlığı savurmak için göğsü pedden kaldırmak", "Çekmek yerine omuz silkmek"],
  },
  "Straight-Arm_Pulldown": {
    name: "Düz Kol Aşağı Çekiş",
    steps: ["Bar veya halat takılı yüksek bir kabloya dönük, hafifçe öne eğilerek dur.", "Aparatı kolların düz olarak yaklaşık baş hizasında tut.", "Kollarını düz tutarak yay çizer gibi uyluklarına kadar indir.", "Yavaşça geri yükselmesine izin ver."],
    tips: ["\"Dirsekleri kalçaya\" diye düşün", "Dirseklerde hafif ama sabit bir bükülme koru"],
    mistakes: ["Dirsekleri büküp hareketi itişe çevirmek", "Gövdeyi aşağı yukarı sallamak"],
  },
  "Inverted_Row": {
    name: "Ters Çekiş",
    steps: ["Bir barı (Smith makinesi veya kafes) bel hizasına ayarla ve topukların yerde, altına asıl.", "Vücudunu topuklardan başa düz tut.", "Göğsünü bara doğru çek.", "Kolların düzleşene kadar alçal."],
    tips: ["Kolaylaştırmak için dizlerini bük, zorlaştırmak için ayaklarını yükselt", "Düz kalmak için kalça kaslarını sık"],
    mistakes: ["Kalçanın düşmesine izin vermek", "Göğüs yerine çeneyi bara uzatmak"],
  },
  "Back_Extension": {
    name: "Sırt Ekstansiyonu",
    steps: ["Pedi kalçanın hemen altına ayarla ve ayak bileklerini makaraların altına tak.", "Kollarını göğsünde çapraz yap ve üst gövdenin aşağı sarkmasına izin ver.", "Vücudun düz bir çizgi oluşturana kadar gövdeni kaldır.", "Yavaşça indir."],
    tips: ["Düz çizgide dur; fazla geriye bükülme", "Kolaylaştığında göğsüne bir plaka tut"],
    mistakes: ["Üstte aşırı geriye bükülmek", "Hızla silkelenerek kalkmak"],
  },
  "Good_Morning": {
    name: "Günaydın Hareketi",
    steps: ["Çömelmedeki gibi hafif bir barı sırtının üst kısmına yerleştir.", "Dizler hafif bükülü, kalçanı geri it ve göğsünü indir.", "Gövden yere neredeyse paralel olunca veya arka bacakların gerilince dur.", "Kalçanı öne sürerek yeniden dik dur."],
    tips: ["Hafif başla: bu bir çömelme değil, kalçadan eğilme hareketi", "Sırtını baştan sona düz tut"],
    mistakes: ["Sırtı yuvarlamak", "İnerken dizleri giderek daha çok bükmek"],
  },
  "Close-Grip_Lat_Pulldown": {
    name: "Dar Tutuş Kanat Çekiş",
    steps: ["V tutacak tak ve uylukların pedin altında olacak şekilde otur.", "Kolların başının üzerinde düz, hafifçe geriye yaslan.", "Dirsekler aşağı ve geriye giderken tutacağı üst göğsüne çek.", "Yukarı dönerken kollarının tamamen düzleşmesine izin ver."],
    tips: ["Hareketi dirseklerinle başlat", "Göğsünü tutacağa doğru kaldır"],
    mistakes: ["Gövdeyi çok geriye savurmak", "Tam esnemeden önce durmak"],
  },
  "Arnold_Press": {
    name: "Arnold Pres",
    steps: ["Dambıllar omuzlarının önünde, avuç içleri sana bakacak şekilde otur veya dur.", "Dambılları yukarı iterken avuç içlerini dışa çevir.", "Avuç içleri öne bakarak başının üzerinde bitir.", "İnerken dönüşü tersine yap."],
    tips: ["Dönüşü ayrı bir hareket değil, akıcı yap", "Kaburgalarını aşağıda tut"],
    mistakes: ["Dönüşü aceleye getirmek", "Presi bitirmek için geriye yaslanmak"],
  },
  "Rear_Delt_Fly": {
    name: "Arka Omuz Açış (Dambıl)",
    steps: ["Gövden yere neredeyse paralel olana kadar öne eğil, dambıllar altında sarksın.", "Dirsekler yumuşak, dambılları yanlara kaldır.", "Yaklaşık omuz hizasında dur ve omuzlarının arkasını sık.", "Yavaşça indir."],
    tips: ["Hafif dambıllar ve yüksek tekrar kullan", "Hafifçe serçe parmaklarını önde tut"],
    mistakes: ["Kürek kemiklerini sıkıp işi sırta bırakmak", "Gövdeyi yukarı savurmak"],
  },
  "Front_Raise": {
    name: "Öne Kaldırış",
    steps: ["Dambıllar uyluklarının önünde dur.", "Kollar neredeyse düz, birini veya ikisini öne kaldır.", "Omuz hizasında dur.", "Kontrollü şekilde indir."],
    tips: ["Başparmaklar hafif yukarı bakarsa omuzlar için daha rahat olur", "Gövdeni sabit tut"],
    mistakes: ["Ağırlığı savurmak için geriye yaslanmak", "Baş hizasının üstüne kaldırmak"],
  },
  "Cable_Lateral_Raise": {
    name: "Kabloda Yana Açış",
    steps: ["Alçak bir makaraya yan dön ve tutacağı uzaktaki elinle al.", "Dirsek yumuşak, kolunu yana kaldır.", "Omuz hizasında dur.", "Kablodaki gerginliği koruyarak yavaşça indir."],
    tips: ["Kablo, dambılın aksine altta da gerginliği korur", "Aletten hafifçe uzağa yaslan"],
    mistakes: ["Omuz silkmek", "İnişi kontrol edemeyeceğin bir ağırlık kullanmak"],
  },
  "Machine_Shoulder_Press": {
    name: "Omuz Pres (Makine)",
    steps: ["Koltuğu tutacaklar yaklaşık omuz hizasında başlayacak şekilde ayarla.", "Sırtın pede dayalı otur ve tutacakları kavra.", "Kolların düzleşene kadar yukarı it.", "Tutacaklar omuz hizasına dönene kadar indir."],
    tips: ["Sırtını pedde tut", "Tükenişe yakın güvenli setler için iyi bir seçim"],
    mistakes: ["Koltuğu tutacaklar omuzun altında başlayacak kadar alçak ayarlamak", "Pedden ayrılıp beli bükmek"],
  },
  "Dumbbell_Curl": {
    name: "Pazu Bükme (Dambıl)",
    steps: ["Her elinde bir dambıl, avuç içleri öne bakacak şekilde dur.", "Dirseklerini yanlarında tutarak dambılları yukarı bük.", "Üstte sık.", "Yavaşça tamamen aşağı indir."],
    tips: ["Daha güçlü sıkmak için üstte serçe parmağını hafifçe yukarı çevir", "İkisini birlikte veya sırayla bük"],
    mistakes: ["Kalçayla savurmak", "Dirsekleri öne kaydırmak"],
  },
  "Incline_Dumbbell_Curl": {
    name: "Eğimli Sehpada Dambıl Pazu",
    steps: ["Sehpayı yaklaşık 45–60°'ye ayarla ve kolların dümdüz aşağı sarkarak arkana yaslan.", "Üst kollarını oynatmadan dambılları yukarı bük.", "Üstte sık.", "Tam esneyene kadar indir."],
    tips: ["Gerilmiş başlangıç hafif ağırlıkları bile ağır hissettirir", "Başını ve omuzlarını sehpada tut"],
    mistakes: ["Dirsekleri öne getirmek", "Esnemeyi kısaltmak"],
  },
  "Preacher_Curl": {
    name: "Scott Sehpasında Pazu",
    steps: ["Üst kollarının arkası pedde olacak şekilde scott sehpasına otur.", "Barı avuç içleri yukarı bakacak şekilde, kollar neredeyse düz tut.", "Ön kolların dik olana kadar yukarı bük.", "Sertçe kilitlemeden yavaşça indir."],
    tips: ["Koltuk altlarını pedin üst kenarına yakın tut", "Alt kısmı kontrol et; asıl iş orada"],
    mistakes: ["Dirsekleri pedden kaldırmak", "Hızla düşüp dirseği kilitlemek"],
  },
  "Cable_Curl": {
    name: "Kabloda Pazu Bükme",
    steps: ["Alçak makaraya bir bar tak ve ona dönük dur.", "Barı avuç içleri yukarı bakacak şekilde, kollar düz tut.", "Dirseklerin yanlarında kalırken yukarı bük.", "Kontrollü şekilde indir."],
    tips: ["Sürekli gerginlik yavaş tekrarları değerli kılar", "Kablo hafifçe öne çeksin diye küçük bir adım geri at"],
    mistakes: ["Bükerken geriye yaslanmak", "Dirseklerin öne kayması"],
  },
  "Overhead_Triceps_Extension": {
    name: "Baş Üstü Arka Kol Açma (Dambıl)",
    steps: ["Tek bir dambılı iki elinle başının üzerinde, kollar düz tut.", "Dirseklerini bükerek dambılı başının arkasına indir.", "Arka kolda derin bir gerilme hissedene kadar in.", "Kollarını yeniden düzleştir."],
    tips: ["Dirseklerin yukarı baksın ve birbirine oldukça yakın olsun", "Belin bükülmesin diye karnını sık"],
    mistakes: ["Dirsekleri genişçe açmak", "Beli bükmek"],
  },
  "Skull_Crusher": {
    name: "Alına Açış (EZ Bar)",
    steps: ["Düz sehpada EZ barı kolların düz olarak göğsünün üzerinde tutarak uzan.", "Kollarını hafifçe başına doğru geriye eğ.", "Dirseklerini bükerek barı alnına veya hemen arkasına doğru indir.", "Kollarını yeniden uzat."],
    tips: ["Yalnızca ön kollar hareket etsin", "Başın arkasına indirmek daha fazla esneme sağlar"],
    mistakes: ["Dirsekleri dışa açmak", "Üst kolları oynatıp hareketi baş arkasına çekişe çevirmek"],
  },
  "Cable_Overhead_Triceps_Extension": {
    name: "Kabloda Baş Üstü Arka Kol Açma",
    steps: ["Alçak veya orta makaraya halat tak ve aletten arkanı dönerek dur.", "Halatı dirsekler öne ve yukarı bakacak şekilde başının arkasında tut.", "Kollarını düzleşene kadar öne ve yukarı uzat.", "Halatın yavaşça başının arkasına dönmesine izin ver."],
    tips: ["Denge için bir ayağını önde tut", "Dirsekler sabit kalsın, ön kollar hareket etsin"],
    mistakes: ["Dirseklerin düşmesine izin vermek", "Ağırlığı vücutla savurmak"],
  },
  "Bench_Dip": {
    name: "Sehpada Dips",
    steps: ["Bir sehpanın kenarına otur, ellerin kalçanın yanında, parmaklar önde.", "Ayaklarını öne yürüt ve kalçanı sehpadan kaydır.", "Üst kolların yere yaklaşık paralel olana kadar dirsekleri bükerek alçal.", "Kolların düzleşene kadar yukarı it."],
    tips: ["Sırtını sehpaya yakın tut", "Bükülü dizler kolaylaştırır, düz bacaklar zorlaştırır"],
    mistakes: ["Çok derine inip omuzların önünü zorlamak", "Dirsekleri dışa açmak"],
  },
  "Front_Squat": {
    name: "Önden Çömelme (Halter)",
    steps: ["Barı omuzlarının önüne, dirsekler yüksekte ve parmaklar barın altında olacak şekilde yerleştir.", "Ayakların yaklaşık omuz genişliğinde dur.", "Gövdeni dik ve dirseklerini yukarıda tutarak çömel.", "Ayak ortandan iterek yukarı kalk."],
    tips: ["Kalkarken hareketi dirseklerinle başlat", "Bileklerin sertse kolları çapraz tutmak da olur"],
    mistakes: ["Dirseklerin düşüp barın öne yuvarlanması", "Üst sırtı yuvarlamak"],
  },
  "Goblet_Squat": {
    name: "Kadeh Çömelme",
    steps: ["Bir giryayı veya dambılı iki elinle göğsüne dayalı tut.", "Ayakların omuz genişliğinden biraz geniş, ayak uçları hafif dışa dönük dur.", "Göğsünü dik tutarak dizlerinin arasına otur.", "Tüm ayağınla iterek yeniden kalk."],
    tips: ["Altta dirseklerin dizlerinin iç kısmına değsin", "Çömelme derinliğini öğrenmek için çok iyi"],
    mistakes: ["Topukların kalkması", "Ağırlığın göğsünü öne çekmesine izin vermek"],
  },
};
