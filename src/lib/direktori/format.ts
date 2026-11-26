// Reader-facing wording for directory data: Malay labels for the dataset's English enums and spec fields,
// number and date formats (docs/gaya-bahasa.md section 4), the product summary and the "context" rows.
//
// Two rules that follow from how the data was made (one automated scrape, not checked by the editor):
// 1. A boolean that is false means "the scraper did not find it", never "the product does not have it".
//    Pages print "Tidak dikesan" for false, or leave the row out. Never "Tiada".
// 2. An empty value prints as "Tiada data", never as zero.
import { tarikh } from '../../components/edisi/ProductFormat';
import {
  META, brandOf, businessSpec, kategori, lifeCiSpec, medicalSpec, microSpecialtySpec, motorSpec, travelHomePaSpec,
  type DirInsurer, type ProductDetail, type ProductRow,
} from './data';
import { SITE_SUFFIX, cutAtWord, descriptionBySentence } from '../seo';

export const TIADA_DATA = 'Tiada data';
export const TIDAK_DIKESAN = 'Tidak dikesan';

/** RM1,480 (no sen when whole). */
export function rm(value: number | null | undefined): string {
  if (value == null) return TIADA_DATA;
  const whole = Number.isInteger(value);
  return `RM${value.toLocaleString('en-MY', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`;
}
export const pct = (value: number | null | undefined): string => (value == null ? TIADA_DATA : `${Number(value.toFixed(2))}%`);
export const adaAtauTidak = (value: boolean): string => (value ? 'Ada' : TIDAK_DIKESAN);

const BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'];
/** "29 Mei 2025" for YYYY-MM-DD, "Mei 2025" for YYYY-MM, '' for nothing. */
export function tarikhDokumen(value: string | null | undefined): string {
  if (!value) return '';
  const monthOnly = /^(\d{4})-(\d{2})$/.exec(value);
  if (monthOnly) return `${BULAN[Number(monthOnly[2]) - 1] ?? ''} ${monthOnly[1]}`.trim();
  // Not tarikh(): Intl's ms-MY short month for August is "Ogo"; the house style is "Ogos".
  const full = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!full || !BULAN[Number(full[2]) - 1]) return tarikh(value.slice(0, 10));
  return `${Number(full[3])} ${BULAN[Number(full[2]) - 1]} ${full[1]}`;
}
/** ISO date (YYYY-MM-DD) for datetime attributes and article:modified_time; month-only dates take day 01. */
export const isoTarikh = (value: string | null | undefined): string | undefined =>
  !value ? undefined : /^\d{4}-\d{2}$/.test(value) ? `${value}-01` : /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : undefined;

/** Content date of a product page: its latest document date when sane, else the scrape date. */
export function tarikhKandungan(product: Pick<ProductDetail, 'latest_document_date' | 'scraped_at'>): string {
  const doc = isoTarikh(product.latest_document_date);
  const scraped = product.scraped_at.slice(0, 10);
  return doc && doc <= scraped ? doc : scraped;
}

export const JENIS: Record<string, string> = { Takaful: 'Takaful', Conventional: 'Konvensional' };
export const jenis = (takaful: boolean) => (takaful ? 'Takaful' : 'Konvensional');

export const JENIS_PELAN: Record<string, string> = {
  'Base Plan': 'Pelan asas',
  'Rider / Add-On': 'Rider (perlindungan tambahan)',
  'Microinsurance / Perlindungan Tenang': 'Pelan mikro (Perlindungan Tenang)',
  'Bundle / Package': 'Pakej',
};
export const SEGMEN: Record<string, string> = {
  Personal: 'Individu',
  Business: 'Perniagaan',
  'Group / Employee Benefits': 'Berkelompok (manfaat pekerja)',
};
export const SALURAN: Record<string, string> = {
  'Agent / Branch': 'Ejen atau cawangan',
  'Online / Direct': 'Dalam talian, terus daripada syarikat',
  'Corporate / Agent / Broker': 'Korporat, ejen atau broker',
  'Bancassurance / Bancatakaful': 'Melalui bank (bancassurance atau bancatakaful)',
  'EPF i-Lindung': 'i-Lindung KWSP',
};
export const LESEN: Record<string, string> = {
  'General Insurance': 'Insurans am',
  'Life Insurance': 'Insurans hayat',
  'Family Takaful': 'Takaful keluarga',
  'General Takaful': 'Takaful am',
};
export const PELEPASAN_CUKAI: Record<string, string> = {
  'Education & Medical (up to RM4,000)': 'Insurans pendidikan dan perubatan (sehingga RM4,000)',
  'Life Insurance / Family Takaful (up to RM3,000)': 'Insurans hayat atau takaful keluarga (sehingga RM3,000)',
  'Deferred Annuity / PRS (up to RM3,000)': 'Anuiti tertunda atau PRS (sehingga RM3,000)',
  'Not Applicable': 'Tidak berkenaan',
};
export const KEKERAPAN: Record<string, string> = {
  daily: 'sehari', monthly: 'sebulan', quarterly: 'setiap suku tahun', annual: 'setahun', per_trip: 'setiap perjalanan', single: 'sekali bayar',
};
export const JENIS_DOKUMEN: Record<string, string> = {
  pds: 'Helaian Pendedahan Produk (PDS)', brochure: 'Brosur', wording: 'Kontrak polisi atau sijil', other: 'Dokumen lain',
};
export const BAHASA: Record<string, string> = { EN: 'Inggeris', BM: 'Melayu', ZH: 'Cina' };
/** "pelan perubatan", "pelan motor": the noun for a product of a category, lower case, for sentences. */
export const KATA_NAMA: Record<string, string> = {
  'kad-perubatan': 'pelan perubatan',
  motor: 'pelan motor',
  hayat: 'pelan hayat',
  'penyakit-kritikal': 'pelan penyakit kritikal',
  'simpanan-pelaburan': 'pelan simpanan dan pelaburan',
  'kemalangan-diri': 'pelan kemalangan diri',
  rumah: 'pelan rumah dan harta',
  perjalanan: 'pelan perjalanan',
  perniagaan: 'pelan perniagaan',
  mikro: 'pelan mikro',
  'gaya-hidup': 'pelan khusus',
};

export type FieldKind = 'rm' | 'bool' | 'num' | 'pct' | 'days' | 'age' | 'km' | 'months' | 'list' | 'rmlist' | 'text';
export interface SpecField { key: string; label: string; kind: FieldKind }

/** Spec fields per child table, in display order, with Malay labels. English terms stay where readers use them. */
export const SPEC_FIELDS: Record<string, SpecField[]> = {
  medical_health_specs: [
    { key: 'annual_limit_max_rm', label: 'Had tahunan (tertinggi)', kind: 'rm' },
    { key: 'annual_limit_unlimited', label: 'Tanpa had tahunan', kind: 'bool' },
    { key: 'lifetime_limit_unlimited', label: 'Tanpa had seumur hidup', kind: 'bool' },
    { key: 'lifetime_limit_rm', label: 'Had seumur hidup', kind: 'rm' },
    { key: 'room_and_board_min_rm', label: 'Bilik dan penginapan sehari (terendah)', kind: 'rm' },
    { key: 'room_and_board_max_rm', label: 'Bilik dan penginapan sehari (tertinggi)', kind: 'rm' },
    { key: 'hospital_cash_daily_rm', label: 'Elaun tunai hospital sehari', kind: 'rm' },
    { key: 'has_deductible_option', label: 'Pilihan deductible', kind: 'bool' },
    { key: 'deductible_options_rm', label: 'Jumlah deductible', kind: 'rmlist' },
    { key: 'has_copayment_option', label: 'Pilihan co-payment (bayaran bersama)', kind: 'bool' },
    { key: 'copayment_pct', label: 'Kadar co-payment', kind: 'pct' },
    { key: 'pre_hosp_days', label: 'Rawatan sebelum masuk hospital', kind: 'days' },
    { key: 'post_hosp_days', label: 'Rawatan selepas keluar hospital', kind: 'days' },
    { key: 'cashless_admission', label: 'Kemasukan tanpa tunai', kind: 'bool' },
    { key: 'guaranteed_renewable', label: 'Boleh diperbaharui, dijamin dalam dokumen (guaranteed renewable)', kind: 'bool' },
    { key: 'renewable_up_to_age', label: 'Boleh diperbaharui hingga umur', kind: 'age' },
    { key: 'outpatient_cancer', label: 'Rawatan kanser pesakit luar', kind: 'bool' },
    { key: 'outpatient_dialysis', label: 'Dialisis pesakit luar', kind: 'bool' },
    { key: 'maternity_cover', label: 'Perlindungan bersalin', kind: 'bool' },
    { key: 'mental_health_cover', label: 'Perlindungan kesihatan mental', kind: 'bool' },
    { key: 'organ_transplant', label: 'Pemindahan organ', kind: 'bool' },
    { key: 'overseas_emergency', label: 'Kecemasan di luar negara', kind: 'bool' },
    { key: 'no_claims_booster', label: 'Bonus tanpa tuntutan', kind: 'bool' },
    { key: 'waiting_period_general_days', label: 'Tempoh menunggu (penyakit umum)', kind: 'days' },
    { key: 'waiting_period_specific_days', label: 'Tempoh menunggu (penyakit tertentu)', kind: 'days' },
  ],
  motor_specs: [
    { key: 'vehicle_type', label: 'Jenis kenderaan', kind: 'text' },
    { key: 'cover_types', label: 'Jenis perlindungan', kind: 'list' },
    { key: 'agreed_value_available', label: 'Nilai dipersetujui (agreed value)', kind: 'bool' },
    { key: 'ncd_max_pct', label: 'NCD tertinggi', kind: 'pct' },
    { key: 'compulsory_excess_rm', label: 'Excess (ekses) wajib', kind: 'rm' },
    { key: 'free_towing_km', label: 'Towing (tunda) percuma', kind: 'km' },
    { key: 'unlimited_towing', label: 'Towing tanpa had jarak', kind: 'bool' },
    { key: 'special_perils_flood', label: 'Special perils (banjir, tanah runtuh, ribut)', kind: 'bool' },
    { key: 'windscreen_cover', label: 'Windscreen cover (cermin depan)', kind: 'bool' },
    { key: 'ehailing_cover', label: 'Perlindungan e-hailing', kind: 'bool' },
    { key: 'all_drivers_cover', label: 'Semua pemandu dilindungi', kind: 'bool' },
    { key: 'ev_hybrid_cover', label: 'Perlindungan EV atau hibrid', kind: 'bool' },
    { key: 'key_care_cover', label: 'Ganti kunci', kind: 'bool' },
    { key: 'betterment_waiver', label: 'Caj betterment diketepikan (betterment waiver)', kind: 'bool' },
    { key: 'workshop_warranty_months', label: 'Jaminan bengkel', kind: 'months' },
  ],
  life_ci_investment_specs: [
    { key: 'product_structure', label: 'Struktur produk', kind: 'text' },
    { key: 'ci_conditions_count', label: 'Bilangan penyakit kritikal dilindungi', kind: 'num' },
    { key: 'covers_early_stage_ci', label: 'Penyakit kritikal peringkat awal', kind: 'bool' },
    { key: 'covers_intermediate_ci', label: 'Penyakit kritikal peringkat pertengahan', kind: 'bool' },
    { key: 'multi_claim_ci', label: 'Tuntutan penyakit kritikal berbilang kali', kind: 'bool' },
    { key: 'covers_juvenile_or_gender_ci', label: 'Penyakit kanak-kanak atau khusus jantina', kind: 'bool' },
    { key: 'tpd_covered', label: 'Hilang upaya kekal dan menyeluruh (TPD)', kind: 'bool' },
    { key: 'accidental_death_multiplier_pct', label: 'Gandaan bayaran kematian akibat kemalangan', kind: 'pct' },
    { key: 'maturity_age', label: 'Umur matang', kind: 'age' },
    { key: 'payment_terms', label: 'Tempoh bayaran', kind: 'list' },
    { key: 'has_cash_payout_or_dividend', label: 'Bayaran tunai atau dividen', kind: 'bool' },
    { key: 'no_medical_checkup_gio', label: 'Tanpa pemeriksaan perubatan (GIO)', kind: 'bool' },
    { key: 'epf_ilindung_eligible', label: 'Boleh dibeli melalui i-Lindung KWSP', kind: 'bool' },
  ],
  business_commercial_specs: [
    { key: 'business_line', label: 'Jenis perlindungan perniagaan', kind: 'text' },
    { key: 'target_business_size', label: 'Saiz perniagaan sasaran', kind: 'text' },
    { key: 'territorial_scope', label: 'Kawasan perlindungan', kind: 'text' },
    { key: 'max_limit_of_indemnity_rm', label: 'Had tanggung rugi (tertinggi)', kind: 'rm' },
    { key: 'has_60day_premium_warranty', label: 'Waranti premium 60 hari', kind: 'bool' },
    { key: 'property_fire_covered', label: 'Harta dan kebakaran', kind: 'bool' },
    { key: 'business_interruption_covered', label: 'Gangguan perniagaan', kind: 'bool' },
    { key: 'public_liability_covered', label: 'Liabiliti awam', kind: 'bool' },
    { key: 'product_liability_covered', label: 'Liabiliti produk', kind: 'bool' },
    { key: 'employers_liability_covered', label: 'Liabiliti majikan', kind: 'bool' },
    { key: 'professional_indemnity_covered', label: 'Indemniti profesional', kind: 'bool' },
    { key: 'directors_officers_covered', label: 'Liabiliti pengarah dan pegawai (D&O)', kind: 'bool' },
    { key: 'cyber_risk_covered', label: 'Risiko siber', kind: 'bool' },
    { key: 'marine_cargo_covered', label: 'Marin dan kargo', kind: 'bool' },
    { key: 'engineering_machinery_covered', label: 'Kejuruteraan dan jentera', kind: 'bool' },
    { key: 'employee_group_benefits_covered', label: 'Manfaat pekerja berkelompok', kind: 'bool' },
    { key: 'fidelity_crime_or_money_covered', label: 'Jaminan kesetiaan, jenayah atau wang', kind: 'bool' },
    { key: 'foreign_worker_scheme', label: 'Skim pekerja asing', kind: 'bool' },
  ],
  micro_specialty_specs: [
    { key: 'specialty_type', label: 'Jenis pelan', kind: 'text' },
    { key: 'is_perlindungan_tenang', label: 'Pelan Perlindungan Tenang', kind: 'bool' },
    { key: 'is_b40_or_govt_scheme', label: 'Skim B40 atau kerajaan', kind: 'bool' },
    { key: 'max_benefit_rm', label: 'Manfaat tertinggi', kind: 'rm' },
    { key: 'covers_accidental_death', label: 'Kematian akibat kemalangan', kind: 'bool' },
    { key: 'covers_hospital_cash', label: 'Elaun tunai hospital', kind: 'bool' },
    { key: 'covers_third_party_liability', label: 'Liabiliti pihak ketiga', kind: 'bool' },
    { key: 'covers_golf_or_pet_or_maid', label: 'Golf, haiwan peliharaan atau pembantu rumah', kind: 'bool' },
  ],
  travel_home_pa_specs: [
    { key: 'travel_trip_types', label: 'Jenis perjalanan', kind: 'list' },
    { key: 'travel_geo_scope', label: 'Kawasan perjalanan', kind: 'text' },
    { key: 'travel_medical_max_rm', label: 'Kos perubatan di luar negara (tertinggi)', kind: 'rm' },
    { key: 'travel_evacuation_unlimited', label: 'Pemindahan kecemasan tanpa had', kind: 'bool' },
    { key: 'travel_trip_cancellation', label: 'Pembatalan perjalanan', kind: 'bool' },
    { key: 'travel_flight_delay', label: 'Kelewatan penerbangan', kind: 'bool' },
    { key: 'travel_baggage_cover', label: 'Perlindungan bagasi', kind: 'bool' },
    { key: 'travel_adventurous_sports', label: 'Perlindungan sukan lasak', kind: 'bool' },
    { key: 'travel_covid19_cover', label: 'Perlindungan COVID-19', kind: 'bool' },
    { key: 'home_cover_types', label: 'Jenis perlindungan rumah', kind: 'list' },
    { key: 'home_flood_covered', label: 'Perlindungan banjir', kind: 'bool' },
    { key: 'home_burst_pipe_covered', label: 'Perlindungan paip pecah', kind: 'bool' },
    { key: 'home_theft_burglary_covered', label: 'Kecurian dan pecah rumah', kind: 'bool' },
    { key: 'home_alt_accommodation', label: 'Penginapan sementara', kind: 'bool' },
    { key: 'home_landlord_cover', label: 'Perlindungan tuan rumah (sewa)', kind: 'bool' },
    { key: 'pa_death_disablement_max_rm', label: 'Kematian atau hilang upaya akibat kemalangan (tertinggi)', kind: 'rm' },
    { key: 'pa_medical_reimbursement_max_rm', label: 'Bayaran balik kos perubatan (tertinggi)', kind: 'rm' },
    { key: 'pa_weekly_indemnity', label: 'Elaun mingguan', kind: 'bool' },
    { key: 'pa_snatch_theft_or_atm', label: 'Ragut atau rompakan ATM', kind: 'bool' },
    { key: 'pa_dengue_or_zika_cover', label: 'Perlindungan denggi atau Zika', kind: 'bool' },
    { key: 'pa_hospital_income_per_day_rm', label: 'Elaun hospital sehari', kind: 'rm' },
  ],
};

/** Print one spec value. Returns null when there is nothing to show (empty number, empty list, false boolean). */
export function specValue(value: unknown, kind: FieldKind): string | null {
  if (value == null || value === '' || (Array.isArray(value) && value.length === 0)) return null;
  // The kit writes 0 for "none found" in numeric fields; a zero is never printed as a figure.
  if (typeof value === 'number' && value <= 0) return null;
  switch (kind) {
    case 'bool': return value === true ? 'Ada' : null;
    case 'rm': return rm(value as number);
    case 'rmlist': return (value as number[]).filter((n) => n > 0).map((n) => rm(n)).join(', ') || null;
    case 'pct': return pct(value as number);
    case 'days': return `${value} hari`;
    case 'age': return `${value} tahun`;
    case 'km': return `${value} km`;
    case 'months': return `${value} bulan`;
    case 'list': return (value as string[]).join(', ');
    default: return String(value);
  }
}

/** The spec row of a product from its child table, with that table's field list. */
export function specFor(product: Pick<ProductDetail, 'product_id' | 'domain_spec_table'>): { table: string; fields: SpecField[]; row: Record<string, unknown> } | null {
  const table = product.domain_spec_table;
  const row = table === 'medical_health_specs' ? medicalSpec(product.product_id)
    : table === 'motor_specs' ? motorSpec(product.product_id)
      : table === 'life_ci_investment_specs' ? lifeCiSpec(product.product_id)
        : table === 'travel_home_pa_specs' ? travelHomePaSpec(product.product_id)
          : table === 'business_commercial_specs' ? businessSpec(product.product_id)
            : table === 'micro_specialty_specs' ? microSpecialtySpec(product.product_id)
              : undefined;
  return row ? { table, fields: SPEC_FIELDS[table], row: row as unknown as Record<string, unknown> } : null;
}

/** Filled spec rows as label/value pairs, in display order. Booleans appear only when found. */
export function specRows(product: Pick<ProductDetail, 'product_id' | 'domain_spec_table'>): { label: string; value: string; lang?: 'en' }[] {
  const spec = specFor(product);
  if (!spec) return [];
  return spec.fields.flatMap((field) => {
    const value = specValue(spec.row[field.key], field.kind);
    // Free text and lists come from the documents in English.
    return value ? [{ label: field.label, value, ...(field.kind === 'text' || field.kind === 'list' ? { lang: 'en' as const } : {}) }] : [];
  });
}

const umur = (years: number) => `${years} tahun`;

/** Up to `max` short facts for the summary sentence and page answer, most decisive first. */
export function faktaUtama(product: ProductDetail, max = 3): { label: string; value: string; role?: 'price' | 'term' }[] {
  const facts: { label: string; value: string; role?: 'price' | 'term' }[] = [];
  const spec = specFor(product);
  const row = spec?.row ?? {};
  const num = (key: string) => (typeof row[key] === 'number' ? (row[key] as number) : null);
  if (num('annual_limit_max_rm')) facts.push({ label: 'Had tahunan', value: `sehingga ${rm(num('annual_limit_max_rm'))}`, role: 'term' });
  else if (row.annual_limit_unlimited === true) facts.push({ label: 'Had tahunan', value: 'tanpa had', role: 'term' });
  if (num('hospital_cash_daily_rm')) facts.push({ label: 'Elaun tunai hospital', value: `${rm(num('hospital_cash_daily_rm'))} sehari`, role: 'term' });
  if (num('max_limit_of_indemnity_rm')) facts.push({ label: 'Had tanggung rugi', value: `sehingga ${rm(num('max_limit_of_indemnity_rm'))}`, role: 'term' });
  if (num('max_benefit_rm')) facts.push({ label: 'Manfaat tertinggi', value: `sehingga ${rm(num('max_benefit_rm'))}`, role: 'term' });
  if (num('room_and_board_max_rm')) {
    const lo = num('room_and_board_min_rm');
    const hi = num('room_and_board_max_rm')!;
    facts.push({ label: 'Bilik dan penginapan', value: lo && lo !== hi ? `${rm(lo)} hingga ${rm(hi)} sehari` : `${rm(hi)} sehari`, role: 'term' });
  }
  if (num('ci_conditions_count')) facts.push({ label: 'Bilangan penyakit kritikal yang dilindungi', value: `${num('ci_conditions_count')} penyakit` });
  if (num('travel_medical_max_rm')) facts.push({ label: 'Kos perubatan di luar negara', value: `sehingga ${rm(num('travel_medical_max_rm'))}`, role: 'term' });
  if (num('pa_death_disablement_max_rm')) facts.push({ label: 'Manfaat kematian atau hilang upaya akibat kemalangan', value: `sehingga ${rm(num('pa_death_disablement_max_rm'))}`, role: 'term' });
  if (num('ncd_max_pct')) facts.push({ label: 'NCD tertinggi', value: pct(num('ncd_max_pct')) });
  if (product.sum_assured_max_rm && !facts.some((f) => f.role === 'term')) facts.push({ label: 'Jumlah perlindungan', value: `sehingga ${rm(product.sum_assured_max_rm)}`, role: 'term' });
  // A minimum under one year is how the scrape stores "14 days" or "30 days" (0, 0.04, 0.08): too coarse to
  // turn back into days. The page's
  // "Butiran pelan" row shows the document's own wording.
  if (product.entry_age_min_years != null && product.entry_age_min_years >= 1 && product.entry_age_max_years != null) {
    facts.push({ label: 'Umur kemasukan', value: `${umur(product.entry_age_min_years)} hingga ${umur(product.entry_age_max_years)}` });
  }
  if (product.lhdn_tax_relief_max_rm > 0) facts.push({ label: 'Had kategori pelepasan cukai LHDN', value: `sehingga ${rm(product.lhdn_tax_relief_max_rm)}`, role: 'term' });
  return facts.slice(0, max);
}

/**
 * The page's opening summary: what the product is, who issues it, its main documented facts and where they come
 * from. Built only from the record, so every word is also elsewhere on the page. About 40 to 60 words.
 */
export function ringkasan(product: ProductDetail, insurer: DirInsurer, who?: string): string {
  const noun = KATA_NAMA[product.kategori] ?? 'pelan';
  const kind = product.insurance_type === 'Takaful' ? 'takaful' : 'konvensional';
  const rider = product.plan_type === 'Rider / Add-On' ? ', dijual sebagai rider' : '';
  // "had tahunan sehingga RM1,000,000", but "NCD tertinggi ialah 55%": a bare figure needs the copula.
  const facts = faktaUtama(product, 3).map((f) => `${f.label.toLowerCase().replace(/^ncd/, 'NCD').replace(/lhdn/, 'LHDN')} ${/^[0-9A-Z]/.test(f.value) ? 'ialah ' : ''}${f.value}`);
  const factSentence = facts.length ? ` Dokumennya menyatakan ${facts.join('; ')}.` : '';
  const docDate = tarikhDokumen(product.latest_document_date);
  const source = docDate ? ` Dokumen terkini yang kami temui bertarikh ${docDate}.` : '';
  // A legal name can end in a full stop ("AIA Bhd."): never print two.
  const legal = who ?? (rider ? insurer.company_legal_name : insurer.company_legal_name.replace(/\.$/, ''));
  return `${product.product_name} ialah ${noun} ${kind} daripada ${legal}${rider}.${factSentence}${source}`;
}

/**
 * Title for a product page, within 60 characters and never cut mid-word. The brand is the short name people
 * search for (brandOf: "Liberty", "Takaful Malaysia"); the entity type is added only when the same name exists
 * under another arm of the brand. Tries, in order: name (brand): tail with the site suffix, the same without the
 * suffix, name (brand) alone without the suffix, then the name cut at a word boundary with the brand kept whole.
 * The tail says "PDS" only when the product has a PDS among its documents.
 */
export function tajukProduk(
  product: Pick<ProductDetail, 'product_name' | 'nameClash' | 'insurance_type' | 'docs'>,
  insurer: Pick<DirInsurer, 'company_group'>,
): { title: string; siteSuffix: boolean } {
  // The insurer's group, not the product's: a few products carry a group spelling the entity list does not.
  const brand = brandOf(insurer).name;
  const name = product.product_name.trim();
  const clash = product.nameClash ? `, ${product.insurance_type === 'Takaful' ? 'takaful' : 'konvensional'}` : '';
  const named = name.toLowerCase().includes(brand.toLowerCase().split(' ')[0]);
  const base = `${named ? name : `${name} (${brand})`}${clash}`;
  const tails = product.docs.some((d) => d.kind === 'pds')
    ? ['PDS, manfaat dan had', 'PDS dan manfaat', 'PDS']
    : ['manfaat dan had', 'manfaat'];
  const MAX = 60;
  const ROOM = MAX - SITE_SUFFIX.length;
  const withSuffix = tails.map((t) => `${base}: ${t}`).find((t) => t.length <= ROOM);
  if (withSuffix) return { title: withSuffix, siteSuffix: true };
  const bare = [...tails.map((t) => `${base}: ${t}`), base].find((t) => t.length <= MAX);
  if (bare) return { title: bare, siteSuffix: false };
  const tail = ` (${brand})${clash}`;
  return { title: `${cutAtWord(name, MAX - tail.length)}${tail}`, siteSuffix: false };
}

export function deskripsiProduk(product: ProductDetail, insurer: DirInsurer): string {
  const fitted = descriptionBySentence(ringkasan(product, insurer));
  if (!fitted.endsWith('…')) return fitted;
  // The first sentence alone is too long (a long name and legal name): say it with the short brand instead.
  const brand = brandOf(insurer).name;
  const short = ringkasan(product, insurer, brand);
  const second = descriptionBySentence(short);
  if (!second.endsWith('…')) return second;
  // Still too long (a very long name): "<name> ialah rider takaful daripada <brand>." keeps every fact but the noun.
  const noun = KATA_NAMA[product.kategori] ?? 'pelan';
  const kind = product.insurance_type === 'Takaful' ? 'takaful' : 'konvensional';
  const rider = product.plan_type === 'Rider / Add-On';
  const first = `${product.product_name} ialah ${noun} ${kind} daripada ${brand}${rider ? ', dijual sebagai rider' : ''}.`;
  const rest = short.startsWith(first) ? short.slice(first.length) : '';
  return descriptionBySentence(`${product.product_name} ialah ${rider ? 'rider' : 'pelan'} ${kind} daripada ${brand}.${rest}`);
}

export interface KonteksRow {
  label: string; value: string; median: string; n: number;
  /** Field key in META.medians and DISTRIBUTIONS, and this product's raw figure (for the position strip). */
  key: string; raw: number;
}

/**
 * Where this product's figures sit against the category: its value beside the median of the products in the
 * same category that carry the figure (at least 10). States positions only; no ranking words.
 */
export function konteks(product: ProductDetail): KonteksRow[] {
  const medians = META.medians[product.kategori] ?? {};
  const spec = specFor(product);
  const rows: KonteksRow[] = [];
  const add = (key: string, label: string, value: unknown, kind: FieldKind) => {
    const m = medians[key];
    if (!m || typeof value !== 'number') return;
    rows.push({ label, value: specValue(value, kind)!, median: specValue(m.median, kind)!, n: m.n, key, raw: value });
  };
  if (spec) for (const f of spec.fields) if (['rm', 'pct', 'days', 'age', 'num'].includes(f.kind)) add(f.key, f.label, spec.row[f.key], f.kind);
  if (!rows.some((r) => /had tahunan|tertinggi/i.test(r.label))) add('sum_assured_max_rm', 'Jumlah perlindungan (tertinggi)', product.sum_assured_max_rm, 'rm');
  return rows.slice(0, 5);
}

export const labelKategori = (slug: string) => kategori(slug)?.label ?? slug;
export const premiumTeks = (row: Pick<ProductRow, 'premium' | 'premiumFreq'>) =>
  row.premium == null ? TIADA_DATA : `${rm(row.premium)}${row.premiumFreq && KEKERAPAN[row.premiumFreq] ? ` ${KEKERAPAN[row.premiumFreq]}` : ''}`;
