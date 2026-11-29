// Numbers behind the directory's figures (components/direktori/Jalur.astro, Diketahui.astro, Aliran.astro).
// Every figure is drawn at build time from these numbers and says the same thing in words. No ranking: a
// position is where a figure sits among the plans that state it, never a grade.
import {
  BRANDS, DISTRIBUTIONS, businessSpec, lifeCiSpec, medicalSpec, microSpecialtySpec, motorSpec, travelHomePaSpec,
  type Kategori, type ProductRow,
} from './data';
import { SPEC_FIELDS } from './format';

// --- Position strip (product pages, "Angka pelan ini berbanding dengan kategori") ------------------------

/** At most this many dots are drawn; a longer list is sampled evenly. */
export const JALUR_MAX = 60;

export interface Jalur {
  /** Plans in the category that state the figure. */
  n: number;
  /** Positions (0 to 1, by rank) of the dots drawn: all plans, or JALUR_MAX evenly sampled. */
  dots: number[];
  /** Position of this plan (the middle of its run when several plans share its value). */
  self: number;
  /** Position of the median: the middle rank, by definition. */
  median: number;
  sampled: boolean;
  /** 1-based rank range (low to high) of this plan's value in the category distribution. */
  first: number;
  last: number;
}

/** The strip for one figure of one product, or null when the category has no distribution for it. */
export function jalur(kategoriSlug: string, key: string, value: number): Jalur | null {
  const values = DISTRIBUTIONS[kategoriSlug]?.[key];
  if (!values || values.length < 2 || !(value > 0)) return null;
  const first = values.indexOf(value);
  if (first < 0) return null;
  const last = values.lastIndexOf(value);
  const n = values.length;
  const at = (rank: number) => rank / (n - 1);
  const sampled = n > JALUR_MAX;
  const dots = sampled
    ? Array.from({ length: JALUR_MAX }, (_, i) => i / (JALUR_MAX - 1))
    : values.map((_, i) => at(i));
  return { n, dots, self: at((first + last) / 2), median: 0.5, sampled, first: first + 1, last: last + 1 };
}

// --- "Apa yang direktori tahu" (category lists and takaful sub-lists) ------------------------------------

/**
 * The five fields a reader compares in each category, from that category's spec table. A label here replaces
 * the long SPEC_FIELDS label where the bar's left column needs a short one; booleans add "dikesan".
 */
const MEDAN_DIKETAHUI: Record<string, { key: string; label?: string }[]> = {
  'kad-perubatan': [
    { key: 'annual_limit_max_rm', label: 'Angka had tahunan' },
    { key: 'room_and_board_max_rm', label: 'Bilik dan penginapan sehari' },
    { key: 'has_deductible_option', label: 'Pilihan deductible' },
    { key: 'has_copayment_option', label: 'Pilihan co-payment' },
    { key: 'waiting_period_general_days', label: 'Tempoh menunggu' },
  ],
  motor: [
    { key: 'special_perils_flood', label: 'Special perils' },
    { key: 'windscreen_cover', label: 'Windscreen' },
    { key: 'ehailing_cover', label: 'E-hailing' },
    { key: 'ev_hybrid_cover', label: 'EV atau hibrid' },
    { key: 'unlimited_towing', label: 'Towing tanpa had jarak' },
  ],
  hayat: [
    { key: 'tpd_covered', label: 'Hilang upaya kekal (TPD)' },
    { key: 'maturity_age' },
    { key: 'payment_terms' },
    { key: 'has_cash_payout_or_dividend' },
    { key: 'no_medical_checkup_gio' },
  ],
  'penyakit-kritikal': [
    { key: 'ci_conditions_count', label: 'Bilangan penyakit dilindungi' },
    { key: 'covers_early_stage_ci', label: 'Peringkat awal' },
    { key: 'multi_claim_ci', label: 'Tuntutan berbilang kali' },
    { key: 'tpd_covered', label: 'Hilang upaya kekal (TPD)' },
    { key: 'maturity_age' },
  ],
  'simpanan-pelaburan': [
    { key: 'maturity_age' },
    { key: 'payment_terms' },
    { key: 'has_cash_payout_or_dividend' },
    { key: 'tpd_covered', label: 'Hilang upaya kekal (TPD)' },
    { key: 'accidental_death_multiplier_pct', label: 'Gandaan bayaran kematian akibat kemalangan' },
  ],
  'kemalangan-diri': [
    { key: 'pa_death_disablement_max_rm', label: 'Kematian atau hilang upaya' },
    { key: 'pa_medical_reimbursement_max_rm', label: 'Bayaran balik kos perubatan' },
    { key: 'pa_hospital_income_per_day_rm' },
    { key: 'pa_weekly_indemnity' },
    { key: 'pa_snatch_theft_or_atm' },
  ],
  rumah: [
    { key: 'home_cover_types' },
    { key: 'home_flood_covered' },
    { key: 'home_burst_pipe_covered' },
    { key: 'home_theft_burglary_covered' },
    { key: 'home_alt_accommodation' },
  ],
  perjalanan: [
    { key: 'travel_medical_max_rm', label: 'Kos perubatan di luar negara' },
    { key: 'travel_trip_cancellation' },
    { key: 'travel_flight_delay' },
    { key: 'travel_baggage_cover' },
    { key: 'travel_covid19_cover' },
  ],
  perniagaan: [
    { key: 'max_limit_of_indemnity_rm', label: 'Had tanggung rugi' },
    { key: 'property_fire_covered' },
    { key: 'business_interruption_covered' },
    { key: 'public_liability_covered' },
    { key: 'employers_liability_covered' },
  ],
  mikro: [
    { key: 'max_benefit_rm' },
    { key: 'covers_accidental_death' },
    { key: 'covers_hospital_cash' },
    { key: 'is_perlindungan_tenang' },
    { key: 'is_b40_or_govt_scheme' },
  ],
  'gaya-hidup': [
    { key: 'specialty_type' },
    { key: 'max_benefit_rm' },
    { key: 'covers_golf_or_pet_or_maid' },
    { key: 'covers_third_party_liability' },
    { key: 'covers_accidental_death' },
  ],
};

const SPEC_BY_TABLE: Record<string, (id: string) => object | undefined> = {
  medical_health_specs: medicalSpec,
  motor_specs: motorSpec,
  life_ci_investment_specs: lifeCiSpec,
  travel_home_pa_specs: travelHomePaSpec,
  business_commercial_specs: businessSpec,
  micro_specialty_specs: microSpecialtySpec,
};

/** A value "states" the field the same way specValue() prints it: true, a positive number, text or a list. */
const states = (value: unknown) =>
  value === true || (typeof value === 'number' && value > 0) || (typeof value === 'string' && value.trim() !== '')
  || (Array.isArray(value) && value.length > 0);

export interface Diketahui { key: string; label: string; count: number; total: number; bool: boolean }

/** Up to five fields of the category's spec table with how many of `rows` state each. Empty without a table. */
export function diketahui(kat: Kategori, rows: ProductRow[]): Diketahui[] {
  const fields = SPEC_FIELDS[kat.table] ?? [];
  const lookup = SPEC_BY_TABLE[kat.table];
  if (!lookup || !rows.length) return [];
  const specs = rows.map((r) => lookup(r.id) as Record<string, unknown> | undefined);
  return (MEDAN_DIKETAHUI[kat.slug] ?? []).flatMap(({ key, label }) => {
    const field = fields.find((f) => f.key === key);
    if (!field) {
      throw new Error(`MEDAN_DIKETAHUI: unknown spec field "${key}" in table "${kat.table}" (category "${kat.slug}")`);
    }
    const bool = field.kind === 'bool';
    const base = label ?? field.label;
    return [{
      key,
      label: bool ? `${base} dikesan` : base,
      count: specs.filter((s) => s && states(s[key])).length,
      total: rows.length,
      bool,
    }];
  });
}

// --- "Cara direktori ini dibuat" (hub) and the hotline hub ----------------------------------------------

/** Phone numbers confirmed on insurers' own sites, across all brands. */
export const NOMBOR_DISAHKAN = BRANDS.reduce((n, b) => n + b.verified.length, 0);
export const JENAMA_DISAHKAN = BRANDS.filter((b) => b.verified.length > 0).length;
export const JENAMA_TUNDA = BRANDS.filter((b) => b.verified.some((n) => n.role === 'tunda')).length;
