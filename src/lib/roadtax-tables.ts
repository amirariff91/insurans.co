// Build-time table helpers for /en/tools/road-tax-calculator/, built from the same roadtax-rates.json
// and car-models.json data files as the Malay /tools/kalkulator-roadtax/ page. Not shipped to the browser.
import rates from '../data/roadtax-rates.json';
import carModels from '../data/car-models.json';
import { vehicleRows } from './vehicle-roadtax';
import type { RoadtaxBand, RoadtaxRegion } from './roadtax';

export { rates };

/** Thousands with a comma, both languages: 1,496. */
export const cc = (n: number) => n.toLocaleString('en-MY');
/** RM with sen only when the amount has sen (RM90, RM200.40). */
export const rm = (n: number) => `RM${Number.isInteger(n) ? cc(n) : n.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Worked example for the method sentence: Semenanjung saloon, top of the 1,601-1,800cc band. */
export function exampleBand() {
  const band = rates.rates.semenanjung.saloon.find((b) => b.minCc === 1601)! as RoadtaxBand;
  const floor = band.minCc - 1;
  const extraCc = band.maxCc - floor;
  return { band, floor, extraCc, rate: band.base + band.perCc * extraCc };
}

/** One row per cc band: the saloon and non-saloon bands side by side (their edges are the same). */
export function bandPairs(region: RoadtaxRegion): { saloon: RoadtaxBand; nonSaloon: RoadtaxBand }[] {
  return rates.rates[region].saloon.map((b, i) => ({ saloon: b, nonSaloon: rates.rates[region].nonSaloon[i] }));
}

/** The first band that charges per cc (Semenanjung saloon): below it every band is a flat rate. */
export const firstPerCcBand = () => rates.rates.semenanjung.saloon.find((b) => b.perCc > 0)! as RoadtaxBand;

/** The top of the last band where Sabah and Sarawak charge the same as Semenanjung, for both body types. */
export function sameAsPeninsularUpToCc(): number {
  const p = rates.rates.semenanjung, s = rates.rates.sabahSarawak;
  const same = (i: number) => (['saloon', 'nonSaloon'] as const).every((body) => p[body][i].base === s[body][i].base && p[body][i].perCc === s[body][i].perCc);
  let top = 0;
  for (let i = 0; i < p.saloon.length && same(i); i++) top = p.saloon[i].maxCc;
  return top;
}

export interface ModelRoadtaxRow {
  slug: string;
  name: string;
  brand: string;
  model: string;
  engines: string[];
  body: 'saloon' | 'nonSaloon';
  roadtaxMin: number;
  roadtaxMax: number;
}

/**
 * Road tax per model, from the checked fields in car-models.json (roadtaxMin, roadtaxMax, roadtaxNote).
 * The engine column is the note's own variant text with its RM amounts taken out; no figure is derived from prose.
 */
export function modelRoadtaxRows(): { rows: ModelRoadtaxRow[]; leftOut: string[] } {
  const verified = new Set(vehicleRows.map(r => r.slug));
  const rows = carModels
    .filter(m => !verified.has(m.slug))
    .filter((m) => typeof m.roadtaxMin === 'number' && typeof m.roadtaxMax === 'number' && typeof m.roadtaxNote === 'string')
    .map((m) => {
      const [, variants = ''] = m.roadtaxNote.match(/:\s*(.*?)\s*setahun, ikut jadual JPJ\s*$/) || [];
      return {
        slug: m.slug,
        name: m.fullName,
        brand: m.brand,
        model: m.model,
        engines: variants.split(/;\s*/).map((v) => v.replace(/\s*RM[\d,.]+$/, '')).filter(Boolean),
        body: (/bukan salun/.test(m.roadtaxNote) ? 'nonSaloon' : 'saloon') as ModelRoadtaxRow['body'],
        roadtaxMin: m.roadtaxMin as number,
        roadtaxMax: m.roadtaxMax as number,
      };
    })
    .sort((a, b) => a.brand.localeCompare(b.brand, 'ms') || a.model.localeCompare(b.model, 'ms'));
  const leftOut = carModels.filter((m) => !verified.has(m.slug) && !rows.some((r) => r.slug === m.slug)).map((m) => m.slug);
  return { rows, leftOut };
}

/** "RM90" or "RM70–RM90". */
export const rmRange = (min: number, max: number) => (min === max ? rm(min) : `${rm(min)}–${rm(max)}`);
