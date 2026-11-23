// Turkish names and coaching for the bundled exercises (own words), part 1.
import type { ExerciseTr } from './types';

export const EXERCISES_TR_1: Record<string, ExerciseTr> = {
  "Barbell_Bench_Press_-_Medium_Grip": {
    name: "Göğüs Pres (Halter)",
    steps: ["Gözlerin barın altında, ayakların yerde düz olacak şekilde düz bir sehpaya uzan.", "Barı omuz genişliğinden biraz geniş tut, sehpadan al ve kolların düz olarak omuzlarının üzerinde tut.", "Dirsekler hafifçe içe açılı olarak barı kontrollü şekilde göğsünün ortasına indir.", "Kolların düzleşene kadar yukarı it ve tekrarla. Ağır setlerde yardımcı veya güvenlik kolları kullan."],
    tips: ["Barı almadan önce kürek kemiklerini birbirine ve aşağı doğru sık", "Ayaklarını sabit tut ve yere doğru it", "Her tekrarda göğsünde aynı noktaya dokun"],
    mistakes: ["Barı göğsünden sektirmek", "Dirsekleri tamamen yanlara açmak", "Kalçayı sehpadan kaldırmak"],
  },
  "Incline_Dumbbell_Press": {
    name: "Eğimli Dambıl Pres",
    steps: ["Sehpayı 30–45° eğime ayarla ve her elinde bir dambılla arkana yaslan.", "Dambıllar göğüs hizasında, avuç içleri öne bakarak başla.", "Kolların üst göğsünün üzerinde düzleşene kadar yukarı it.", "Yavaşça göğüs hizasına indir ve tekrarla."],
    tips: ["Sehpayı 30–45°'de tut; daha dik olursa omuz presine döner", "Dambılları üst göğsünün yanlarına indir", "Birbirine çarptırmadan yukarı ve hafifçe içe doğru it"],
    mistakes: ["Dambılların yüzüne doğru kaymasına izin vermek", "Kalçan sehpadan kalkacak kadar beli bükmek"],
  },
  "Dumbbell_Bench_Press": {
    name: "Dambıl Göğüs Pres",
    steps: ["Her elinde bir dambılla, ayakların yerde düz olarak düz sehpaya uzan.", "Dambılları kolların düz olarak göğsünün üzerinde tut.", "Dirsekler hafifçe içeride, yavaşça göğsünün yanlarına indir.", "Başlangıca geri it ve tekrarla."],
    tips: ["Uzanırken dambılları dizlerinden yukarı kaldır", "Bileklerini dirseklerinin tam üstünde tut", "Tam hareket açıklığı kullan: altta esnet, üstte kolları kilitle"],
    mistakes: ["Kollar düzken dambılları yere bırakmak", "Bir tarafın geride kaldığı dengesiz itiş"],
  },
  "Barbell_Squat": {
    name: "Halterle Çömelme",
    steps: ["Barı ensenin altına, sırtının üst kısmına yerleştir ve ayakların omuz genişliğinde olacak şekilde sehpadan geri çekil.", "Karın kaslarını sık ve göğsünü dik tut.", "Kalça ve dizleri bükerek aşağı ve geriye otur; dizler parmak uçlarını takip etsin, sırtın nötr kalabildiği kadar derine in.", "Tüm ayağınla iterek kalk ve tekrarla."],
    tips: ["Her tekrardan önce derin bir nefesle karnını sık", "Dizlerini ayak parmaklarınla aynı doğrultuda dışa it", "Bar tüm hareket boyunca ayak ortasının üzerinde kalsın"],
    mistakes: ["Kalkarken dizlerin içe çökmesi", "Topukların yerden kalkması", "Ağırlık arttıkça derinliği kısaltmak"],
  },
  "Barbell_Deadlift": {
    name: "Ölü Kaldırış (Halter)",
    steps: ["Bar ayak ortanın üzerinde, ayakların kalça genişliğinde dur.", "Kalçadan eğil ve barı bacaklarının hemen dışından kavra; sırtını düzleştir ve karnını sık.", "Yeri iterek dimdik ayağa kalk, barı bacaklarına yakın tut.", "Aynı şekilde, önce kalçayı geri göndererek indir ve tekrarla."],
    tips: ["Bar ayak ortanın üzerinde ve kaval kemiklerine yakın başla", "Bar yerden kalkmadan önce bardaki boşluğu al", "Yeri iterek kalk, sonra kalça kaslarını sık"],
    mistakes: ["Bel bölgesini yuvarlamak", "Barın bacaklarından uzaklaşmasına izin vermek", "Hareketin sonunda geriye çok yaslanmak"],
  },
  "Romanian_Deadlift": {
    name: "Romen Ölü Kaldırış",
    steps: ["Halteri uyluklarının önünde tutarak, dizlerin hafif bükülü dik dur.", "Kalçanı geri it ve sırtın düz kalırken barın uyluklarından aşağı kaymasına izin ver.", "Arka bacak kaslarında güçlü bir gerilme hissedince dur; genelde diz veya kaval kemiğinin ortası civarı.", "Kalça kaslarını sıkarak yukarı kalk ve tekrarla."],
    tips: ["Kalçanla bir araba kapısını kapatıyormuş gibi kalçanı geri it", "Dizlerdeki hafif bükülmeyi değiştirmeden koru", "Bar yere değince değil, arka bacakların gerilince dur"],
    mistakes: ["Dizleri daha çok bükerek hareketi çömelmeye çevirmek", "Daha aşağı inmek için sırtı yuvarlamak"],
  },
  "Standing_Military_Press": {
    name: "Ayakta Omuz Pres (Halter)",
    steps: ["Bar omuzlarının önünde, eller omuz genişliğinin hemen dışında olacak şekilde dur.", "Karın ve kalça kaslarını sık.", "Barı başının üzerine dümdüz it; bar yüzünün önünden geçsin diye başını hafifçe geri al.", "Kontrollü şekilde omuzlarına indir ve tekrarla."],
    tips: ["Belin nötr kalsın diye kalça ve karın kaslarını sık", "Barın geçmesi için başını hafifçe geri al, sonra öne getir", "Bar ayak ortanın üzerinde ve kolların kilitli bitir"],
    mistakes: ["Çok geriye yaslanıp hareketi eğimli prese çevirmek", "Barı dümdüz yukarı değil öne doğru itmek"],
  },
  "Dumbbell_Shoulder_Press": {
    name: "Dambıl Omuz Pres",
    steps: ["Her elinde bir dambıl, omuz hizasında, avuç içleri öne bakacak şekilde tut (ayakta veya oturarak).", "Karın kaslarını sık.", "Kolların başının üzerinde düzleşene kadar dambılları yukarı it.", "Omuz hizasına geri indir ve tekrarla."],
    tips: ["Dambıllar kulak hizasında, avuç içleri öne bakarak başla", "Kaburgalarını aşağıda ve karnını sıkı tut", "Omuz silkmeden kolların düzleşene kadar it"],
    mistakes: ["Daha fazla ağırlık kaldırmak için beli bükmek", "Alttaki hareket açıklığını kısaltmak"],
  },
  "Bent_Over_Barbell_Row": {
    name: "Eğilerek Halter Çekiş",
    steps: ["Halteri avuç içleri aşağı bakacak şekilde, dizler hafif bükülü tut.", "Sırtın düz olarak gövden yere neredeyse paralel olana kadar öne eğil; barı sarkıt.", "Dirseklerini geriye sürerek barı alt kaburgalarına çek.", "Kontrollü şekilde indir ve tekrarla."],
    tips: ["Gövden yaklaşık 45° veya daha alçak olana kadar eğil ve o açıyı koru", "Barı alt kaburgalarına doğru çek", "Hareketi dirseklerinle başlat ve kürek kemiklerini sık"],
    mistakes: ["Çekerken doğrulup gövde açısını değiştirmek", "Ağırlığı belinle silkelemek"],
  },
  "One-Arm_Dumbbell_Row": {
    name: "Tek Kol Dambıl Çekiş",
    steps: ["Bir elini (istersen aynı dizini de) sehpaya koy, sırtın düz olsun.", "Diğer elinde dambılı kolun dümdüz sarkacak şekilde tut.", "Dirseğini vücuduna yakın tutarak dambılı kalçana doğru çek.", "Yavaşça indir ve tekrarla, sonra taraf değiştir."],
    tips: ["Sırtını düz ve sehpaya paralel tut", "Dambılı omzuna değil kalçana doğru çek", "Altta kürek kemiğinin öne doğru esnemesine izin ver"],
    mistakes: ["Ağırlığı kaldırmak için gövdeyi döndürmek", "Dambılı trapezle silkerek kaldırmak"],
  },
  "Seated_Cable_Rows": {
    name: "Oturarak Kablo Çekiş",
    steps: ["Ayakların platformda ve dizlerin hafif bükülü olarak kablo çekiş aletine otur.", "Tutacağı kolların düz olarak tut ve dik otur.", "Kürek kemiklerini birbirine sıkarak tutacağı karnına çek.", "Kollarının kontrollü şekilde yeniden uzamasına izin ver ve tekrarla."],
    tips: ["Dizler hafif bükülü, dik otur", "Tutacağı karnına çek ve kürek kemiklerini sık", "Sonraki tekrardan önce kollarının tamamen düzleşmesine izin ver"],
    mistakes: ["Ağırlığı savurmak için çok ileri geri sallanmak", "Esneme anında sırtı yuvarlamak"],
  },
  "Pullups": {
    name: "Barfiks",
    steps: ["Elleri omuz genişliğinden biraz geniş, avuç içleri karşıya bakacak şekilde bara asıl.", "Başlamak için omuzlarını aşağı ve geriye çek.", "Çenen barın üzerine çıkana kadar kendini yukarı çek.", "Kontrollü şekilde tamamen aşağı in ve tekrarla."],
    tips: ["Her tekrara tam asılı pozisyondan başla", "Dirseklerini arka ceplerine doğru aşağı sür", "Boynunu uzatmadan çeneni barın üzerine getir"],
    mistakes: ["Tekrarı tamamlamak için sallanmak veya savrulmak", "Kollar düzleşmeden kesilen yarım tekrarlar"],
  },
};
