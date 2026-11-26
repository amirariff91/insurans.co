// Typed loaders for the directory (/direktori/). The data in src/data/direktori/ is written by
// scripts/direktori/import.mjs from the v7.0 dataset kit: one automated scrape of insurers' sites and PDFs.
// Pages read it only through this module.
import type {
  IlpFund, Insurer, LifeCiInvestmentSpec, MedicalHealthSpec, MotorSpec, PlanTier, Product, TravelHomePaSpec,
} from './types';
import insurersJson from '../../data/direktori/insurers.json';
import productsJson from '../../data/direktori/products.json';
import medicalJson from '../../data/direktori/medical.json';
import motorJson from '../../data/direktori/motor.json';
import lifeCiJson from '../../data/direktori/life-ci.json';
import travelHomePaJson from '../../data/direktori/travel-home-pa.json';
import fundsJson from '../../data/direktori/ilp-funds.json';
import tiersJson from '../../data/direktori/plan-tiers.json';
import metaJson from '../../data/direktori/meta.json';

export type DocKind = 'pds' | 'brochure' | 'wording' | 'other';

/** One official document of a product. `path` is the mirrored copy's path on the asset CDN, when there is one. */
export interface ProductDoc {
  kind: DocKind;
  url: string;
  path: string | null;
  lang: string | null;
  pages: number | null;
  date: string | null;
}

/** A BNM-licensed entity. The kit's fields plus the slugs the importer derives. */
export interface DirInsurer extends Omit<Insurer, 'base_url' | 'status'> {
  slug: string;
  /** `company` key in src/data/company-logos.json, or null when the site holds no logo for this brand. */
  logoKey: string | null;
  /** Slug of the editorial brand page (/companies/<slug>/), when one exists. */
  brandPage: string | null;
  website: string;
  scrape_status: string;
  bnm_regulatory_act: 'FSA 2013' | 'IFSA 2013';
  pidm_tips_member: boolean;
  country_code: string;
  /** Other brand names this entity sells under, most products first (e.g. Kurnia Insurans, AmAssurance). */
  sub_brands: string[];
  /** Products in this directory under this entity. Zero = directory-only (the scraper was blocked). */
  products_listed: number;
}

/** A row of a list page: the few fields every list, filter and search needs. */
export interface ProductRow {
  id: string;
  name: string;
  kategori: string;
  subcategory: string;
  insurer: string;
  group: string;
  takaful: boolean;
  planType: Product['plan_type'];
  segment: Product['segment'];
  buyOnline: boolean;
  taxRelief: 0 | 3000 | 4000;
  sumMax: number | null;
  premium: number | null;
  premiumFreq: string | null;
  epf: boolean;
  pt: boolean;
  docDate: string | null;
  tiers: number;
  /** The same name exists under another entity of the brand: titles add the entity. */
  nameClash: boolean;
  /** Passed the richness gate in the importer (see policy.ts). */
  indexable: boolean;
}

type DroppedDocFields =
  | 'pds_urls' | 'local_pds_paths' | 'brochure_urls' | 'local_brochure_paths' | 'policy_wording_urls'
  | 'local_policy_wording_paths' | 'other_doc_urls' | 'local_other_doc_paths' | 'company_logo_path';

/** The full record behind a product page. Text is cleaned by the importer; documents are joined to mirrors. */
export interface ProductDetail extends Omit<Product, DroppedDocFields> {
  kategori: string;
  insurer: string;
  docs: ProductDoc[];
  indexable: boolean;
  /** An editorial page on this site about the same plan (the main answer for it). */
  editorialUrl: string | null;
  /** The description is shared with other products (site boilerplate): do not show it. */
  genericDescription: boolean;
  nameClash: boolean;
  tiers: number;
  related: string[];
}

export interface DirFund extends IlpFund { insurer: string }
export interface DirTier extends Omit<PlanTier, 'source_pdf'> { source_url: string | null; source_path: string }

export interface Kategori {
  slug: string;
  /** The dataset's category name (English). */
  name: string;
  /** Malay label for headings and links. */
  label: string;
  table: 'medical_health_specs' | 'motor_specs' | 'life_ci_investment_specs' | 'travel_home_pa_specs' | null;
  count: number;
  indexable: number;
}

export const META = metaJson as unknown as {
  schemaVersion: string;
  generatedAt: string;
  /** ISO date most records were scraped on; shown beside every figure. */
  scrapedAt: string;
  counts: Record<string, number>;
  documents: number;
  categories: Kategori[];
  directoryOnly: string[];
  fundOperators: number;
  gate: { indexable: number; noindex: number; reasons: Record<string, number> };
  medians: Record<string, Record<string, { median: number; n: number }>>;
};

export const INSURERS = insurersJson as unknown as DirInsurer[];
export const PRODUCTS = productsJson as unknown as ProductRow[];
export const MEDICAL = medicalJson as unknown as MedicalHealthSpec[];
export const MOTOR = motorJson as unknown as MotorSpec[];
export const LIFE_CI = lifeCiJson as unknown as LifeCiInvestmentSpec[];
export const TRAVEL_HOME_PA = travelHomePaJson as unknown as TravelHomePaSpec[];
export const FUNDS = fundsJson as unknown as DirFund[];
export const TIERS = tiersJson as unknown as DirTier[];
export const KATEGORI = META.categories;

const detailFiles = import.meta.glob<{ default: ProductDetail[] }>('../../data/direktori/details/*.json', { eager: true });
/** Every product's full record (1,517). */
export const DETAILS: ProductDetail[] = Object.values(detailFiles).flatMap((file) => file.default);

const byId = <T extends { product_id: string }>(rows: T[]) => new Map(rows.map((row) => [row.product_id, row]));
const insurerBySlugMap = new Map(INSURERS.map((i) => [i.slug, i]));
const rowById = new Map(PRODUCTS.map((p) => [p.id, p]));
const detailById = byId(DETAILS);
const medicalById = byId(MEDICAL);
const motorById = byId(MOTOR);
const lifeCiById = byId(LIFE_CI);
const travelHomePaById = byId(TRAVEL_HOME_PA);
const kategoriBySlug = new Map(KATEGORI.map((k) => [k.slug, k]));

export const insurerBySlug = (slug: string) => insurerBySlugMap.get(slug);
export const productRow = (id: string) => rowById.get(id);
export const productDetail = (id: string) => detailById.get(id);
export const kategori = (slug: string) => kategoriBySlug.get(slug);
export const medicalSpec = (id: string) => medicalById.get(id);
export const motorSpec = (id: string) => motorById.get(id);
export const lifeCiSpec = (id: string) => lifeCiById.get(id);
export const travelHomePaSpec = (id: string) => travelHomePaById.get(id);
export const tiersFor = (id: string) => TIERS.filter((t) => t.product_id === id);
export const fundsFor = (insurerSlug: string) => FUNDS.filter((f) => f.insurer === insurerSlug);
export const productsIn = (kategoriSlug: string) => PRODUCTS.filter((p) => p.kategori === kategoriSlug);
export const productsOf = (insurerSlug: string) => PRODUCTS.filter((p) => p.insurer === insurerSlug);
export const isDirectoryOnly = (insurer: DirInsurer) => insurer.products_listed === 0;

/** Plans flagged as EPF i-Lindung (10) and Perlindungan Tenang (12) in the dataset. */
export const EPF_ILINDUNG = PRODUCTS.filter((p) => p.epf);
export const PERLINDUNGAN_TENANG = PRODUCTS.filter((p) => p.pt);

/** Site path of a product, list or insurer page. Always with the trailing slash. */
export const productPath = (p: { id: string; kategori: string } | { product_id: string; kategori: string }) =>
  `/direktori/${p.kategori}/${'id' in p ? p.id : p.product_id}/`;
export const kategoriPath = (slug: string) => `/direktori/${slug}/`;
export const insurerPath = (slug: string) => `/direktori/syarikat/${slug}/`;
