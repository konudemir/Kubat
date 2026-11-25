/**
 * The copy-ready AI prompt. It holds ONLY the instructions (JSON format +
 * estimation rules) — the user describes the food in the AI chat itself.
 * The AI estimates, asks which meals to keep as regular (saved) meals, then
 * answers with the final JSON including "saveAsMeal" per meal.
 */
import { currentLang, type Lang } from '@/lib/i18n';

/** The exact JSON shape we ask the AI for (the parser also accepts variants). */
export const MEAL_JSON_SHAPE =
  '{"meals":[{"name":"","saveAsMeal":false,"items":[{"name":"","amount":"","calories":0,"protein_g":0,"carbs_g":0,"fat_g":0,"fiber_g":0,"sugar_g":0,"micros":{"sodium_mg":0,"potassium_mg":0,"calcium_mg":0,"iron_mg":0,"magnesium_mg":0,"zinc_mg":0,"vitamin_a_ug":0,"vitamin_c_mg":0,"vitamin_d_ug":0,"vitamin_b12_ug":0,"folate_ug":0}}]}]}';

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
    'I will describe one or more meals in this chat. If I have not described anything yet, reply only: "What did you eat? Describe your meal(s), with amounts if you know them."',
    '',
    'Estimation rules:',
    '- Split each meal into individual food items. If an amount is not given, assume a typical single portion.',
    '- Include cooking oil, butter and sauces when the dish usually has them.',
    '- "amount" is a short string like "150 g", "1 cup (240 ml)" or "2 slices".',
    '- calories in kcal; protein_g, carbs_g, fat_g in grams. Plain numbers only (no units), max 1 decimal.',
    '- Also give "fiber_g" and "sugar_g" (grams) for each item.',
    '- For each item estimate "micros" from typical food composition data: sodium_mg, potassium_mg, calcium_mg, iron_mg, magnesium_mg, zinc_mg (mg), vitamin_a_ug (µg RAE), vitamin_c_mg (mg), vitamin_d_ug, vitamin_b12_ug, folate_ug (µg). Use 0 when the food has essentially none.',
    '- Give every meal a short name, e.g. "Chicken rice bowl".',
    '',
    'Steps:',
    '1. Estimate, then show a short summary: each meal with its total kcal.',
    '2. Ask me which meals I want to save as regular meals (ones I eat often) and which are one-time. Wait for my answer.',
    '3. Then send the final JSON object, with "saveAsMeal": true for meals to save and false for one-time meals. Put it on one line inside ONE ```json code block (so the chat shows a Copy button), with nothing else inside the block.',
    '',
    'End EVERY message with a short line in bold that tells me exactly what to do next, for example:',
    '- after the summary: "**Your turn:** tell me which meals to save as regular meals (or say none)."',
    '- after the final JSON: "**DONE ✅ Tap Copy on the code block above and paste it in Kubat.**"',
    'Only the message with the final JSON may say DONE.',
    '',
    'Exact JSON shape:',
    MEAL_JSON_SHAPE,
  ].join('\n');
}

function buildTurkishPrompt(): string {
  return [
    PROMPT_MARKER_TR,
    '',
    'Bu sohbette bir veya daha fazla öğün anlatacağım. Henüz bir şey anlatmadıysam yalnızca şunu yaz: "Ne yedin? Öğün(ler)ini, biliyorsan miktarlarıyla anlat."',
    '',
    'Tahmin kuralları:',
    '- Her öğünü tek tek besinlere ayır. Miktar verilmemişse tipik tek porsiyon varsay.',
    '- Yemekte genelde bulunuyorsa yağ, tereyağı ve sosları da ekle.',
    '- "amount" kısa bir metindir, ör. "150 g", "1 su bardağı (240 ml)" veya "2 dilim".',
    '- calories kcal; protein_g, carbs_g, fat_g gram cinsinden. Yalnızca sayı (birim yok), en fazla 1 ondalık, ondalık ayırıcı olarak nokta kullan.',
    '- Her besin için "fiber_g" ve "sugar_g" (gram) da ver.',
    '- Her besin için tipik besin bileşimi verilerinden "micros" tahmin et: sodium_mg, potassium_mg, calcium_mg, iron_mg, magnesium_mg, zinc_mg (mg), vitamin_a_ug (µg RAE), vitamin_c_mg (mg), vitamin_d_ug, vitamin_b12_ug, folate_ug (µg). Besinde neredeyse hiç yoksa 0 yaz.',
    '- Her öğüne kısa bir Türkçe ad ver, ör. "Tavuklu pilav". Besin adlarını da Türkçe yaz.',
    '',
    'Adımlar:',
    '1. Tahmin et, sonra kısa bir özet göster: her öğün ve toplam kalorisi.',
    '2. Hangi öğünleri düzenli öğün (sık yediklerim) olarak kaydetmek istediğimi, hangilerinin tek seferlik olduğunu sor. Cevabımı bekle.',
    '3. Sonra son JSON nesnesini gönder; kaydedilecek öğünler için "saveAsMeal": true, tek seferlikler için false. Tek satır halinde, TEK bir ```json kod bloğunun içine koy (sohbet bir Kopyala düğmesi göstersin); bloğun içinde başka bir şey olmasın.',
    '',
    'HER mesajını, bir sonraki adımda ne yapmam gerektiğini söyleyen kısa, kalın bir satırla bitir, örneğin:',
    '- özetten sonra: "**Sıra sende:** hangi öğünleri düzenli öğün olarak kaydedeyim? (yoksa hiçbiri de)"',
    '- son JSON\'dan sonra: "**BİTTİ ✅ Yukarıdaki kod bloğunda Kopyala\'ya dokun ve Kubat\'a yapıştır.**"',
    'BİTTİ yalnızca son JSON\'u içeren mesajda yazılsın.',
    '',
    'Tam JSON yapısı (anahtarları değiştirme):',
    MEAL_JSON_SHAPE,
  ].join('\n');
}
