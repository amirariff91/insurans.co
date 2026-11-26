// Columns, filters, sorts and rows of a /direktori/ category list, shared by the full list
// (pages/direktori/[kategori]/index.astro) and the takaful sub-list ([kategori]/takaful.astro).
// Data rules: a false boolean means "not detected" (the cell says "Tidak dikesan" and filters only ever select
// true); an empty number is null ("Tiada data"), never zero; no ranking words.
import type { JadualColumn, JadualRow } from '../../components/direktori/JadualProduk.astro';
import type { PenapisFilter, PenapisSort } from '../../components/direktori/Penapis.astro';
import { lifeCiSpec, medicalSpec, motorSpec, productPath, travelHomePaSpec, type Kategori, type ProductRow } from './data';
import { SEGMEN, pct, rm } from './format';

type Cell = JadualRow['cells'][string];
interface Spec {
  columns: JadualColumn[];
  filters: PenapisFilter[];
  sorts: PenapisSort[];
  cells: (row: ProductRow) => { cells: Record<string, Cell>; data: Record<string, string | number | boolean | null> };
}

const en = (text: string | null | undefined): Cell => (text ? { text, lang: 'en' } : null);
const num = (value: number | null | undefined) => (typeof value === 'number' && value > 0 ? value : null);
const rmOrNull = (value: number | null | undefined) => (num(value) == null ? null : rm(value));
const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const minOptions = (values: number[], format: (n: number) => string) => values.map((n) => ({ value: String(n), label: format(n) }));

const JENIS_FILTER: PenapisFilter = {
  key: 'jenis', label: 'Jenis', type: 'select',
  options: [{ value: 'takaful', label: 'Takaful' }, { value: 'konvensional', label: 'Konvensional' }],
};
const BASE_SORTS: PenapisSort[] = [{ key: 'nama', label: 'Nama pelan (A hingga Z)' }, { key: 'syarikat', label: 'Syarikat (A hingga Z)' }];
const numSort = (key: string, label: string): PenapisSort => ({ key, label: `${label} (tinggi ke rendah)`, type: 'num' });


const KENDERAAN: Record<string, { value: string; label: string }> = {
  'Private Car': { value: 'kereta', label: 'Kereta persendirian' },
  Motorcycle: { value: 'motosikal', label: 'Motosikal' },
  'EV / Hybrid': { value: 'ev', label: 'Kereta EV atau hibrid' },
  'Commercial Vehicle': { value: 'komersial', label: 'Kenderaan komersial' },
  'Multi-Vehicle / General Motor': { value: 'pelbagai', label: 'Pelbagai jenis kenderaan' },
};

function lifeSpec(rows: ProductRow[]): Spec {
  const specs = rows.map((r) => lifeCiSpec(r.id));
  const structures = [...new Set(specs.map((s) => s?.product_structure).filter((s): s is string => !!s))].sort();
  const hasCounts = specs.some((s) => num(s?.ci_conditions_count) != null);
  return {
    columns: [
      { key: 'struktur', label: 'Struktur produk' },
      { key: 'ci', label: 'Bilangan penyakit kritikal' },
      { key: 'awal', label: 'Penyakit kritikal peringkat awal' },
      { key: 'gio', label: 'Tanpa pemeriksaan perubatan (GIO)' },
      { key: 'tpd', label: 'Hilang upaya kekal (TPD)' },
      { key: 'epf', label: 'i-Lindung KWSP' },
    ],
    filters: [
      JENIS_FILTER,
      { key: 'awal', label: 'Penyakit kritikal peringkat awal', type: 'check' },
      { key: 'gio', label: 'Tanpa pemeriksaan perubatan (GIO)', type: 'check' },
      ...(hasCounts ? [{ key: 'ci', label: 'Bilangan penyakit minimum', type: 'select', match: 'min', options: minOptions([40, 50, 100], (n) => `${n} penyakit`) } as PenapisFilter] : []),
      { key: 'struktur', label: 'Struktur produk', type: 'select', options: structures.map((s) => ({ value: slug(s), label: s, lang: 'en' })) },
    ],
    sorts: [...BASE_SORTS, ...(hasCounts ? [numSort('ci', 'Bilangan penyakit kritikal')] : [])],
    cells: (r) => {
      const s = lifeCiSpec(r.id);
      const ci = num(s?.ci_conditions_count);
      return {
        cells: {
          struktur: en(s?.product_structure), ci: ci == null ? null : `${ci} penyakit`,
          awal: s?.covers_early_stage_ci === true, gio: s?.no_medical_checkup_gio === true,
          tpd: s?.tpd_covered === true, epf: s?.epf_ilindung_eligible === true,
        },
        data: {
          struktur: s?.product_structure ? slug(s.product_structure) : null, ci,
          awal: s?.covers_early_stage_ci === true, gio: s?.no_medical_checkup_gio === true,
        },
      };
    },
  };
}

function thpSpec(kat: Kategori): Spec {
  if (kat.slug === 'kemalangan-diri') {
    return {
      columns: [
        { key: 'kematian', label: 'Kematian atau hilang upaya (tertinggi)' },
        { key: 'perubatan', label: 'Kos perubatan (tertinggi)' },
        { key: 'hospital', label: 'Elaun hospital sehari' },
        { key: 'mingguan', label: 'Elaun mingguan' },
        { key: 'ragut', label: 'Ragut atau rompakan ATM' },
        { key: 'denggi', label: 'Denggi atau Zika' },
      ],
      filters: [
        JENIS_FILTER,
        { key: 'mingguan', label: 'Elaun mingguan', type: 'check' },
        { key: 'ragut', label: 'Ragut atau rompakan ATM', type: 'check' },
        { key: 'denggi', label: 'Denggi atau Zika', type: 'check' },
        { key: 'kematian', label: 'Kematian atau hilang upaya minimum', type: 'select', match: 'min', options: minOptions([50000, 100000, 500000], rm) },
      ],
      sorts: [...BASE_SORTS, numSort('kematian', 'Kematian atau hilang upaya'), numSort('perubatan', 'Kos perubatan'), numSort('hospital', 'Elaun hospital')],
      cells: (r) => {
        const s = travelHomePaSpec(r.id);
        const flags = { mingguan: s?.pa_weekly_indemnity === true, ragut: s?.pa_snatch_theft_or_atm === true, denggi: s?.pa_dengue_or_zika_cover === true };
        return {
          cells: {
            kematian: rmOrNull(s?.pa_death_disablement_max_rm), perubatan: rmOrNull(s?.pa_medical_reimbursement_max_rm),
            hospital: rmOrNull(s?.pa_hospital_income_per_day_rm), ...flags,
          },
          data: {
            kematian: num(s?.pa_death_disablement_max_rm), perubatan: num(s?.pa_medical_reimbursement_max_rm),
            hospital: num(s?.pa_hospital_income_per_day_rm), ...flags,
          },
        };
      },
    };
  }
  if (kat.slug === 'rumah') {
    const fields = [
      { key: 'banjir', label: 'Banjir', field: 'home_flood_covered' },
      { key: 'paip', label: 'Paip pecah', field: 'home_burst_pipe_covered' },
      { key: 'curi', label: 'Kecurian dan pecah rumah', field: 'home_theft_burglary_covered' },
      { key: 'penginapan', label: 'Penginapan sementara', field: 'home_alt_accommodation' },
      { key: 'tuan', label: 'Perlindungan tuan rumah (sewa)', field: 'home_landlord_cover' },
    ] as const;
    return {
      columns: fields.map(({ key, label }) => ({ key, label })),
      filters: [JENIS_FILTER, ...fields.map(({ key, label }) => ({ key, label, type: 'check' as const }))],
      sorts: BASE_SORTS,
      cells: (r) => {
        const s = travelHomePaSpec(r.id);
        const flags = Object.fromEntries(fields.map(({ key, field }) => [key, s?.[field] === true]));
        return { cells: flags, data: flags };
      },
    };
  }
  // perjalanan
  const fields = [
    { key: 'batal', label: 'Pembatalan perjalanan', field: 'travel_trip_cancellation' },
    { key: 'lewat', label: 'Kelewatan penerbangan', field: 'travel_flight_delay' },
    { key: 'bagasi', label: 'Bagasi', field: 'travel_baggage_cover' },
    { key: 'sukan', label: 'Sukan lasak', field: 'travel_adventurous_sports' },
    { key: 'covid', label: 'COVID-19', field: 'travel_covid19_cover' },
  ] as const;
  return {
    columns: [{ key: 'perubatan', label: 'Kos perubatan di luar negara (tertinggi)' }, ...fields.map(({ key, label }) => ({ key, label }))],
    filters: [
      JENIS_FILTER,
      ...fields.map(({ key, label }) => ({ key, label, type: 'check' as const })),
      { key: 'perubatan', label: 'Kos perubatan minimum', type: 'select', match: 'min', options: minOptions([100000, 500000, 1000000], rm) },
    ],
    sorts: [...BASE_SORTS, numSort('perubatan', 'Kos perubatan')],
    cells: (r) => {
      const s = travelHomePaSpec(r.id);
      const flags = Object.fromEntries(fields.map(({ key, field }) => [key, s?.[field] === true]));
      return {
        cells: { perubatan: rmOrNull(s?.travel_medical_max_rm), ...flags },
        data: { perubatan: num(s?.travel_medical_max_rm), ...flags },
      };
    },
  };
}

function specForKategori(kat: Kategori, rows: ProductRow[]): Spec {
  switch (kat.table) {
    case 'medical_health_specs':
      return {
        columns: [
          { key: 'had', label: 'Had tahunan' },
          { key: 'bilik', label: 'Bilik sehari' },
          { key: 'seumur', label: 'Tiada had seumur hidup' },
          { key: 'deductible', label: 'Pilihan deductible' },
          { key: 'copay', label: 'Co-payment' },
          { key: 'peringkat', label: 'Peringkat pelan' },
        ],
        filters: [
          JENIS_FILTER,
          { key: 'seumur', label: 'Tiada had seumur hidup', type: 'check' },
          { key: 'deductible', label: 'Ada pilihan deductible', type: 'check' },
          { key: 'copay', label: 'Ada pilihan co-payment (BNM)', type: 'check' },
          { key: 'cukai', label: 'Kategori pelepasan cukai LHDN RM4,000', type: 'check' },
          { key: 'had', label: 'Had tahunan minimum', type: 'select', match: 'min', options: minOptions([100000, 500000, 1000000, 2000000], rm) },
          { key: 'bilik', label: 'Bilik sehari minimum', type: 'select', match: 'min', options: minOptions([150, 250, 400], rm) },
        ],
        sorts: [...BASE_SORTS, numSort('had', 'Had tahunan'), numSort('bilik', 'Bilik sehari'), numSort('peringkat', 'Peringkat pelan')],
        cells: (r) => {
          const s = medicalSpec(r.id);
          const lo = num(s?.room_and_board_min_rm);
          const hi = num(s?.room_and_board_max_rm);
          const bilik = lo && hi && lo !== hi ? `${rm(lo)}–${rm(hi)}` : hi ? rm(hi) : lo ? rm(lo) : null;
          const deductibles = (s?.deductible_options_rm ?? []).filter((n) => n > 0);
          const deductible = s?.has_deductible_option === true ? (deductibles.length ? deductibles.map((n) => rm(n)).join(', ') : true) : false;
          const copay = s?.has_copayment_option === true ? (num(s.copayment_pct) ? pct(s.copayment_pct) : true) : false;
          const tiers = num(s?.plan_tier_count);
          return {
            cells: {
              had: rmOrNull(s?.annual_limit_max_rm), bilik, seumur: s?.lifetime_limit_unlimited === true,
              deductible, copay, peringkat: tiers == null ? null : `${tiers} peringkat`,
            },
            data: {
              had: num(s?.annual_limit_max_rm), bilik: hi ?? lo, peringkat: tiers,
              seumur: s?.lifetime_limit_unlimited === true, deductible: s?.has_deductible_option === true,
              copay: s?.has_copayment_option === true, cukai: r.taxRelief === 4000,
            },
          };
        },
      };
    case 'motor_specs': {
      const present = new Set(rows.map((r) => motorSpec(r.id)?.vehicle_type));
      return {
        columns: [
          { key: 'kenderaan', label: 'Jenis kenderaan' },
          { key: 'perlindungan', label: 'Jenis perlindungan' },
          { key: 'banjir', label: 'Special perils (banjir)' },
          { key: 'ev', label: 'EV atau hibrid' },
          { key: 'ehailing', label: 'E-hailing' },
          { key: 'tunda', label: 'Tunda tanpa had jarak' },
          { key: 'online', label: 'Beli online' },
        ],
        filters: [
          { key: 'kenderaan', label: 'Jenis kenderaan', type: 'select', options: Object.entries(KENDERAAN).filter(([k]) => present.has(k)).map(([, v]) => v) },
          JENIS_FILTER,
          { key: 'banjir', label: 'Special perils (banjir)', type: 'check' },
          { key: 'ev', label: 'Perlindungan EV atau hibrid', type: 'check' },
          { key: 'ehailing', label: 'Perlindungan e-hailing', type: 'check' },
          { key: 'tunda', label: 'Tunda tanpa had jarak', type: 'check' },
          { key: 'online', label: 'Boleh beli online', type: 'check' },
        ],
        sorts: BASE_SORTS,
        cells: (r) => {
          const s = motorSpec(r.id);
          const k = s ? KENDERAAN[s.vehicle_type] : undefined;
          const flags = {
            banjir: s?.special_perils_flood === true, ev: s?.ev_hybrid_cover === true, ehailing: s?.ehailing_cover === true,
            tunda: s?.unlimited_towing === true, online: r.buyOnline,
          };
          return {
            cells: { kenderaan: k?.label ?? en(s?.vehicle_type), perlindungan: en(s?.cover_types?.join(', ')), ...flags },
            data: { kenderaan: k?.value ?? null, ...flags },
          };
        },
      };
    }
    case 'life_ci_investment_specs':
      return lifeSpec(rows);
    case 'travel_home_pa_specs':
      return thpSpec(kat);
    default: {
      const segments = [...new Set(rows.map((r) => r.segment))].filter((s) => SEGMEN[s]);
      return {
        columns: [
          { key: 'subkategori', label: 'Subkategori' },
          { key: 'segmen', label: 'Segmen' },
          { key: 'jumlah', label: 'Jumlah perlindungan tertinggi' },
          { key: 'online', label: 'Beli online' },
        ],
        filters: [
          JENIS_FILTER,
          ...(segments.length > 1 ? [{ key: 'segmen', label: 'Segmen', type: 'select', options: segments.map((s) => ({ value: slug(s), label: SEGMEN[s] })) } as PenapisFilter] : []),
          { key: 'online', label: 'Boleh beli online', type: 'check' },
        ],
        sorts: [...BASE_SORTS, numSort('jumlah', 'Jumlah perlindungan')],
        cells: (r) => ({
          cells: { subkategori: en(r.subcategory), segmen: SEGMEN[r.segment] ?? null, jumlah: rmOrNull(r.sumMax), online: r.buyOnline },
          data: { segmen: slug(r.segment), jumlah: num(r.sumMax), online: r.buyOnline },
        }),
      };
    }
  }
}

export interface Senarai {
  columns: JadualColumn[];
  filters: PenapisFilter[];
  sorts: PenapisSort[];
  rows: ProductRow[];
  tableRows: JadualRow[];
}

const byName = (a: ProductRow, b: ProductRow) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true });

/**
 * The list of a category. `takafulOnly` keeps takaful products and drops the Takaful/Konvensional filter
 * (every row would match it). Rows are sorted by name, the server order the filter script calls "nama".
 */
export function senarai(kat: Kategori, all: ProductRow[], opts: { takafulOnly?: boolean } = {}): Senarai {
  const rows = all.filter((r) => !opts.takafulOnly || r.takaful).slice().sort(byName);
  const spec = specForKategori(kat, rows);
  const tableRows: JadualRow[] = rows.map((r) => {
    const { cells, data } = spec.cells(r);
    return {
      href: productPath(r),
      name: r.name,
      lang: 'en',
      sub: r.group,
      ...(r.takaful ? { tag: 'Takaful' } : {}),
      cells,
      data: { jenis: r.takaful ? 'takaful' : 'konvensional', ...data },
    };
  });
  const filters = opts.takafulOnly ? spec.filters.filter((f) => f.key !== 'jenis') : spec.filters;
  return { columns: spec.columns, filters, sorts: spec.sorts, rows, tableRows };
}

/** Takaful products in a category. */
export const takafulIn = (all: ProductRow[]) => all.filter((r) => r.takaful);
/** A takaful sub-list exists for a category with a spec table and at least this many takaful products. */
export const TAKAFUL_MIN = 12;
export const hasTakafulList = (kat: Kategori, all: ProductRow[]) => kat.table !== null && takafulIn(all).length >= TAKAFUL_MIN;
export const takafulPath = (slug: string) => `/direktori/${slug}/takaful/`;
