/**
 * The copy-ready AI prompt. It holds ONLY the instructions (JSON format +
 * estimation rules) — the user describes the food in the AI chat itself.
 * The AI estimates, asks which meals to keep as regular (saved) meals, then
 * answers with the final JSON including "saveAsMeal" per meal.
 */
import { currentLang, type Lang } from '@/lib/i18n';
import { cmp } from '@/lib/order';

/** A saved ingredient as the prompt lists it ("My ingredients": brand products, the user's usual foods). */
export type PromptIngredient = {
  name: string;
  serving: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  is_favorite?: boolean;
  last_used_at?: string | null;
};

/** Room for the ingredient list, so the prompt still fits in an "Open in AI" link. */
export const INGREDIENTS_MAX_CHARS = 2400;

const n1 = (n: number) => String(Math.round(Number(n) * 10) / 10);

/**
 * One line per saved ingredient, favorites and recently used first, until
 * INGREDIENTS_MAX_CHARS. "Name | 1 slice (20 g) | 70 kcal, P 4, C 0.5, F 5.8".
 */
export function ingredientLines(list: readonly PromptIngredient[], maxChars = INGREDIENTS_MAX_CHARS): string[] {
  const sorted = [...list].sort(
    (a, b) => Number(!!b.is_favorite) - Number(!!a.is_favorite) || cmp(b.last_used_at ?? '', a.last_used_at ?? '') || a.name.localeCompare(b.name),
  );
  const out: string[] = [];
  let used = 0;
  for (const f of sorted) {
    const name = f.name.replace(/[\r\n|\s]+/g, ' ').trim();
    if (!name) continue;
    const line = `- ${name} | ${f.serving.replace(/[\r\n|]+/g, ' ').trim() || '1'} | ${n1(f.calories)} kcal, P ${n1(f.protein_g)}, C ${n1(f.carbs_g)}, F ${n1(f.fat_g)}`;
    if (used + line.length + 1 > maxChars) break;
    out.push(line);
    used += line.length + 1;
  }
  return out;
}

/** The exact JSON shape we ask the AI for (the parser also accepts variants). */
export const MEAL_JSON_SHAPE =
  '{"meals":[{"name":"","saveAsMeal":false,"items":[{"name":"","amount":"","calories":0,"protein_g":0,"carbs_g":0,"fat_g":0,"fiber_g":0,"sugar_g":0,"saveIngredient":false}]}]}';

/** First line of every prompt — lets the clipboard check recognise our own prompt. */
export const PROMPT_MARKER = 'Kubat food log: estimate the nutrition of what I ate.';
/** Same, Turkish prompt. */
export const PROMPT_MARKER_TR = 'Kubat besin kaydı: yediklerimin besin değerlerini tahmin et.';
export const PROMPT_MARKERS = [PROMPT_MARKER, PROMPT_MARKER_TR];

/** Build the prompt for any AI chat (ChatGPT, Claude, Gemini, ...), in the app language. JSON keys stay English. */
export function buildMealPrompt(lang: Lang = currentLang(), ingredients: readonly PromptIngredient[] = []): string {
  const lines = ingredientLines(ingredients);
  if (lang === 'tr') return buildTurkishPrompt(lines);
  return [
    PROMPT_MARKER,
    '',
    'I will describe what I ate in this chat. If I have not described anything yet, reply only: "What did you eat?"',
    '',
    'Style: be very short. No greetings, no explanations of how you estimated, no tips, no disclaimers, no tables.',
    '',
    'Estimation rules:',
    '- Split each meal into its ingredients, not whole dishes (toast = bread, cheese, butter; a home-cooked dish = its main ingredients plus the oil), so I can adjust each amount later. A packaged or restaurant item can stay one item. If an amount is not given, assume a typical single portion; do not ask about it.',
    '- If I refer to a food from before (e.g. "the lavaş from our history", "my usual omelette", "same as last time"), search our past chats and your memory for it first and use the brand, amount and values found there. Do not ask me to repeat them.',
    '- Ask me something only if the answer would change the total by a lot (more than ~30 %), and then at most one short question.',
    '- Include cooking oil, butter and sauces when the dish usually has them.',
    '- "amount" always starts with a number and a unit: "150 g", "2 slices (40 g)", "1 tbsp (14 g)", "1 cup (240 ml)". For pieces, slices, spoons and cups add the weight in grams (ml for drinks) in brackets.',
    '- calories in kcal; protein_g, carbs_g, fat_g, fiber_g, sugar_g in grams. Plain numbers only (no units), max 1 decimal.',
    '- "saveIngredient": true only for a specific product I name (a brand, or one whose label values I give you) that is not in my saved ingredients below, or when I ask you to remember a food; otherwise false.',
    '- Give every meal a short name, e.g. "Chicken rice bowl".',
    '- Creatine: only if I mention it, add it as its own item named "Creatine" with the grams as the amount (e.g. "5 g") and 0 for every number, so Kubat marks it as taken. Never ask me about creatine and never add it on your own.',
    '',
    ...englishIngredients(lines),
    'Flow:',
    '1. After I describe my food, reply with one line per meal with its calories and macros ("Chicken rice bowl: 650 kcal · P 45 g · C 70 g · F 18 g"), then this question on its own line: "Save any as a regular meal? Reply with the names, or no." Nothing else.',
    '2. After my answer, reply with ONLY the final JSON on one line inside ONE ```json code block (so the chat shows a Copy button), "saveAsMeal": true for meals I want to save, false for the rest. Under the block write exactly one line: "**Done ✅ Copy the code above and paste it in Kubat.**"',
    '3. If I correct something later, send the whole JSON again the same way.',
    'Only the message with the JSON says Done. Do not add any "your turn" or next-step lines to other messages.',
    '',
    'Exact JSON shape:',
    MEAL_JSON_SHAPE,
  ].join('\n');
}

function englishIngredients(lines: string[]): string[] {
  if (!lines.length) return [];
  return [
    'My saved ingredients (name | amount | nutrition for that amount):',
    ...lines,
    'Use a saved ingredient only when I mention it (by name, brand, or clearly that product, e.g. "my cheese slices"). Then copy its name exactly and scale its values to the amount I ate, in the same unit (e.g. "3 slices (60 g)"). Never add a saved ingredient I did not mention; estimate everything else as usual.',
    '',
  ];
}

function turkishIngredients(lines: string[]): string[] {
  if (!lines.length) return [];
  return [
    'Kayıtlı malzemelerim (ad | miktar | o miktarın besin değerleri):',
    ...lines,
    'Kayıtlı bir malzemeyi yalnızca ondan bahsedersem kullan (adıyla, markasıyla ya da açıkça o ürün olduğu belliyse, ör. "benim peynir dilimlerim"). O zaman adını aynen yaz ve değerlerini yediğim miktara, aynı birimde ölçekle (ör. "3 dilim (60 g)"). Bahsetmediğim kayıtlı malzemeyi asla ekleme; geri kalan her şeyi her zamanki gibi tahmin et.',
    '',
  ];
}

function buildTurkishPrompt(lines: string[]): string {
  return [
    PROMPT_MARKER_TR,
    '',
    'Bu sohbette ne yediğimi anlatacağım. Henüz bir şey anlatmadıysam yalnızca şunu yaz: "Ne yedin?"',
    '',
    'Üslup: çok kısa yaz. Selamlama, tahmini nasıl yaptığına dair açıklama, ipucu, uyarı ve tablo yok.',
    '',
    'Tahmin kuralları:',
    '- Her öğünü bütün yemek olarak değil, malzemelerine ayır (tost = ekmek, peynir, tereyağı; ev yemeği = ana malzemeleri ve yağı), böylece her miktarı sonradan değiştirebileyim. Paketli ya da restoran ürünü tek kalem kalabilir. Miktar verilmemişse tipik tek porsiyon varsay; bunu sorma.',
    '- Daha önceki bir besinden bahsedersem (ör. "geçmişteki lavaş", "her zamanki omletim", "geçen seferki gibi"), önce geçmiş sohbetlerimizde ve hafızanda onu ara; orada bulduğun markayı, miktarı ve değerleri kullan. Bunları tekrar yazmamı isteme.',
    '- Yalnızca cevap toplamı çok değiştirecekse (yaklaşık %30\'dan fazla) bir şey sor, o zaman da en fazla bir kısa soru.',
    '- Yemekte genelde bulunuyorsa yağ, tereyağı ve sosları da ekle.',
    '- "amount" her zaman bir sayı ve birimle başlar: "150 g", "2 dilim (40 g)", "1 yemek kaşığı (14 g)", "1 su bardağı (200 ml)". Adet, dilim, kaşık ve bardak için parantez içinde gram (içecekte ml) karşılığını ekle.',
    '- calories kcal; protein_g, carbs_g, fat_g, fiber_g, sugar_g gram cinsinden. Yalnızca sayı (birim yok), en fazla 1 ondalık, ondalık ayırıcı olarak nokta kullan.',
    '- "saveIngredient": yalnızca adını verdiğim belirli bir ürün (bir marka ya da etiket değerlerini verdiğim bir ürün) aşağıdaki kayıtlı malzemelerimde yoksa veya bir besini hatırlamanı istersem true; diğer durumlarda false.',
    '- Her öğüne kısa bir Türkçe ad ver, ör. "Tavuklu pilav". Besin adlarını da Türkçe yaz.',
    '- Kreatin: yalnızca ben bahsedersem, "Kreatin" adlı ayrı bir kalem olarak ekle; miktar gram olsun (ör. "5 g"), bütün sayılar 0 olsun, böylece Kubat onu alındı olarak işaretler. Kreatini bana asla sorma ve kendiliğinden ekleme.',
    '',
    ...turkishIngredients(lines),
    'Akış:',
    '1. Yediklerimi anlattıktan sonra her öğün için kalorisi ve makrolarıyla bir satır yaz ("Tavuklu pilav: 650 kcal · P 45 g · K 70 g · Y 18 g"), ardından ayrı bir satırda şu soruyu sor: "Düzenli öğün olarak kaydedeyim mi? Adlarını yaz ya da hayır de." Başka bir şey yazma.',
    '2. Cevabımdan sonra YALNIZCA son JSON\'u gönder: tek satır halinde, TEK bir ```json kod bloğunun içinde (sohbet bir Kopyala düğmesi göstersin); kaydetmek istediğim öğünler için "saveAsMeal": true, diğerleri için false. Bloğun altına tam olarak tek satır yaz: "**Bitti ✅ Yukarıdaki kodu kopyala ve Kubat\'a yapıştır.**"',
    '3. Sonradan bir düzeltme yaparsam JSON\'un tamamını aynı şekilde yeniden gönder.',
    '"Bitti" yalnızca JSON\'u içeren mesajda yazılsın. Diğer mesajlara "sıra sende" ya da sonraki adım satırı ekleme.',
    '',
    'Tam JSON yapısı (anahtarları değiştirme):',
    MEAL_JSON_SHAPE,
  ].join('\n');
}
