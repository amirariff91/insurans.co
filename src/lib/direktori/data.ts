// Typed loaders for the directory (/direktori/). The data in src/data/direktori/ is written by
// scripts/direktori/import.mjs from the v7.1 dataset kit: one automated scrape of insurers' sites and PDFs.
// Pages read it only through this module.
import type {
  BusinessCommercialSpec, IlpFund, Insurer, LifeCiInvestmentSpec, MedicalHealthSpec, MicroSpecialtySpec, MotorSpec,
  PlanTier, Product, TravelHomePaSpec,
} from './types';
import insurersJson from '../../data/direktori/insurers.json';
import productsJson from '../../data/direktori/products.json';
import medicalJson from '../../data/direktori/medical.json';
import motorJson from '../../data/direktori/motor.json';
import lifeCiJson from '../../data/direktori/life-ci.json';
import travelHomePaJson from '../../data/direktori/travel-home-pa.json';
import businessJson from '../../data/direktori/business.json';
import microSpecialtyJson from '../../data/direktori/micro-specialty.json';
import fundsJson from '../../data/direktori/ilp-funds.json';
import tiersJson from '../../data/direktori/plan-tiers.json';
import metaJson from '../../data/direktori/meta.json';
import distributionsJson from '../../data/direktori/distributions.json';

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
  /** Set when this page is kept out of the index because a richer sibling says nearly the same. */
  duplicateOf?: string;
}

export interface DirFund extends IlpFund { insurer: string }
export interface DirTier extends Omit<PlanTier, 'source_pdf'> { source_url: string | null; source_path: string }

export type SpecTable =
  | 'medical_health_specs' | 'motor_specs' | 'life_ci_investment_specs' | 'travel_home_pa_specs'
  | 'business_commercial_specs' | 'micro_specialty_specs';

export interface Kategori {
  slug: string;
  /** The dataset's category name (English). */
  name: string;
  /** Malay label for headings and links. */
  label: string;
  table: SpecTable;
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

/**
 * Per category slug and field key: the positive values of every product that states the field, sorted low to
 * high. Only where at least 10 products state it (the rule behind META.medians). Drawn as the position strip.
 */
export const DISTRIBUTIONS = distributionsJson as unknown as Record<string, Record<string, number[]>>;

export const INSURERS = insurersJson as unknown as DirInsurer[];
export const PRODUCTS = productsJson as unknown as ProductRow[];
export const MEDICAL = medicalJson as unknown as MedicalHealthSpec[];
export const MOTOR = motorJson as unknown as MotorSpec[];
export const LIFE_CI = lifeCiJson as unknown as LifeCiInvestmentSpec[];
export const TRAVEL_HOME_PA = travelHomePaJson as unknown as TravelHomePaSpec[];
export const BUSINESS = businessJson as unknown as BusinessCommercialSpec[];
export const MICRO_SPECIALTY = microSpecialtyJson as unknown as MicroSpecialtySpec[];
export const FUNDS = fundsJson as unknown as DirFund[];
export const TIERS = (tiersJson as unknown as DirTier[])
  .map((tier) => (tier.source_url && !tier.source_url.startsWith('https://') ? { ...tier, source_url: null } : tier));
export const KATEGORI = META.categories;

const detailFiles = import.meta.glob<{ default: ProductDetail[] }>('../../data/direktori/details/*.json', { eager: true });
/** Every product's full record (1,513). */
export const DETAILS: ProductDetail[] = Object.values(detailFiles).flatMap((file) => file.default);

const byId = <T extends { product_id: string }>(rows: T[]) => new Map(rows.map((row) => [row.product_id, row]));
const insurerBySlugMap = new Map(INSURERS.map((i) => [i.slug, i]));
const rowById = new Map(PRODUCTS.map((p) => [p.id, p]));
const detailById = byId(DETAILS);
const medicalById = byId(MEDICAL);
const motorById = byId(MOTOR);
const lifeCiById = byId(LIFE_CI);
const travelHomePaById = byId(TRAVEL_HOME_PA);
const businessById = byId(BUSINESS);
const microSpecialtyById = byId(MICRO_SPECIALTY);
const kategoriBySlug = new Map(KATEGORI.map((k) => [k.slug, k]));

export const insurerBySlug = (slug: string) => insurerBySlugMap.get(slug);
export const productRow = (id: string) => rowById.get(id);
export const productDetail = (id: string) => detailById.get(id);
export const kategori = (slug: string) => kategoriBySlug.get(slug);
export const medicalSpec = (id: string) => medicalById.get(id);
export const motorSpec = (id: string) => motorById.get(id);
export const lifeCiSpec = (id: string) => lifeCiById.get(id);
export const travelHomePaSpec = (id: string) => travelHomePaById.get(id);
export const businessSpec = (id: string) => businessById.get(id);
export const microSpecialtySpec = (id: string) => microSpecialtyById.get(id);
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

// --- Brand contact numbers (/direktori/talian/) ----------------------------------------------------------
// Unlike the rest of the directory, these numbers are checked by hand: each was read on the insurer's own
// website on `checkedOn`, and `sourceUrl` is the page that showed it. src/data/direktori/contacts.json is
// written by that check, not by the importer. A number that could not be confirmed is never shown as a number.

/** `bantuan` is a general assistance line that the insurer's page does not call a towing line. */
export type ContactRole = 'khidmat_pelanggan' | 'tuntutan' | 'tunda' | 'bantuan' | 'whatsapp';
export interface ContactNumber {
  role: ContactRole;
  number: string;
  hours: string | null;
  /** Entity slugs the number applies to; empty = the whole brand. */
  entities: string[];
  /** verified = seen on the insurer's site; corrected = seen there and different from the scrape. */
  status: 'verified' | 'corrected' | 'unverified';
  kit_value: string | null;
  sourceUrl: string | null;
  quote: string | null;
  /** Internal note from the check (English); not shown. */
  note: string | null;
  /** What the number is limited to, in Malay, shown under it ("Tuntutan perubatan sahaja."). */
  scope: string | null;
}
export interface ContactLink { url: string; status: 'ok' | 'moved' | 'broken' }
export interface BrandContacts {
  group: string;
  numbers: ContactNumber[];
  panelHospital: ContactLink | null;
  panelWorkshop: ContactLink | null;
}
interface ContactsFile { checkedOn: string; method: string; brands: BrandContacts[] }

const contactFiles = import.meta.glob<{ default: ContactsFile }>('../../data/direktori/contacts.json', { eager: true });
const contactsFile: ContactsFile | null = Object.values(contactFiles)[0]?.default ?? null;
/** ISO date the numbers were checked on, or null before the first check. */
export const CONTACTS_CHECKED: string | null = contactsFile?.checkedOn ?? null;

const BRAND_NAME: Record<string, string> = {
  'Liberty General Insurance': 'Liberty',
  'Berjaya Sompo Insurance': 'Berjaya Sompo',
  'Lonpac Insurance': 'Lonpac',
  'Syarikat Takaful Malaysia': 'Takaful Malaysia',
};
const slugify = (text: string) => text.toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export interface Brand {
  /** `company_group` in the dataset. */
  group: string;
  /** Short name people search for: "Etiqa", "Takaful Malaysia", "Liberty". */
  name: string;
  slug: string;
  entities: DirInsurer[];
  /** Other names the brand sells under (Kurnia Insurans, AmAssurance, Kaotim). */
  subBrands: string[];
  /** Numbers confirmed on the insurer's own site (verified or corrected), in display order. */
  verified: ContactNumber[];
  contacts: BrandContacts | null;
}

const ROLE_ORDER: ContactRole[] = ['tunda', 'bantuan', 'tuntutan', 'khidmat_pelanggan', 'whatsapp'];
// contacts.json is edited by hand and never passes through the importer, so its links are checked here:
// only an https URL can become a link.
const https = (url: string | null | undefined): url is string => typeof url === 'string' && url.startsWith('https://');
const safeLink = (link: ContactLink | null | undefined): ContactLink | null => (link && https(link.url) ? link : null);
/** The 33 brand groups, by name. */
export const BRANDS: Brand[] = [...new Set(INSURERS.map((i) => i.company_group))]
  .map((group) => {
    const entities = INSURERS.filter((i) => i.company_group === group);
    const name = BRAND_NAME[group] ?? group.replace(/ Malaysia$/, '');
    const raw = contactsFile?.brands.find((b) => b.group === group) ?? null;
    const contacts = raw ? { ...raw, panelHospital: safeLink(raw.panelHospital), panelWorkshop: safeLink(raw.panelWorkshop) } : null;
    const verified = (contacts?.numbers ?? [])
      .filter((n) => (n.status === 'verified' || n.status === 'corrected') && n.number && https(n.sourceUrl))
      .sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role));
    return { group, name, slug: slugify(name), entities, subBrands: [...new Set(entities.flatMap((e) => e.sub_brands))], verified, contacts };
  })
  .sort((a, b) => a.name.localeCompare(b.name, 'en'));

const brandByGroup = new Map(BRANDS.map((b) => [b.group, b]));
export const brandOf = (insurer: Pick<DirInsurer, 'company_group'>) => brandByGroup.get(insurer.company_group)!;
export const brandPath = (slug: string) => `/direktori/talian/${slug}/`;
/** Confirmed numbers that apply to one entity (its own, or the whole brand's). */
export const verifiedNumbersFor = (insurer: DirInsurer): ContactNumber[] =>
  brandOf(insurer).verified.filter((n) => n.entities.length === 0 || n.entities.includes(insurer.slug));

// --- Share cards (scripts/generate-og-direktori.mjs) ----------------------------------------------------
const kadFiles = import.meta.glob<{ default: Record<string, { image: string; alt: string }> }>('../../data/direktori/kad-kongsi.json', { eager: true });
const kadKongsiMap = Object.values(kadFiles)[0]?.default ?? {};
/** Base.astro props for a page's share card ("hub", "kategori/<slug>", "talian/<slug>"), or none (default image). */
export const kadKongsi = (key: string): { ogImage?: string; ogImageAlt?: string } => {
  const kad = kadKongsiMap[key];
  return kad ? { ogImage: kad.image, ogImageAlt: kad.alt } : {};
};
