// Server only. The browser reads the small set of verified rows in the HTML.
import cars from '../data/car-models.json';
import { vehicleSeries, type VehicleSeries } from '../data/vehicle-specs';
import { calcCarRoadtax, isRoadtaxBody, isRoadtaxPlace, type RoadtaxPlace } from './roadtax';

export const places = {
  semenanjung: ['Semenanjung', 'Peninsular Malaysia'],
  sabahSarawak: ['Sabah & Sarawak', 'Sabah & Sarawak'],
  langkawi: ['Langkawi & Pangkor', 'Langkawi & Pangkor'],
  labuan: ['Labuan', 'Labuan'],
} satisfies Record<RoadtaxPlace, string[]>;
export const regionKeys = Object.keys(places) as RoadtaxPlace[];

export function verifiedRows(series: VehicleSeries[], catalogue = cars) {
  const models = new Map(catalogue.map(m => [m.slug, m]));
  if (models.size !== catalogue.length) throw Error('Duplicate car slug');
  const ids = new Set<string>();
  const labels = new Set<string>();
  const rows = series.flatMap(s => {
    const model = models.get(s.slug);
    const date = new Date(s.checked);
    if (!model || !s.generation.trim() || !Number.isInteger(s.launchYear) || !/^\d{4}$/.test(String(s.launchYear)) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(s.checked) || !Number.isFinite(date.valueOf()) ||
        date.toISOString().slice(0, 10) !== s.checked || date > new Date() ||
        s.launchYear > date.getUTCFullYear() || (s.lastYear != null && (!Number.isInteger(s.lastYear) || s.lastYear < s.launchYear)) ||
        ![s.source, s.launchSource].every(url => new URL(url).protocol === 'https:') ||
        s.registration !== 'individual' || !isRoadtaxBody(s.assumedBody) ||
        new Set(s.places).size !== s.places.length || !s.places.includes('semenanjung') || !s.places.every(isRoadtaxPlace) || !s.engines.length) {
      throw Error('Incomplete or unsupported series: ' + s.slug);
    }
    const generation = [s.generation, s.launchYear + (s.lastYear ? '–' + s.lastYear : '')].join(' ');
    return s.engines.flatMap(engine => {
      const { cc, fuel } = engine;
      if (!Number.isInteger(cc) || cc < 50 || cc > 9999 || !engine.trims.length ||
          (engine.powerKw != null && (!Number.isFinite(engine.powerKw) || engine.powerKw <= 0)) ||
          !['petrol', 'diesel', 'hybrid'].includes(fuel) ||
          (fuel === 'diesel' && s.assumedBody === 'nonSaloon' && s.places.some(p => p === 'sabahSarawak' || p === 'labuan'))) {
        throw Error('Missing or unsupported engine: ' + s.slug);
      }
      const annual: Partial<Record<RoadtaxPlace, number>> = {};
      for (const p of s.places) annual[p] = calcCarRoadtax(p, s.assumedBody, cc).rate;
      return engine.trims.map(trim => {
        const id = s.slug + '-' + s.launchYear + '-' + trim.id;
        const key = [s.slug, generation, trim.label.trim().toLowerCase()].join('/');
        if (!/^[a-z0-9-]+$/.test(trim.id) || !trim.label.trim() || ids.has(id) || labels.has(key))
          throw Error('Duplicate or ambiguous trim: ' + id);
        ids.add(id);
        labels.add(key);
        return { id, slug: model.slug, brand: model.brand, name: model.model, generation, launchYear: s.launchYear,
          label: trim.label, cc, fuel, body: s.assumedBody, annual,
          source: s.source, launchSource: s.launchSource, checked: s.checked };
      });
    });
  });
  // The legacy homepage, NCD steps and price checks share the insurance
  // catalogue's published range. Never silently change that price contract.
  for (const slug of new Set(rows.map(r => r.slug))) {
    const amounts = rows.filter(r => r.slug === slug).map(r => r.annual.semenanjung!);
    const model = models.get(slug)!;
    if (model.roadtaxMin !== Math.min(...amounts) || model.roadtaxMax !== Math.max(...amounts))
      throw Error('Check published road tax range for ' + slug);
  }
  return rows;
}

export const vehicleRows = verifiedRows(vehicleSeries);
export type VariantRow = (typeof vehicleRows)[number];
export const vehicleDate = vehicleRows.map(r => r.checked).sort().at(-1)!;
export const specSources = [...new Set(vehicleRows.map(r => r.source))].map(url => ({ url }));
