import pkg from '../../../../package.json';
import { LICENSE_EXTRAS, LICENSE_PACKAGES, LICENSE_TEXTS } from '../data/licenses.generated';

describe('open-source licences', () => {
  it('list every direct dependency (run `npm run licenses` after adding one)', () => {
    const names = new Set(LICENSE_PACKAGES.map((p) => p.name));
    for (const dep of Object.keys(pkg.dependencies)) expect(names.has(dep) ? dep : `missing: ${dep}`).toBe(dep);
  });
  it('have a full text for every licence type used', () => {
    for (const p of [...LICENSE_PACKAGES, ...LICENSE_EXTRAS]) {
      if (p.license === 'Own work') continue;
      for (const id of p.license.split(' AND ')) expect(LICENSE_TEXTS[id] ? id : `no text for ${id} (${p.name})`).toBe(id);
    }
  });
  it('credit the font, icons, food data and the exercise illustrations', () => {
    expect(LICENSE_EXTRAS.map((e) => e.name)).toEqual(['Inter typeface', 'Lucide icons', 'Open Food Facts data', 'Kubat exercise illustrations']);
  });
});
