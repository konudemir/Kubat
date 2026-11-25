import { buildMealPrompt, MEAL_JSON_SHAPE } from '../prompt';
import { extractJsonCandidates, parseMealJson, toNumber } from '../parse';

const good = {
  items: [
    { name: 'Chicken breast', amount: '150 g', calories: 248, protein_g: 46.5, carbs_g: 0, fat_g: 5.4 },
    { name: 'Rice', amount: '200 g cooked', calories: 260, protein_g: 5.4, carbs_g: 56, fat_g: 0.6 },
  ],
  total: { calories: 508, protein_g: 51.9, carbs_g: 56, fat_g: 6 },
};

describe('toNumber', () => {
  it.each([
    [12, 12],
    ['12', 12],
    ['12.5 g', 12.5],
    ['12,5', 12.5],
    ['~250 kcal', 250],
    ['10-12', 11],
    ['10 to 20 g', 15],
    [null, 0],
    [undefined, 0],
    ['n/a', 0],
    [-5, 0],
    [NaN, 0],
    [12.345, 12.3],
  ])('%p -> %p', (input, expected) => {
    expect(toNumber(input)).toBe(expected);
  });
});

describe('parseMealJson', () => {
  it('parses plain JSON', () => {
    const r = parseMealJson(JSON.stringify(good));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.items).toHaveLength(2);
    expect(r.items[0]).toMatchObject({ name: 'Chicken breast', amount: '150 g', calories: 248, protein_g: 46.5 });
    expect(r.total.calories).toBe(508);
    expect(r.total.protein_g).toBe(51.9);
    expect(r.warnings).toEqual([]);
  });

  it('extracts JSON from a markdown code fence with prose around it', () => {
    const text = `Sure! Here is the estimate:\n\n\`\`\`json\n${JSON.stringify(good, null, 2)}\n\`\`\`\n\nLet me know if you need anything else.`;
    const r = parseMealJson(text);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.items).toHaveLength(2);
  });

  it('extracts JSON from surrounding text without fences', () => {
    const r = parseMealJson(`Here you go: ${JSON.stringify(good)} Enjoy!`);
    expect(r.ok).toBe(true);
  });

  it('accepts numbers as strings with units', () => {
    const r = parseMealJson('{"items":[{"name":"Oats","amount":"80 g","calories":"300 kcal","protein_g":"10.5g","carbs_g":"54","fat_g":"5,5"}]}');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.items[0]).toMatchObject({ calories: 300, protein_g: 10.5, carbs_g: 54, fat_g: 5.5 });
  });

  it('recomputes totals from items and warns when the AI total is wrong', () => {
    const r = parseMealJson(JSON.stringify({ ...good, total: { calories: 900, protein_g: 1, carbs_g: 1, fat_g: 1 } }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.total.calories).toBe(508);
    expect(r.warnings[0]).toMatch(/900/);
  });

  it('works without a total', () => {
    const r = parseMealJson(JSON.stringify({ items: good.items }));
    expect(r.ok && r.total.calories).toBe(508);
  });

  it('accepts a bare array of items', () => {
    const r = parseMealJson(JSON.stringify(good.items));
    expect(r.ok && r.items.length).toBe(2);
  });

  it('accepts alternative key names and nested nutrition objects', () => {
    const r = parseMealJson(
      JSON.stringify({ foods: [{ food: 'Egg', quantity: 2, nutrition: { kcal: 140, protein: 12, carbohydrates: 1, fat: 10 } }] }),
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.items[0]).toMatchObject({ name: 'Egg', amount: '2', calories: 140, protein_g: 12, carbs_g: 1, fat_g: 10 });
  });

  it('keeps optional fiber and sugar', () => {
    const r = parseMealJson('{"items":[{"name":"Apple","amount":"1","calories":95,"protein_g":0.5,"carbs_g":25,"fat_g":0.3,"fiber_g":4.4,"sugar_g":19}]}');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.items[0].fiber_g).toBe(4.4);
    expect(r.total.sugar_g).toBe(19);
  });

  it('leaves fiber/sugar null when absent', () => {
    const r = parseMealJson(JSON.stringify(good));
    expect(r.ok && r.total.fiber_g).toBeNull();
  });

  it('repairs trailing commas and smart quotes', () => {
    const r = parseMealJson('{\u201Citems\u201D:[{\u201Cname\u201D:\u201CToast\u201D,\u201Ccalories\u201D:80,\u201Cprotein_g\u201D:3,\u201Ccarbs_g\u201D:15,\u201Cfat_g\u201D:1,},],}');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.items[0].name).toBe('Toast');
  });

  it('handles braces inside strings', () => {
    const r = parseMealJson('Answer: {"items":[{"name":"Pasta {large}","amount":"1 plate","calories":600,"protein_g":20,"carbs_g":100,"fat_g":12}]} done');
    expect(r.ok && r.items[0].name).toBe('Pasta {large}');
  });

  it('names unnamed items', () => {
    const r = parseMealJson('{"items":[{"calories":100}]}');
    expect(r.ok && r.items[0].name).toBe('Item 1');
  });

  it('warns when all calories are zero', () => {
    const r = parseMealJson('{"items":[{"name":"Water","calories":0}]}');
    expect(r.ok && r.warnings.join(' ')).toMatch(/0/);
  });

  it('fails with the raw text on garbage', () => {
    const raw = 'I cannot help with that.';
    const r = parseMealJson(raw);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.raw).toBe(raw);
    expect(r.error).toMatch(/Couldn’t find/);
  });

  it('fails on empty input', () => {
    const r = parseMealJson('   ');
    expect(r.ok).toBe(false);
  });

  it('fails when JSON has no items', () => {
    expect(parseMealJson('{"total":{"calories":100}}').ok).toBe(false);
    expect(parseMealJson('{"items":[]}').ok).toBe(false);
  });

  it('parses the shape used in the prompt', () => {
    const r = parseMealJson(MEAL_JSON_SHAPE);
    expect(r.ok).toBe(true);
  });
});

describe('extractJsonCandidates', () => {
  it('prefers fenced blocks', () => {
    const c = extractJsonCandidates('x ```json\n{"a":1}\n``` y {"b":2}');
    expect(c[0]).toBe('{"a":1}');
  });
});

describe('buildMealPrompt', () => {
  const p = buildMealPrompt();
  it('holds only instructions + the exact JSON shape (no food)', () => {
    expect(p).toContain(MEAL_JSON_SHAPE);
    expect(p).toMatch(/ONE ```json code block/);
    expect(p).not.toMatch(/Meal:/);
  });
  it('no longer asks for vitamins & minerals', () => {
    expect(p).not.toContain('micros');
    expect(buildMealPrompt('tr')).not.toContain('micros');
  });
  it('asks which meals to save as regular meals before the JSON', () => {
    expect(p).toMatch(/Save any as a regular meal\?/);
    expect(p).toContain('"saveAsMeal": true');
  });
  it('keeps replies short and says Done only with the final JSON', () => {
    expect(p).toMatch(/be very short/);
    expect(p).toMatch(/Only the message with the JSON says Done/);
    expect(p).not.toMatch(/Your turn/);
    expect(buildMealPrompt('tr')).not.toMatch(/Sıra sende:/);
  });
});

describe('meals + saveAsMeal', () => {
  const answer = JSON.stringify({
    meals: [
      { name: 'Oats', saveAsMeal: true, items: [{ name: 'Oats', amount: '60 g', calories: 230, protein_g: 8, carbs_g: 40, fat_g: 4 }] },
      {
        name: 'Birthday cake',
        saveAsMeal: false,
        items: [
          { name: 'Cake', amount: '1 slice', calories: 400, protein_g: 4, carbs_g: 50, fat_g: 20 },
          { name: 'Coffee', amount: '1 cup', calories: 5, protein_g: 0, carbs_g: 0, fat_g: 0 },
        ],
      },
    ],
  });
  it('splits meals and keeps the flag', () => {
    const r = parseMealJson(answer);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.meals.map((m) => [m.name, m.saveAsMeal, m.items.length])).toEqual([
      ['Oats', true, 1],
      ['Birthday cake', false, 2],
    ]);
    expect(r.items).toHaveLength(3);
    expect(r.total.calories).toBe(635);
  });
  it('accepts string / alt-key flags', () => {
    const r = parseMealJson('{"meals":[{"title":"A","save_as_meal":"yes","items":[{"name":"x","calories":100}]},{"name":"B","saveAsMeal":"false","foods":[{"name":"y","calories":50}]}]}');
    expect(r.ok && r.meals.map((m) => [m.name, m.saveAsMeal])).toEqual([
      ['A', true],
      ['B', false],
    ]);
  });
  it('a plain items answer is one unnamed meal, not saved', () => {
    const r = parseMealJson('{"items":[{"name":"x","calories":100}]}');
    expect(r.ok && r.meals).toEqual([{ name: null, saveAsMeal: false, items: [expect.objectContaining({ name: 'x' })] }]);
  });
  it('a single meal object with saveAsMeal', () => {
    const r = parseMealJson('{"name":"Toast","saveAsMeal":true,"items":[{"name":"x","calories":100}]}');
    expect(r.ok && r.meals[0]).toMatchObject({ name: 'Toast', saveAsMeal: true });
  });
  it('drops meals without items', () => {
    const r = parseMealJson('{"meals":[{"name":"Empty","items":[]},{"name":"Ok","items":[{"name":"x","calories":10}]}]}');
    expect(r.ok && r.meals.map((m) => m.name)).toEqual(['Ok']);
  });
  it('ignores micros in old answers', () => {
    const r = parseMealJson('{"meals":[{"name":"A","items":[{"name":"Orange","calories":60,"micros":{"vitamin_c_mg":70}}]}]}');
    expect(r.ok && r.meals[0].items[0]).not.toHaveProperty('micros');
    expect(r.ok && r.meals[0].items[0].calories).toBe(60);
  });
  it('the JSON template itself parses (zero calories)', () => {
    const r = parseMealJson(MEAL_JSON_SHAPE);
    expect(r.ok && r.meals).toHaveLength(1);
  });
});
