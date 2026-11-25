/** Barcode lookup in the public Open Food Facts database. Only the barcode number is sent. */
import { currentLang } from '@/lib/i18n';
import { productToFood, type ScannedFood } from '../logic/barcode';

const FIELDS = 'product_name,product_name_en,product_name_tr,generic_name,brands,serving_size,serving_quantity,serving_quantity_unit,nutriments';

export type LookupResult = { kind: 'found'; food: ScannedFood } | { kind: 'not-found' } | { kind: 'no-nutrition' } | { kind: 'offline' };

export async function lookupBarcode(code: string): Promise<LookupResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`, {
      headers: { 'User-Agent': 'Kubat/1.0 (personal fitness app)' },
      signal: controller.signal,
    });
    if (res.status === 404) return { kind: 'not-found' };
    if (!res.ok) return { kind: 'offline' };
    const body = (await res.json()) as { status?: number; product?: unknown };
    if (body.status !== 1 || !body.product) return { kind: 'not-found' };
    const food = productToFood(code, body.product, currentLang());
    return food ? { kind: 'found', food } : { kind: 'no-nutrition' };
  } catch {
    return { kind: 'offline' };
  } finally {
    clearTimeout(timer);
  }
}
