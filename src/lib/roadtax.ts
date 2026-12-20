// Named import: this module ships to the browser, and Vite 8 (Rolldown) does not
// tree-shake unused properties of a default-imported JSON object.
import { rates } from '../data/roadtax-rates.json';

export type RoadtaxRegion = 'semenanjung' | 'sabahSarawak';
export type RoadtaxBody = 'saloon' | 'nonSaloon';

export interface RoadtaxBand {
  minCc: number;
  maxCc: number;
  base: number;
  perCc: number;
}

export interface RoadtaxResult {
  rate: number;
  band: RoadtaxBand;
}

export function calcRoadtax(region: RoadtaxRegion, body: RoadtaxBody, cc: number): RoadtaxResult {
  if (!Number.isSafeInteger(cc) || cc <= 0) {
    throw new RangeError('Gunakan nombor bulat untuk cc melebihi sifar.');
  }

  if ((region !== 'semenanjung' && region !== 'sabahSarawak') || !isRoadtaxBody(body)) {
    throw new RangeError('Wilayah atau jenis badan tidak disokong.');
  }
  const bands = rates[region][body] as readonly RoadtaxBand[];
  const band = bands.find(
    (candidate) =>
      cc >= candidate.minCc && (candidate.maxCc === 99999 || cc <= candidate.maxCc),
  );

  if (!band) {
    throw new RangeError(`Tiada band roadtax untuk ${cc}cc.`);
  }

  const rawRate = band.base + band.perCc * (cc - (band.minCc - 1));
  return {
    // Keep the published sen while removing binary floating-point noise.
    rate: Math.round(rawRate * 100) / 100,
    band,
  };
}

/** A registration place on the car calculators: the two rate tables, plus the duty-free islands priced from their home table. */
export type RoadtaxPlace = RoadtaxRegion | 'langkawi' | 'labuan';

/** Langkawi and Pangkor use the Semenanjung table, Labuan the Sabah one (roadtax-rates.json displayNotes.dutyFree). */
export const HOME_TABLE: Record<RoadtaxPlace, RoadtaxRegion> = {
  semenanjung: 'semenanjung',
  sabahSarawak: 'sabahSarawak',
  langkawi: 'semenanjung',
  labuan: 'sabahSarawak',
};

/** The duty-free island rule (displayNotes.dutyFree): up to 1,000cc a flat RM20; above that 50% of the home rate. */
export const DUTY_FREE = { flatMaxCc: 1000, flatRate: 20, sharePct: 50 } as const;

export function isRoadtaxPlace(value: string): value is RoadtaxPlace {
  return Object.prototype.hasOwnProperty.call(HOME_TABLE, value);
}

export function isRoadtaxBody(value: string): value is RoadtaxBody {
  return value === 'saloon' || value === 'nonSaloon';
}

export interface CarRoadtaxWorking {
  /** What the reader pays. */
  rate: number;
  /** The home table's rate before the island rule (equal to rate off the islands). */
  homeRate: number;
  home: RoadtaxRegion;
  band: RoadtaxBand;
  /** cc above the band floor, and its cost (kept to a tenth of a sen for display). */
  extraCc: number;
  extra: number;
  /** null off the islands; 'flat' at or under DUTY_FREE.flatMaxCc; 'half' above it. */
  island: null | 'flat' | 'half';
  /** True when halving left half a sen, rounded half up to the next sen. */
  rounded: boolean;
}

/** The car calculators' arithmetic: the band rate from the home table, then the island rule. Text is left to each page. */
export function calcCarRoadtax(place: RoadtaxPlace, body: RoadtaxBody, cc: number): CarRoadtaxWorking {
  const home = HOME_TABLE[place];
  const result = calcRoadtax(home, body, cc);
  const { band } = result;
  const extraCc = cc - (band.minCc - 1);
  const extra = Math.round(band.perCc * extraCc * 1000) / 1000;
  let rate = result.rate;
  let island: CarRoadtaxWorking['island'] = null;
  let rounded = false;
  if (place !== home) {
    if (cc <= DUTY_FREE.flatMaxCc) {
      rate = DUTY_FREE.flatRate;
      island = 'flat';
    } else {
      // Halve in whole sen; an odd sen count leaves half a sen, rounded half up to the next sen.
      const fullSen = Math.round(result.rate * 100);
      rate = Math.floor((fullSen * DUTY_FREE.sharePct) / 100 + 0.5) / 100;
      rounded = fullSen % 2 === 1;
      island = 'half';
    }
  }
  return { rate, homeRate: result.rate, home, band, extraCc, extra, island, rounded };
}

export type EngineSizeReading =
  | { kind: 'empty' }
  | { kind: 'invalid' }
  | { kind: 'litres'; litres: number; cc: number }
  | { kind: 'cc'; cc: number };

/**
 * Accepts the engine size as cc ("1496", "1,496", "1496cc") or litres ("1.5", "1,5", "1.5l", "1.5 liter").
 * An explicit unit wins. A bare number from 0.5 to 9.9 is read as litres, from 50 to 9999 as cc;
 * anything else (for example 15 or 15cc) is rejected and the reader is asked for cc.
 */
export function readEngineSize(raw: string): EngineSizeReading {
  const compact = raw.trim().replace(/\s+/g, '').toLowerCase();
  if (compact === '') return { kind: 'empty' };
  const unitMatch = compact.match(/^(.*?)(cc|liter|litre|l)?$/);
  const text = unitMatch ? unitMatch[1] : compact;
  const unit = unitMatch && unitMatch[2] ? (unitMatch[2] === 'cc' ? 'cc' : 'l') : null;
  let normalised = text;
  if (/^\d{1,3}(,\d{3})+$/.test(text)) normalised = text.replace(/,/g, '');
  else if (/^\d+,\d+$/.test(text)) normalised = text.replace(',', '.');
  const value = /^\d+(\.\d+)?$/.test(normalised) ? Number(normalised) : Number.NaN;
  if (!Number.isFinite(value) || value <= 0) return { kind: 'invalid' };
  const asLitres = unit === 'l' || (unit === null && value >= 0.5 && value <= 9.9);
  const asCc = unit === 'cc' || (unit === null && value >= 50 && value <= 9999);
  if (asLitres && value >= 0.5 && value <= 9.9) return { kind: 'litres', litres: value, cc: Math.round(value * 1000) };
  if (asCc && Number.isInteger(value) && value >= 50 && value <= 9999) return { kind: 'cc', cc: value };
  return { kind: 'invalid' };
}

// rates.testCases are checked at build time by the roadtax page (src/pages/tools/kalkulator-roadtax/index.astro).
export { rm } from './ncd';
