/**
 * The copy-ready AI prompt. It holds ONLY the instructions (JSON format +
 * estimation rules) — the user describes the food in the AI chat itself.
 * The AI estimates, asks which meals to keep as regular (saved) meals, then
 * answers with the final JSON including "saveAsMeal" per meal.
 */
import { currentLang, type Lang } from '@/lib/i18n';

/** The exact JSON shape we ask the AI for (the parser also accepts variants). */
export const MEAL_JSON_SHAPE =
  '{"meals":[{"name":"","saveAsMeal":false,"items":[{"name":"","amount":"","calories":0,"protein_g":0,"carbs_g":0,"fat_g":0,"fiber_g":0,"sugar_g":0}]}]}';

/** First line of every prompt — lets the clipboard check recognise our own prompt. */
export const PROMPT_MARKER = 'Kubat food log: estimate the nutrition of what I ate.';
/** Same, Turkish prompt. */
export const PROMPT_MARKER_TR = 'Kubat besin kaydı: yediklerimin besin değerlerini tahmin et.';
export const PROMPT_MARKERS = [PROMPT_MARKER, PROMPT_MARKER_TR];

/** Build the prompt for any AI chat (ChatGPT, Claude, Gemini, ...), in the app language. JSON keys stay English. */
export function buildMealPrompt(lang: Lang = currentLang()): string {
  if (lang === 'tr') return buildTurkishPrompt();
  return [
    PROMPT_MARKER,
    '',
    'I will describe what I ate in this chat. If I have not described anything yet, reply only: "What did you eat?"',
    '',
    'Style: be very short. No greetings, no explanations of how you estimated, no tips, no disclaimers, no tables.',
    '',
    'Estimation rules:',
    '- Split each meal into individual food items. If an amount is not given, assume a typical single portion; do not ask about it.',
    '- If I refer to a food from before (e.g. "the lavaş from our history", "my usual omelette", "same as last time"), search our past chats and your memory for it first and use the brand, amount and values found there. Do not ask me to repeat them.',
    '- Ask me something only if the answer would change the total by a lot (more than ~30 %), and then at most one short question.',
    '- Include cooking oil, butter and sauces when the dish usually has them.',
    '- "amount" is a short string like "150 g", "1 cup (240 ml)" or "2 slices".',
    '- calories in kcal; protein_g, carbs_g, fat_g, fiber_g, sugar_g in grams. Plain numbers only (no units), max 1 decimal.',
    '- Give every meal a short name, e.g. "Chicken rice bowl".',
    '',
    'Flow:',
    '1. After I describe my food, reply with one line per meal ("Chicken rice bowl: 650 kcal"), then this question on its own line: "Save any as a regular meal? Reply with the names, or no." Nothing else.',
    '2. After my answer, reply with ONLY the final JSON on one line inside ONE ```json code block (so the chat shows a Copy button), "saveAsMeal": true for meals I want to save, false for the rest. Under the block write exactly one line: "**Done ✅ Copy the code above and paste it in Kubat.**"',
    '3. If I correct something later, send the whole JSON again the same way.',
    'Only the message with the JSON says Done. Do not add any "your turn" or next-step lines to other messages.',
    '',
    'Exact JSON shape:',
    MEAL_JSON_SHAPE,
  ].join('\n');
}

function buildTurkishPrompt(): string {
  return [
    PROMPT_MARKER_TR,
    '',
    'Bu sohbette ne yediğimi anlatacağım. Henüz bir şey anlatmadıysam yalnızca şunu yaz: "Ne yedin?"',
    '',
    'Üslup: çok kısa yaz. Selamlama, tahmini nasıl yaptığına dair açıklama, ipucu, uyarı ve tablo yok.',
    '',
    'Tahmin kuralları:',
    '- Her öğünü tek tek besinlere ayır. Miktar verilmemişse tipik tek porsiyon varsay; bunu sorma.',
    '- Daha önceki bir besinden bahsedersem (ör. "geçmişteki lavaş", "her zamanki omletim", "geçen seferki gibi"), önce geçmiş sohbetlerimizde ve hafızanda onu ara; orada bulduğun markayı, miktarı ve değerleri kullan. Bunları tekrar yazmamı isteme.',
    '- Yalnızca cevap toplamı çok değiştirecekse (yaklaşık %30\'dan fazla) bir şey sor, o zaman da en fazla bir kısa soru.',
    '- Yemekte genelde bulunuyorsa yağ, tereyağı ve sosları da ekle.',
    '- "amount" kısa bir metindir, ör. "150 g", "1 su bardağı (240 ml)" veya "2 dilim".',
    '- calories kcal; protein_g, carbs_g, fat_g, fiber_g, sugar_g gram cinsinden. Yalnızca sayı (birim yok), en fazla 1 ondalık, ondalık ayırıcı olarak nokta kullan.',
    '- Her öğüne kısa bir Türkçe ad ver, ör. "Tavuklu pilav". Besin adlarını da Türkçe yaz.',
    '',
    'Akış:',
    '1. Yediklerimi anlattıktan sonra her öğün için bir satır yaz ("Tavuklu pilav: 650 kcal"), ardından ayrı bir satırda şu soruyu sor: "Düzenli öğün olarak kaydedeyim mi? Adlarını yaz ya da hayır de." Başka bir şey yazma.',
    '2. Cevabımdan sonra YALNIZCA son JSON\'u gönder: tek satır halinde, TEK bir ```json kod bloğunun içinde (sohbet bir Kopyala düğmesi göstersin); kaydetmek istediğim öğünler için "saveAsMeal": true, diğerleri için false. Bloğun altına tam olarak tek satır yaz: "**Bitti ✅ Yukarıdaki kodu kopyala ve Kubat\'a yapıştır.**"',
    '3. Sonradan bir düzeltme yaparsam JSON\'un tamamını aynı şekilde yeniden gönder.',
    '"Bitti" yalnızca JSON\'u içeren mesajda yazılsın. Diğer mesajlara "sıra sende" ya da sonraki adım satırı ekleme.',
    '',
    'Tam JSON yapısı (anahtarları değiştirme):',
    MEAL_JSON_SHAPE,
  ].join('\n');
}
