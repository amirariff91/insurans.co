// Import the Malaysia Insurance & Takaful dataset kit (v7.1) into src/data/direktori/.
//
//   node scripts/direktori/import.mjs            read ./insurance-data, write src/data/direktori/*.json
//   node scripts/direktori/import.mjs --verify   check the written files against the expected counts (no kit needed)
//
// The kit (./insurance-data/, gitignored) is a single automated scrape of insurers' sites and PDFs. Nothing in it
// is executed. This script is the only place the raw data is read: it validates counts and keys, cleans text the
// scraper picked up from page chrome, and decides which product pages are rich enough to be indexed.
// No dependencies. Exits 1 on any failed assertion.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const KIT = join(ROOT, 'insurance-data', 'data', 'malaysia_insurance_products.json');
const OUT = join(ROOT, 'src', 'data', 'direktori');
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

/** The kit version this importer understands, and the record counts it must contain. */
export const KIT_VERSION = '7.1';
export const EXPECTED = {
  products: 1513,
  insurers: 48,
  medical_health_specs: 136,
  motor_specs: 121,
  life_ci_investment_specs: 502,
  travel_home_pa_specs: 268,
  business_commercial_specs: 465,
  micro_specialty_specs: 21,
  ilp_funds: 221,
  plan_tiers: 172,
};
/** Kit table -> file in src/data/direktori/. */
const SPEC_FILES = {
  medical_health_specs: 'medical.json',
  motor_specs: 'motor.json',
  life_ci_investment_specs: 'life-ci.json',
  travel_home_pa_specs: 'travel-home-pa.json',
  business_commercial_specs: 'business.json',
  micro_specialty_specs: 'micro-specialty.json',
};

/** Dataset category -> URL slug and Malay label. The slug is the first path segment under /direktori/. */
export const CATEGORIES = [
  { name: 'Medical & Health', slug: 'kad-perubatan', label: 'Perubatan dan kesihatan', table: 'medical_health_specs' },
  { name: 'Motor', slug: 'motor', label: 'Motor', table: 'motor_specs' },
  { name: 'Life', slug: 'hayat', label: 'Hayat', table: 'life_ci_investment_specs' },
  { name: 'Critical Illness', slug: 'penyakit-kritikal', label: 'Penyakit kritikal', table: 'life_ci_investment_specs' },
  { name: 'Savings & Investment', slug: 'simpanan-pelaburan', label: 'Simpanan dan pelaburan', table: 'life_ci_investment_specs' },
  { name: 'Personal Accident', slug: 'kemalangan-diri', label: 'Kemalangan diri', table: 'travel_home_pa_specs' },
  { name: 'Home & Property', slug: 'rumah', label: 'Rumah dan harta', table: 'travel_home_pa_specs' },
  { name: 'Travel', slug: 'perjalanan', label: 'Perjalanan', table: 'travel_home_pa_specs' },
  { name: 'Business & Commercial', slug: 'perniagaan', label: 'Perniagaan dan komersial', table: 'business_commercial_specs' },
  { name: 'Microinsurance / Perlindungan Tenang', slug: 'mikro', label: 'Insurans mikro', table: 'micro_specialty_specs' },
  { name: 'Specialty & Lifestyle', slug: 'gaya-hidup', label: 'Khusus dan gaya hidup', table: 'micro_specialty_specs' },
];
/** Static routes that live beside the category folders; a category slug must never equal one. */
const RESERVED = ['epf-i-lindung', 'perlindungan-tenang', 'dana-ilp', 'syarikat', 'cari.json'];

/** Dataset brand group -> slug of the editorial brand page in src/data/companies.json (/companies/<slug>/). */
const BRAND_PAGE = {
  'Etiqa Malaysia': 'etiqa',
  'Allianz Malaysia': 'allianz',
  'Tokio Marine Malaysia': 'tokio-marine',
  'AIA Malaysia': 'aia',
  'Great Eastern Life Malaysia': 'great-eastern',
  'Great Eastern General Malaysia': 'great-eastern',
  'Great Eastern Takaful': 'great-eastern',
  'Zurich Malaysia': 'zurich',
  'Prudential Malaysia': 'prudential',
  'Syarikat Takaful Malaysia': 'takaful-malaysia',
  'Berjaya Sompo Insurance': 'berjaya-sompo',
  'MSIG Malaysia': 'msig',
  'RHB Insurance': 'rhi',
  'Lonpac Insurance': 'lonpac',
};

/** Dataset brand group -> `company` key of a record in src/data/company-logos.json. */
const LOGO_KEY = {
  'AIA Malaysia': 'aia',
  'AIG Malaysia': 'aig',
  'Allianz Malaysia': 'allianz',
  'AmMetLife Malaysia': 'ammetlife',
  'AmMetLife Takaful': 'ammetlife-takaful',
  'Berjaya Sompo Insurance': 'berjaya-sompo',
  'Chubb Malaysia': 'chubb',
  'Etiqa Malaysia': 'etiqa',
  'FWD Malaysia': 'fwd',
  'Generali Malaysia': 'generali',
  'Great Eastern Life Malaysia': 'great-eastern',
  'Great Eastern General Malaysia': 'great-eastern',
  'Great Eastern Takaful': 'great-eastern',
  'Hong Leong Assurance': 'hong-leong-assurance',
  'Hong Leong MSIG Takaful': 'hong-leong-msig-takaful',
  'Liberty General Insurance': 'liberty',
  'Lonpac Insurance': 'lonpac',
  'Manulife Malaysia': 'manulife',
  'MCIS Life': 'mcis-life',
  'MSIG Malaysia': 'msig',
  'Pacific & Orient Insurance': 'pacific-orient',
  'The Pacific Insurance': 'pacific-insurance',
  'Progressive Insurance': 'progressive',
  'Prudential Malaysia': 'prudential',
  'Prudential BSN Takaful': 'prudential-bsn-takaful',
  'QBE Malaysia': null,
  'RHB Insurance': 'rhb',
  'Sun Life Malaysia': 'sun-life',
  'Syarikat Takaful Malaysia': 'takaful-malaysia',
  'Takaful IKHLAS': 'takaful-ikhlas',
  'Tokio Marine Malaysia': 'tokio-marine',
  'Tune Protect Malaysia': 'tune-protect',
  'Zurich Malaysia': 'zurich',
};

const failures = [];
const assert = (ok, message) => { if (!ok) failures.push(message); };
const finish = () => {
  if (failures.length) {
    console.error(`FAILED (${failures.length}):\n- ${failures.slice(0, 40).join('\n- ')}`);
    process.exit(1);
  }
};

const slugify = (text) => text
  .normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** "AIA PUBLIC Takaful Bhd." -> "aia-public-takaful". */
const insurerSlug = (legalName) => slugify(
  legalName.replace(/\((Malaysia)\)/gi, ' ').replace(/\b(Berhad|Bhd\.?|Company|Co\.)(?=\s|$)/gi, ' '),
);

/** Text hygiene shared by every string that reaches a page (site check 4: no doubled full stops, no braces). */
/** Placeholder text left on an insurer's own page ("Lorem ipsum dolor sit amet"): the whole value is dropped. */
const PLACEHOLDER = /lorem\s+ipsum/i;
const clean = (value) => PLACEHOLDER.test(String(value ?? '')) ? '' : String(value ?? '')
  // Scraped text is plain text: markup is removed, so no tag from the dataset can reach a page or JSON-LD.
  .replace(/<\/?[a-z][^>]*>/gi, ' ')
  .replace(/[{}]/g, '')
  .replace(/\.{2,}/g, '.')
  .replace(/\s+/g, ' ')
  .trim();
const isEmpty = (v) => v == null || v === '' || (Array.isArray(v) && v.length === 0);
const median = (numbers) => {
  const sorted = numbers.filter((n) => typeof n === 'number').sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
const filled = (v) => v === true || typeof v === 'number' || (typeof v === 'string' && v !== '') || (Array.isArray(v) && v.length > 0);

function verify() {
  const need = (file) => {
    const path = join(OUT, file);
    assert(existsSync(path), `missing ${file}`);
    return existsSync(path) ? readJson(path) : [];
  };
  const meta = need('meta.json');
  const counts = {
    products: need('products.json').length,
    insurers: need('insurers.json').length,
    ...Object.fromEntries(Object.entries(SPEC_FILES).map(([table, file]) => [table, need(file).length])),
    ilp_funds: need('ilp-funds.json').length,
    plan_tiers: need('plan-tiers.json').length,
  };
  // contacts.json is hand-checked phone data that this script does not write; losing it silently turns every
  // brand contact page into "no confirmed number", so its absence is an error here.
  assert(existsSync(join(OUT, 'contacts.json')), 'missing contacts.json (hand-checked brand phone numbers)');
  assert(meta.schemaVersion === KIT_VERSION, `data was imported from kit ${meta.schemaVersion}, expected ${KIT_VERSION}`);
  const detailDir = join(OUT, 'details');
  const details = existsSync(detailDir)
    ? readdirSync(detailDir).reduce((n, f) => n + readJson(join(detailDir, f)).length, 0)
    : 0;
  console.log('Record counts in src/data/direktori/ (expected in brackets):');
  for (const [key, expected] of Object.entries(EXPECTED)) {
    console.log(`  ${key.padEnd(26)} ${String(counts[key]).padStart(5)}  (${expected})  ${counts[key] === expected ? 'OK' : 'MISMATCH'}`);
    assert(counts[key] === expected, `${key}: ${counts[key]} != ${expected}`);
  }
  console.log(`  ${'product detail records'.padEnd(26)} ${String(details).padStart(5)}  (${EXPECTED.products})  ${details === EXPECTED.products ? 'OK' : 'MISMATCH'}`);
  assert(details === EXPECTED.products, `details: ${details} != ${EXPECTED.products}`);
  if (meta.gate) {
    console.log(`Index policy: ${meta.gate.indexable} of ${counts.products} product pages indexable, ${meta.gate.noindex} noindex, follow`);
    for (const c of meta.categories) console.log(`  ${c.slug.padEnd(20)} ${String(c.indexable).padStart(4)} of ${String(c.count).padStart(4)}`);
    console.log(`  reasons for noindex (a product can have several): ${JSON.stringify(meta.gate.reasons)}`);
  }
  console.log(`Dataset generated ${meta.generatedAt}; scraped ${meta.scrapedAt}; directory-only insurers: ${meta.directoryOnly?.length}`);
  finish();
  console.log('verify: PASS');
}

function run() {
  assert(existsSync(KIT), `kit not found at ${KIT} (unzip insurans_co_data_kit_v7.0.zip into ./insurance-data/)`);
  finish();
  const kit = readJson(KIT);
  assert(kit.metadata?.schema_version === KIT_VERSION, `kit is version ${kit.metadata?.schema_version}; this importer expects ${KIT_VERSION}`);
  for (const [key, expected] of Object.entries(EXPECTED)) {
    assert(Array.isArray(kit[key]) && kit[key].length === expected, `kit ${key}: ${kit[key]?.length} != ${expected}`);
  }
  finish();

  const categoryByName = new Map(CATEGORIES.map((c) => [c.name, c]));
  for (const c of CATEGORIES) assert(!RESERVED.includes(c.slug), `category slug ${c.slug} is reserved`);

  // --- Insurers -----------------------------------------------------------------------------------------------
  const logos = readJson(join(ROOT, 'src', 'data', 'company-logos.json')).records;
  const brandPages = new Set(readJson(join(ROOT, 'src', 'data', 'companies.json')).map((c) => c.slug));
  const insurerSlugs = new Map();
  const insurers = kit.insurers.map((raw) => {
    const slug = insurerSlug(raw.company_legal_name);
    assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug), `insurer slug not URL-safe: ${slug}`);
    assert(!insurerSlugs.has(slug), `duplicate insurer slug: ${slug}`);
    insurerSlugs.set(slug, raw.company_legal_name);
    assert(raw.company_group in LOGO_KEY, `no logo mapping for group "${raw.company_group}"`);
    const logoKey = LOGO_KEY[raw.company_group] ?? null;
    if (logoKey) {
      const record = logos.find((r) => r.company === logoKey);
      assert(record, `company-logos.json has no record "${logoKey}" (${raw.company_group})`);
      if (record?.path) assert(existsSync(join(ROOT, 'public', record.path)), `logo file missing: ${record.path}`);
    }
    const brandPage = BRAND_PAGE[raw.company_group] ?? null;
    if (brandPage) assert(brandPages.has(brandPage), `companies.json has no slug "${brandPage}"`);
    const out = { slug, logoKey, brandPage };
    for (const [key, value] of Object.entries(raw)) {
      if (key === 'company_logo_path' || key === 'company_logo_url') continue;
      out[key] = typeof value === 'string' ? clean(value) : value;
    }
    for (const key of ['website', 'claims_portal_url', 'panel_hospital_url', 'panel_workshop_url', 'fund_prices_url']) {
      assert(!out[key] || out[key].startsWith('https://'), `insurer ${slug}.${key} is not https`);
    }
    return out;
  });
  const slugByLegal = new Map(insurers.map((i) => [i.company_legal_name, i.slug]));

  // --- Documents: local path -> official source URL and metadata --------------------------------------------
  for (const d of kit.documents) assert(!d.source_url || d.source_url.startsWith('https://'), `document ${d.doc_id}: source_url is not https`);
  const docByPath = new Map(kit.documents.map((d) => [d.rel_path, d]));
  const docBySource = new Map();
  for (const d of kit.documents) if (d.source_url && !docBySource.has(d.source_url)) docBySource.set(d.source_url, d);

  // --- Boilerplate: a "benefit" line repeated across one brand's products is page chrome, not a benefit -----
  const lineKey = (group, line) => `${group}|${clean(line).toLowerCase()}`;
  const benefitUse = new Map();
  for (const p of kit.products) {
    for (const line of new Set(p.key_benefits.map((b) => lineKey(p.company_group, b)))) {
      benefitUse.set(line, (benefitUse.get(line) ?? 0) + 1);
    }
  }
  const CHROME = /^(terms\b|chat with|please enter|manage your|submit\b|log ?in\b|find (an?|us)\b|contact us|download\b|learn more|read more|click here|faq\b)|\.(webp|png|jpe?g|svg|pdf)$/i;
  const cleanBenefits = (p) => {
    const exclusionStarts = p.major_exclusions.map((e) => clean(e).toLowerCase().slice(0, 28));
    const seen = new Set();
    return p.key_benefits.map(clean).filter((line) => {
      const lower = line.toLowerCase();
      if (seen.has(lower)) return false;
      seen.add(lower);
      if (!line || line.split(' ').length < 3 || CHROME.test(line)) return false;
      if ((benefitUse.get(lineKey(p.company_group, line)) ?? 0) >= 4) return false;
      // The scraper sometimes files an exclusion under benefits; a line that also opens an exclusion is dropped.
      if (exclusionStarts.some((start) => start.length >= 12 && lower.startsWith(start))) return false;
      // Duty-of-disclosure and claim-procedure sentences are not benefits.
      if (/^(you must|you should|you are required|please\b|note:|important)/i.test(line)) return false;
      return true;
    });
  };

  const brandNames = new Map();
  for (const p of kit.products) {
    const key = `${p.product_name}|${p.company_group}`.toLowerCase();
    brandNames.set(key, (brandNames.get(key) ?? 0) + 1);
  }
  const nameClashOf = (p) => (brandNames.get(`${p.product_name}|${p.company_group}`.toLowerCase()) ?? 0) > 1;
  // A page heading, FAQ question or slogan taken for the product name ("What is Motor Saver?", "Trusted by
  // Malaysian drivers for their car insurance", "Prime Protection for Your Golden Years", "Car Insurance Coverage").
  // "You" and "your" mark a slogan only in a long name: "PRUWith You Plus" and "SMARTPROTECT You" are products.
  const HEADING_NAME = {
    test: (name) => /^\d+\s*\.\s|\?\s*$|^(what|how|why|who|ensuring|finance your|trusted by|get\s|protect your|prime protection)\b| is a simple way |\bcoverage$|–.*\b(with|a growing)\b/i.test(name)
      || (name.split(/\s+/).length >= 5 && /\b(your|you|our|yourself)\b/i.test(name)),
  };
  const descriptionUse = new Map();
  for (const p of kit.products) descriptionUse.set(p.short_description, (descriptionUse.get(p.short_description) ?? 0) + 1);

  // --- Spec tables --------------------------------------------------------------------------------------------
  const productIds = new Set(kit.products.map((p) => p.product_id));
  const specTables = Object.keys(SPEC_FILES);
  const specOf = new Map();
  // Fields that classify the product rather than describe its cover: always filled, so they do not count as specs.
  const IDENTITY = new Set([
    'product_id', 'company_group', 'product_name', 'insurance_type', 'category', 'plan_tier_count', 'vehicle_type',
    'product_structure', 'business_line', 'target_business_size', 'territorial_scope', 'specialty_type',
    'is_perlindungan_tenang', 'is_b40_or_govt_scheme',
  ]);
  // How many document-backed spec values a page needs. The four deep tables have 13 to 27 fields; the business
  // and micro tables are mostly one cover flag per product, so two found values is already a full record.
  const MIN_SPECS = { business_commercial_specs: 2, micro_specialty_specs: 2 };
  for (const table of specTables) {
    for (const row of kit[table]) {
      assert(productIds.has(row.product_id), `${table}: orphan ${row.product_id}`);
      assert(!specOf.has(row.product_id), `${row.product_id} has two spec rows`);
      const owner = kit.products.find((p) => p.product_id === row.product_id);
      assert(owner?.domain_spec_table === table, `${row.product_id}: spec row in ${table}, product says ${owner?.domain_spec_table}`);
      assert(categoryByName.get(owner?.category)?.table === table, `${row.product_id}: ${table} does not belong to category "${owner?.category}"`);
      const filledCount = Object.entries(row).filter(([k, v]) => !IDENTITY.has(k) && filled(v)).length;
      specOf.set(row.product_id, { table, row, filledCount });
    }
  }
  const tiersOf = new Map();
  for (const tier of kit.plan_tiers) {
    assert(productIds.has(tier.product_id), `plan_tiers: orphan ${tier.product_id}`);
    tiersOf.set(tier.product_id, (tiersOf.get(tier.product_id) ?? 0) + 1);
  }
  for (const fund of kit.ilp_funds) {
    assert(slugByLegal.has(fund.company_legal_name), `ilp_funds: unknown insurer ${fund.company_legal_name}`);
    for (const key of ['fact_sheet_url', 'source_url']) assert(!fund[key] || fund[key].startsWith('https://'), `fund ${fund.fund_id}.${key} is not https`);
  }

  // --- Editorial twins: a plan that already has a page on the site ------------------------------------------
  // A product matches an editorial plan page when the brand is the same and the product name is the plan name,
  // give or take generic words ("Insurance", "Takaful", "Plan"). "Critical Care Takaful Plus" is not
  // "Critical Care Takaful": a different plan keeps its own page. Editorial plan names can hold two names
  // ("TripCare 360 Insurance / Takaful", "Travel SafeGuard / TravelRight Plus"); each side is tried.
  const GENERIC = new Set(['insurance', 'insurans', 'takaful', 'plan', 'pelan', 'the', 'family', 'medical', 'i', 'and']);
  const words = (text) => String(text).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim().split(' ')
    .map((w) => (w.length > 4 ? w.replace(/s$/, '') : w)).filter(Boolean);
  const core = (text) => words(text).filter((w) => !GENERIC.has(w));
  const brandWord = (text) => words(text).find((w) => !['syarikat', 'the'].includes(w)) ?? '';
  const editorial = [];
  for (const [file, base] of [
    ['medical-cards', '/medical-cards/'], ['critical-illness', '/critical-illness/'], ['travel-insurance', '/travel-insurance/'],
    ['home-insurance', '/home-insurance/'], ['motorcycle-insurance', '/motorcycle-insurance/'], ['personal-accident', '/personal-accident/'],
  ]) {
    for (const r of readJson(join(ROOT, 'src', 'data', `${file}.json`)).records) {
      const names = [r.planName, ...String(r.planName).split(/\s+\/\s+/)];
      // An editorial page is about the takaful plan, the insurance plan, or (two names joined by a slash) both.
      const both = /\s\/\s/.test(String(r.planName));
      const takaful = r.type === 'takaful' || /takaful/i.test(`${r.planName} ${r.insurer}`);
      for (const name of new Set(names)) editorial.push({ url: `${base}${r.slug}/`, core: core(name), brand: brandWord(r.insurer), both, takaful });
    }
  }
  // Pairs the rule cannot see: a different product name for the same plan.
  const EDITORIAL_OVERRIDE = {
    'aia-a-plus-health360': '/medical-cards/aia-a-plus-health-360/',
    // "Etiqa Critical Care Takaful Plus": the site has pages for "Critical Care Plus" (insurance) and "Critical
    // Care Takaful". Which one this is cannot be told from the names, so it gets no link and stays out of the index.
    'etiqa-family-takaful-etiqa-critical-care-takaful-plus': null,
  };
  const editorialFor = (p) => {
    if (p.product_id in EDITORIAL_OVERRIDE) return EDITORIAL_OVERRIDE[p.product_id];
    const name = core(p.product_name);
    const group = words(p.company_group);
    const isTakaful = p.insurance_type === 'Takaful';
    const hit = editorial.find((e) => e.core.length > 0 && e.core.join(' ').length >= 5 && group.includes(e.brand)
      && (e.both || e.takaful === isTakaful)
      && e.core.length === name.length && e.core.every((w, k) => w === name[k]));
    return hit?.url ?? null;
  };

  // --- Products -----------------------------------------------------------------------------------------------
  const AGGREGATOR = /bjak\.my|policystreet|fincrew/i;
  const titles = new Map();
  const reasons = {};
  const list = [];
  const detailsByInsurer = new Map();
  let docsJoined = 0;
  let docsTotal = 0;

  for (const raw of kit.products) {
    const id = raw.product_id;
    assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id), `product_id not URL-safe: ${id}`);
    const category = categoryByName.get(raw.category);
    assert(category, `unknown category "${raw.category}" (${id})`);
    const insurer = slugByLegal.get(raw.company_legal_name);
    assert(insurer, `unknown insurer "${raw.company_legal_name}" (${id})`);
    if (!category || !insurer) continue;

    // Documents: one entry per official URL, with the mirrored copy's path when the catalogue has it.
    const docs = [];
    const kinds = [['pds', 'pds_urls', 'local_pds_paths'], ['brochure', 'brochure_urls', 'local_brochure_paths'], ['wording', 'policy_wording_urls', 'local_policy_wording_paths'], ['other', 'other_doc_urls', 'local_other_doc_paths']];
    for (const [kind, urlKey, pathKey] of kinds) {
      const paths = new Set(raw[pathKey]);
      for (const url of raw[urlKey]) {
        assert(url.startsWith('https://'), `${id}: ${urlKey} not https: ${url}`);
        assert(!AGGREGATOR.test(url), `${id}: aggregator link ${url}`);
        const record = docBySource.get(url);
        const path = record && paths.has(record.rel_path) ? record.rel_path : null;
        docsTotal += 1;
        if (path) docsJoined += 1;
        docs.push({
          kind, url, path,
          lang: record?.language || null,
          pages: record?.page_count || null,
          date: record?.document_date || null,
        });
      }
      for (const path of raw[pathKey]) assert(docByPath.has(path), `${id}: ${pathKey} not in catalogue: ${path}`);
    }
    for (const key of ['product_url', 'buy_online_url', 'product_image_url']) {
      assert(!raw[key] || raw[key].startsWith('https://'), `${id}.${key} is not https`);
      assert(!AGGREGATOR.test(raw[key] ?? ''), `${id}.${key} is an aggregator link`);
    }

    const benefits = cleanBenefits(raw);
    const exclusions = [...new Set(raw.major_exclusions.map(clean))].filter((line) => line && line.split(' ').length >= 2);
    const genericDescription = (descriptionUse.get(raw.short_description) ?? 0) > 1;
    const spec = specOf.get(id);
    const editorialUrl = editorialFor(raw);

    // Index policy input. A page is indexable only when it has enough of its own, document-backed content.
    const why = [];
    if (editorialUrl || raw.product_id in EDITORIAL_OVERRIDE) why.push('editorial page exists');
    if (raw.plan_type === 'Rider / Add-On') why.push('rider');
    if (!spec) why.push('no spec table');
    else if (spec.filledCount < (MIN_SPECS[spec.table] ?? 4)) why.push('sparse specs');
    if (!raw.pds_parsed || isEmpty(raw.pds_product_summary)) why.push('no PDS summary');
    if (benefits.length < 3) why.push('few benefits');
    if (exclusions.length < 2) why.push('few exclusions');
    if (docs.length === 0) why.push('no documents');
    if (genericDescription) why.push('shared description');
    if (nameClashOf(raw) || /^(show me|view all|our products|comprehensive insurance and takaful service)/i.test(raw.product_name)) why.push('name not unique');
    // The scraper sometimes took a page heading or FAQ question for the product name.
    if (HEADING_NAME.test(raw.product_name)) why.push('name is a heading');
    const indexable = why.length === 0;
    for (const reason of why) reasons[reason] = (reasons[reason] ?? 0) + 1;

    const titleKey = `${raw.product_name}|${raw.company_legal_name}`.toLowerCase();
    titles.set(titleKey, (titles.get(titleKey) ?? 0) + 1);
    // The same name under two entities of one brand (e.g. a conventional and a takaful arm), or a scraped hub
    // page ("Show me Zurich Insurance products"): the page title then names the entity, and it is not indexed.
    const nameClash = nameClashOf(raw);

    const detail = { ...raw };
    for (const key of ['pds_urls', 'local_pds_paths', 'brochure_urls', 'local_brochure_paths', 'policy_wording_urls', 'local_policy_wording_paths', 'other_doc_urls', 'local_other_doc_paths', 'company_logo_path']) delete detail[key];
    for (const [key, value] of Object.entries(detail)) if (typeof value === 'string') detail[key] = clean(value);
    detail.key_benefits = benefits;
    detail.major_exclusions = exclusions;
    detail.key_risks_covered = raw.key_risks_covered.map(clean);
    detail.shariah_concepts = raw.shariah_concepts.map(clean);
    detail.document_languages = raw.document_languages.map(clean);
    Object.assign(detail, { kategori: category.slug, insurer, docs, indexable, editorialUrl, genericDescription, nameClash, tiers: tiersOf.get(id) ?? 0 });
    if (!detailsByInsurer.has(insurer)) detailsByInsurer.set(insurer, []);
    detailsByInsurer.get(insurer).push(detail);

    list.push({
      id,
      name: detail.product_name,
      kategori: category.slug,
      subcategory: detail.subcategory,
      insurer,
      group: detail.company_group,
      takaful: raw.insurance_type === 'Takaful',
      planType: raw.plan_type,
      segment: raw.segment,
      buyOnline: raw.buy_online_available && Boolean(raw.buy_online_url),
      taxRelief: raw.lhdn_tax_relief_max_rm,
      sumMax: raw.sum_assured_max_rm,
      premium: raw.indicative_premium_rm,
      premiumFreq: raw.indicative_premium_frequency,
      epf: raw.epf_ilindung_eligible,
      pt: raw.perlindungan_tenang,
      docDate: raw.latest_document_date || null,
      tiers: tiersOf.get(id) ?? 0,
      nameClash,
      indexable,
    });
  }
  assert(new Set(list.map((p) => p.id)).size === list.length, 'duplicate product_id');

  // Near-duplicate siblings: an insurer often files two variants of one plan (comprehensive and third party; the
  // insurance and the takaful version) with almost the same documents. Of two passing products of one brand and
  // category whose own text overlaps by half or more (5-word shingles), only the richer record is indexed.
  const allDetails = [...detailsByInsurer.values()].flat();
  const shingles = (d) => {
    const w = [d.pds_product_summary, ...d.key_benefits, ...d.major_exclusions, d.fees_and_charges, d.cancellation_terms]
      .join(' ').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
    const out = new Set();
    for (let k = 0; k + 5 <= w.length; k += 1) out.add(w.slice(k, k + 5).join(' '));
    return out;
  };
  const similarity = (a, b) => {
    if (!a.size || !b.size) return 0;
    let shared = 0;
    for (const x of a) if (b.has(x)) shared += 1;
    return shared / (a.size + b.size - shared);
  };
  const richness = (d) => d.data_quality_score * 1000 + d.docs.length * 10 + d.key_benefits.length;
  const groups = new Map();
  for (const d of allDetails.filter((x) => x.indexable)) {
    const key = `${d.company_group}|${d.kategori}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ d, s: shingles(d) });
  }
  let duplicates = 0;
  for (const members of groups.values()) {
    members.sort((a, b) => richness(b.d) - richness(a.d) || a.d.product_id.localeCompare(b.d.product_id));
    const kept = [];
    for (const m of members) {
      const twin = kept.find((k) => similarity(k.s, m.s) >= 0.5);
      if (!twin) { kept.push(m); continue; }
      m.d.indexable = false;
      m.d.duplicateOf = twin.d.product_id;
      list.find((p) => p.id === m.d.product_id).indexable = false;
      reasons['near-duplicate of a sibling'] = (reasons['near-duplicate of a sibling'] ?? 0) + 1;
      duplicates += 1;
    }
  }
  for (const [key, n] of titles) assert(n === 1, `duplicate product name within one legal entity: ${key}`);
  finish();

  // Related products: same category, same brand first, then the same subcategory elsewhere; indexable first.
  const related = (p) => list
    .filter((q) => q.id !== p.id && q.kategori === p.kategori)
    .map((q) => ({ q, score: (q.group === p.group ? 4 : 0) + (q.subcategory === p.subcategory ? 2 : 0) + (q.indexable ? 1 : 0) }))
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score || a.q.name.localeCompare(b.q.name))
    .slice(0, 5)
    .map((x) => x.q.id);
  const listById = new Map(list.map((p) => [p.id, p]));
  for (const records of detailsByInsurer.values()) for (const d of records) d.related = related(listById.get(d.product_id));

  // Category medians, for the "context" block on product pages. Only where at least 10 products carry the value.
  // Zero is the kit's "none found" for numeric fields, so it is not a value to take a median of.
  const numeric = (rows, key) => rows.map((r) => r[key]).filter((v) => typeof v === 'number' && v > 0);
  const medianOf = (rows, key) => { const values = numeric(rows, key); return values.length >= 10 ? { median: median(values), n: values.length } : null; };
  const productsIn = (slug) => kit.products.filter((p) => categoryByName.get(p.category).slug === slug);
  const specsIn = (table, slug) => kit[table].filter((r) => listById.get(r.product_id).kategori === slug);
  const medians = {};
  // The same values, sorted low to high, for the position strip on product pages (same rule: at least 10).
  const distributions = {};
  const sortedOf = (rows, key) => { const values = numeric(rows, key); return values.length >= 10 ? values.sort((a, b) => a - b) : null; };
  for (const c of CATEGORIES) {
    const d = { sum_assured_max_rm: sortedOf(productsIn(c.slug), 'sum_assured_max_rm') };
    const m = { sum_assured_max_rm: medianOf(productsIn(c.slug), 'sum_assured_max_rm'), indicative_premium_rm: null };
    if (c.table) {
      const rows = specsIn(c.table, c.slug);
      const keys = Object.keys(rows[0] ?? {}).filter((k) => rows.some((r) => typeof r[k] === 'number'));
      for (const key of keys) { m[key] = medianOf(rows, key); d[key] = sortedOf(rows, key); }
    }
    medians[c.slug] = Object.fromEntries(Object.entries(m).filter(([, v]) => v));
    distributions[c.slug] = Object.fromEntries(Object.entries(d).filter(([, v]) => v));
  }

  // --- Write --------------------------------------------------------------------------------------------------
  // Clear only what this script writes. contacts.json in the same folder is hand-checked phone data
  // (see src/lib/direktori/data.ts, "Brand contact numbers") and must survive a re-import.
  rmSync(join(OUT, 'details'), { recursive: true, force: true });
  mkdirSync(join(OUT, 'details'), { recursive: true });
  const write = (file, data) => writeFileSync(join(OUT, file), `${JSON.stringify(data, null, 1)}\n`);
  const cleanRows = (rows) => rows.map((row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === 'string' ? clean(v) : v])));

  const productCount = (slug) => list.filter((p) => p.insurer === slug).length;
  // Sub-brands an entity sells under (Kurnia and AmAssurance are Liberty General; Kaotim is Takaful Malaysia).
  // People search for these names, so the entity page states them.
  const subBrandsOf = new Map();
  for (const p of kit.products) {
    const sub = clean(p.sub_brand);
    if (!sub || sub === p.company_group || /^Great Eastern/.test(sub)) continue;
    const slug = slugByLegal.get(p.company_legal_name);
    if (!subBrandsOf.has(slug)) subBrandsOf.set(slug, new Map());
    subBrandsOf.get(slug).set(sub, (subBrandsOf.get(slug).get(sub) ?? 0) + 1);
  }
  for (const insurer of insurers) {
    insurer.sub_brands = [...(subBrandsOf.get(insurer.slug) ?? new Map())].sort((x, y) => y[1] - x[1]).map(([name]) => name);
    insurer.products_listed = productCount(insurer.slug);
    assert(insurer.products_listed === insurer.products_scraped, `${insurer.slug}: products_scraped ${insurer.products_scraped} != ${insurer.products_listed}`);
  }
  write('insurers.json', insurers);
  write('products.json', list);
  for (const [slug, records] of detailsByInsurer) write(join('details', `${slug}.json`), records);
  for (const [table, file] of Object.entries(SPEC_FILES)) write(file, cleanRows(kit[table]));
  write('ilp-funds.json', cleanRows(kit.ilp_funds).map((f) => ({ ...f, insurer: slugByLegal.get(f.company_legal_name) })));
  write('plan-tiers.json', cleanRows(kit.plan_tiers).map(({ source_pdf, ...tier }) => ({ ...tier, source_url: docByPath.get(source_pdf)?.source_url ?? null, source_path: source_pdf })));

  // The scrape date most products carry (a few were re-fetched later; each record keeps its own scraped_at).
  const scrapeDays = new Map();
  for (const p of kit.products) scrapeDays.set(p.scraped_at.slice(0, 10), (scrapeDays.get(p.scraped_at.slice(0, 10)) ?? 0) + 1);
  const scrapedAt = [...scrapeDays].sort((x, y) => y[1] - x[1])[0][0];
  const indexableCount = list.filter((p) => p.indexable).length;
  const meta = {
    schemaVersion: kit.metadata.schema_version,
    generatedAt: kit.metadata.generated_at,
    scrapedAt,
    counts: Object.fromEntries(Object.keys(EXPECTED).map((k) => [k, kit[k].length])),
    documents: kit.documents.length,
    categories: CATEGORIES.map((c) => ({
      slug: c.slug, name: c.name, label: c.label, table: c.table,
      count: list.filter((p) => p.kategori === c.slug).length,
      indexable: list.filter((p) => p.kategori === c.slug && p.indexable).length,
    })),
    directoryOnly: insurers.filter((i) => i.products_listed === 0).map((i) => i.slug),
    fundOperators: new Set(kit.ilp_funds.map((f) => f.company_group)).size,
    gate: { indexable: indexableCount, noindex: list.length - indexableCount, reasons },
    medians,
  };
  write('meta.json', meta);
  write('distributions.json', distributions);
  finish();

  console.log(`Wrote ${OUT}`);
  console.log(`  documents joined to a mirrored copy: ${docsJoined} of ${docsTotal} official URLs`);
  console.log(`  benefits kept: ${[...detailsByInsurer.values()].flat().reduce((n, d) => n + d.key_benefits.length, 0)} of ${kit.products.reduce((n, p) => n + p.key_benefits.length, 0)}`);
  console.log(`  editorial twins: ${[...detailsByInsurer.values()].flat().filter((d) => d.editorialUrl).map((d) => `${d.product_id} -> ${d.editorialUrl}`).join('\n    ') || 'none'}`);
  console.log(`  indexable by category: ${meta.categories.map((c) => `${c.slug} ${c.indexable}/${c.count}`).join(', ')}`);
  verify();
}

if (process.argv.includes('--verify')) verify();
else run();
