// Turkish names and coaching for the bundled exercises (own words), part 5: gym machines and staples.
import type { ExerciseTr } from './types';

export const EXERCISES_TR_5: Record<string, ExerciseTr> = {
  "Incline_Chest_Press_Machine": {
    name: "Eğimli Göğüs Pres (Makine)",
    steps: ["Koltuğu, tutamaçlar üst göğsünün hizasında başlayacak şekilde ayarla.", "Sırtını pede daya ve tutamaçları kavra.", "Kolların düzleşene kadar yukarı ve öne it, dirsekleri kilitleme.", "Tutamaçları göğsünde gerilme hissedene kadar yavaşça geri bırak."],
    tips: ["Kürek kemiklerini pede yaslı tut", "Düz presten daha çok üst göğsü çalıştırır"],
    mistakes: ["Koltuğu omuzlar işi alacak kadar alçak ayarlamak", "Alt noktadan sektirmek"],
  },
  "Decline_Bench_Press": {
    name: "Ters Eğimli Bench Press (Halter)",
    steps: ["Bacaklarını ters eğimli sehpanın pedlerine tak ve arkana yat.", "Barı omuzlarından biraz geniş kavra ve raftan al.", "Barı kontrollü şekilde alt göğsüne indir.", "Göğsünün üzerine geri it."],
    tips: ["Yardımcı kullan: rafa uzanmak zor", "Hareket mesafesinin kısa olması normal"],
    mistakes: ["Barı göğüsten sektirmek", "Dirsekleri tamamen yana açmak"],
  },
  "Smith_Machine_Bench_Press": {
    name: "Bench Press (Smith Makinesi)",
    steps: ["Düz sehpayı bar göğsünün ortasına gelecek şekilde yerleştir.", "Omuzlarından biraz geniş kavra ve barı çevirerek kancadan çıkar.", "Barı kontrollü şekilde göğsüne indir.", "Yukarı it, sonra çevirerek kancaya geri tak."],
    tips: ["Güvenlik durdurucularını göğsünün hemen üstüne ayarla", "Yardımcı olmadan zorlamak için iyi"],
    mistakes: ["Sehpayı bar boyna veya karna inecek yere koymak", "Sonunda barı kilitlemeyi unutmak"],
  },
  "Dumbbell_Pullover": {
    name: "Dambıl Pullover",
    steps: ["Sehpaya yat ve tek dambılı iki elinle göğsünün üzerinde tut.", "Dirseklerinde hafif bir bükülme bırak.", "Dambılı bir yay çizerek başının arkasına, gerilme hissedene kadar indir.", "Aynı yaydan göğsünün üzerine geri getir."],
    tips: ["Kaburgalarını aşağıda tut", "Hafif ve yavaş çalış"],
    mistakes: ["İnerken dirsekleri daha çok bükmek (hareket arka kola kayar)", "Omuzları acıtacak kadar aşağı inmek"],
  },
  "Iso-Lateral_Row": {
    name: "Tek Taraflı Kürek (Makine)",
    steps: ["Koltuğu tutamaçlar göğüs hizasında olacak şekilde ayarla, göğsün pede dayalı.", "Tutamaçları kolların düz şekilde kavra.", "Dirseklerini gövdenin gerisine çek, kürek kemiklerini sık.", "Tutamaçları kolların düzleşene kadar yavaşça öne bırak."],
    tips: ["Göğsün hep pedde kalsın", "Her taraf ayrı çalışır, istersen tek kolla çalış"],
    mistakes: ["Ağırlığı oynatmak için arkaya yaslanmak", "Omuzları yukarı kaldırmak"],
  },
  "Assisted_Pull-Up": {
    name: "Destekli Barfiks (Makine)",
    steps: ["Destek ağırlığını seç: ağırlık arttıkça hareket kolaylaşır.", "Platforma diz çök ya da bas ve üstteki tutamaçları kavra.", "Çenen ellerinin üstüne çıkana kadar kendini yukarı çek.", "Kolların düzleşene kadar yavaşça in."],
    tips: ["Destek ağırlığını kaydet; güçlendikçe azalt", "Her tekrara tam asılı halden başla"],
    mistakes: ["Hareketi çok kolaylaştıracak kadar destek kullanmak", "Üstte yarım tekrarlar"],
  },
  "Reverse_Fly_Machine": {
    name: "Arka Omuz Açış (Makine)",
    steps: ["Pec deck makinesinde yüzün pede dönük otur, tutamaçlar arka konumda olsun.", "Tutamaçları omuz hizasında, kolların neredeyse düz kavra.", "Kollarını geniş bir yay çizerek yana ve geriye aç.", "Tutamaçlar neredeyse birleşene kadar yavaşça geri getir."],
    tips: ["Hareketi ellerinin dış yüzüyle yönet", "Hafif ağırlık, yavaş tekrarlar"],
    mistakes: ["Kolları kürek çeker gibi bükerek çekmek", "Ağırlığı sallamak için geriye yaslanmak"],
  },
  "Machine_Lateral_Raise": {
    name: "Yana Açış (Makine)",
    steps: ["Omuzların makinenin dönme noktasıyla hizalı olacak şekilde otur.", "Kollarını yanlardaki pedlere yerleştir.", "Dirseklerini omuz hizasına kadar yana kaldır.", "Yavaşça indir."],
    tips: ["Hareketi dirseklerinle yönet", "Üstte kısa bir an bekle"],
    mistakes: ["Omuzları yukarı kaldırmak", "Ağırlığı aşağı düşürmek"],
  },
  "Upright_Row": {
    name: "Dik Kürek (Halter)",
    steps: ["Barı uyluklarının önünde, ellerin yaklaşık omuz genişliğinde tutarak dur.", "Dirseklerinle önderlik ederek barı gövdene yakın yukarı kaldır.", "Dirseklerin omuz hizasına gelince dur.", "Yavaşça indir."],
    tips: ["Geniş tutuş omuzlar için daha rahat", "Barı gövdene yakın tut"],
    mistakes: ["Barı çenene kadar çekmek", "Çok dar tutuş kullanmak"],
  },
  "Dumbbell_Shrug": {
    name: "Omuz Silkme (Dambıl)",
    steps: ["Her elinde bir dambıl, kolların yanlarında dur.", "Omuzlarını dümdüz kulaklarına doğru kaldır.", "Üstte kısa bir an bekle.", "Yavaşça indir."],
    tips: ["Düz yukarı ve aşağı, döndürme yok", "Kolların uzun ve gevşek kalsın"],
    mistakes: ["Omuzları daire çizerek döndürmek", "Yardım için dirsekleri bükmek"],
  },
  "Machine_Triceps_Extension": {
    name: "Arka Kol Açma (Makine)",
    steps: ["Koltuğu dirseklerin makinenin dönme noktasıyla hizalı olacak şekilde ayarla, üst kolların pedde.", "Tutamaçları dirseklerin bükülü şekilde kavra.", "Kollarını tamamen düzleştir.", "Tutamaçları yavaşça geri bırak."],
    tips: ["Üst kolların pedde kalsın", "Altta kasını sık"],
    mistakes: ["Dirsekleri pedden kaldırmak", "Ağırlık yığınının çarpmasına izin vermek"],
  },
  "Machine_Bicep_Curl": {
    name: "Pazu Bükme (Makine)",
    steps: ["Koltuğu dirseklerin makinenin dönme noktasıyla hizalı olacak şekilde ayarla, üst kolların pedde.", "Tutamaçları kolların neredeyse düz kavra.", "Tutamaçları omuzlarına doğru bük.", "Kolların neredeyse düzleşene kadar yavaşça indir."],
    tips: ["Üst kolların pedde kalsın", "İnişi kontrol et"],
    mistakes: ["Tekrarı bitirmek için dirsekleri kaldırmak", "Tekrarın alt kısmını kısa kesmek"],
  },
  "EZ_Bar_Curl": {
    name: "EZ Bar Pazu Bükme",
    steps: ["EZ barı eğimli tutuş yerlerinden, kolların düz şekilde tutarak dur.", "Dirseklerini yanlarında tut.", "Barı omuzlarına doğru bük.", "Yavaşça indir."],
    tips: ["Eğimli tutuş bileklere daha rahat gelir", "Sabit dur: sallanma yok"],
    mistakes: ["Kalçayı sallamak", "Dirseklerin öne kayması"],
  },
  "Concentration_Curl": {
    name: "Konsantrasyon Pazu Bükme",
    steps: ["Bacakların açık şekilde sehpaya otur, bir elinde dambıl olsun.", "O kolun üst kısmının arkasını iç uyluğuna yasla.", "Dambılı omzuna doğru bük.", "Yavaşça indir, set bitince kol değiştir."],
    tips: ["Üstte kasını sıkıca sık", "Üst kolunu sabit tut"],
    mistakes: ["Kaldırmak için omzu kullanmak", "Kontrol edemeyeceğin kadar ağır çalışmak"],
  },
  "Seated_Leg_Press": {
    name: "Oturarak Bacak Pres (Makine)",
    steps: ["Sırtın pede dayalı otur, ayakların omuz genişliğinde plakada düz dursun.", "Tutamaçları veya koltuk kilidini aç.", "Bacakların neredeyse düzleşene kadar plakayı it.", "Dizlerin yaklaşık 90° olana kadar yavaşça bük."],
    tips: ["Tüm ayağınla it", "Bel bölgen pedde kalsın"],
    mistakes: ["Üstte dizleri sertçe kilitlemek", "Dizlerin içe çökmesi"],
  },
  "Smith_Machine_Squat": {
    name: "Çömelme (Smith Makinesi)",
    steps: ["Barın altına gir, bar üst sırtına otursun, ayakların biraz önde olsun.", "Barı çevirerek kancadan çıkar.", "Uylukların yaklaşık paralel olana kadar çömel.", "Yeniden kalk, set bitince barı kancaya tak."],
    tips: ["Güvenlik durdurucularını en alt noktanın biraz altına ayarla", "Ayakları biraz önde tutmak dik kalmanı sağlar"],
    mistakes: ["Ayakları barın tam altına koymak (dizleri zorlar)", "Yarım tekrarlar"],
  },
  "Calf_Press_Leg_Press": {
    name: "Baldır Pres (Bacak Pres)",
    steps: ["Bacak pres makinesine otur, ayaklarının yalnızca ön kısmı plakanın alt kenarında olsun.", "Güvenlik kilidini açmadan bacaklarını, dizler yumuşak, düzleştir.", "Gerilme için topuklarının sana doğru inmesine izin ver.", "Plakayı parmak uçlarınla gidebildiğin kadar it."],
    tips: ["Gerilmede ve üstte kısa bir an bekle", "Dizlerini sabit tut"],
    mistakes: ["Kısa ve sekerek tekrar yapmak", "Yardım için dizleri bükmek"],
  },
  "Hip_Abduction_Machine": {
    name: "Bacak Açma (Makine)",
    steps: ["Pedler dizlerinin dış yanında olacak şekilde makineye otur.", "Tutamaçları tut ve dik otur.", "Dizlerini gidebildiğin kadar dışa it.", "Yavaşça yeniden birleştir."],
    tips: ["Kalçayı daha çok çalıştırmak için hafif öne eğil", "Dönüşü kontrol et"],
    mistakes: ["Ağırlığın geri çarpmasına izin vermek", "Kalçayı acıtacak kadar geniş açmak"],
  },
  "Hip_Adduction_Machine": {
    name: "Bacak Kapama (Makine)",
    steps: ["Pedler dizlerinin iç yanında, bacakların açık şekilde makineye otur.", "Tutamaçları tut ve dik otur.", "Dizlerini birbirine doğru sık.", "Rahat bir gerilmeye kadar yavaşça aç."],
    tips: ["Daha dar bir açıklıkla başla, zamanla genişlet", "Sonda kasını sık"],
    mistakes: ["Rahat olandan daha geniş açmak", "Dönüşü aceleye getirmek"],
  },
  "Cable_Glute_Kickback": {
    name: "Arkaya Bacak Tekme (Kablo)",
    steps: ["Alt makaraya bir bilek bandı tak ve makineye dön.", "Tutun, hafifçe öne eğil ve diğer bacağının üzerinde dur.", "Bantlı bacağını kalçanı sıkarak geriye ve yukarı it.", "Yavaşça öne geri getir."],
    tips: ["Belini çukurlaştırma", "Üstte kasını sık"],
    mistakes: ["Bacağı sallamak", "Kalçayı yana açarak döndürmek"],
  },
  "Trap_Bar_Deadlift": {
    name: "Altıgen Bar Ölü Kaldırış",
    steps: ["Altıgen barın ortasına, ayakların kalça genişliğinde olacak şekilde gir.", "Eğil ve sırtın düz şekilde tutamaçları kavra.", "Yeri iterek ayağa kalk.", "Barı aynı yoldan indir."],
    tips: ["Düz bardan daha az bel yükü bindirir", "Göğüs yukarıda, kalça ve omuzlar birlikte yükselsin"],
    mistakes: ["Sırtı yuvarlamak", "Barı yerden ani bir hareketle koparmak"],
  },
  "Ab_Crunch_Machine": {
    name: "Mekik (Makine)",
    steps: ["Makineye otur, tutamaçları tut ya da kollarını pedlere yasla.", "Ayaklarını silindirlerin altına geçir.", "Karın kaslarınla göğsünü dizlerine doğru kıvır.", "Yavaşça geri dön."],
    tips: ["Kıvrılırken nefes ver", "Hareket kollardan değil kaburgalardan gelsin"],
    mistakes: ["Kollarla çekmek", "Çok ağırlıkla ani hareket yapmak"],
  },
};
