// Add or refresh insurer logos from the dataset kit (v7.1) for brands the site has no curated logo for.
// Each kit file is rasterised to WebP (max 480 px wide) so no third-party SVG markup is served, and gets a
// record in src/data/company-logos.json with its source URL (the insurer's own site) for /kredit-foto/.
// Every file was checked by eye on a white tile on 26 Nov 2026 (v7.0 shipped five files that were not logos;
// v7.1 replaced them). The site's own curated logos (MSIG, Prudential, Etiqa and others) are never overwritten:
// only the brands listed here are touched. `replace: true` refreshes an existing record and file.
// Usage: node scripts/direktori/add-logos.mjs   (needs ./insurance-data/; sharp comes with Astro)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const kit = JSON.parse(readFileSync(join(ROOT, 'insurance-data/data/malaysia_insurance_products.json'), 'utf8'));
const file = join(ROOT, 'src/data/company-logos.json');
const data = JSON.parse(readFileSync(file, 'utf8'));
const ADD = [
  ['aig', 'AIG', 'AIG Malaysia', ['^aig\\b']],
  ['ammetlife', 'AmMetLife', 'AmMetLife Malaysia', ['^ammetlife(?! takaful)']],
  ['ammetlife-takaful', 'AmMetLife Takaful', 'AmMetLife Takaful', ['ammetlife takaful']],
  ['chubb', 'Chubb', 'Chubb Malaysia', ['^chubb']],
  ['fwd', 'FWD', 'FWD Malaysia', ['^fwd']],
  ['hong-leong-assurance', 'Hong Leong Assurance', 'Hong Leong Assurance', ['hong leong assurance', '^hla\\b']],
  ['hong-leong-msig-takaful', 'Hong Leong MSIG Takaful', 'Hong Leong MSIG Takaful', ['hong leong msig'], true],
  ['manulife', 'Manulife', 'Manulife Malaysia', ['^manulife']],
  ['mcis-life', 'MCIS Life', 'MCIS Life', ['^mcis']],
  ['pacific-insurance', 'The Pacific Insurance', 'The Pacific Insurance', ['^the pacific insurance']],
  ['progressive', 'Progressive Insurance', 'Progressive Insurance', ['^progressive']],
  ['prudential-bsn-takaful', 'Prudential BSN Takaful', 'Prudential BSN Takaful', ['prudential bsn', '^prubsn']],
  ['sun-life', 'Sun Life Malaysia', 'Sun Life Malaysia', ['^sun life']],
];
for (const [company, name, group, match, replace] of ADD) {
  const existing = data.records.findIndex((r) => r.company === company);
  if (existing >= 0 && !replace) { console.log('exists', company); continue; }
  if (existing >= 0) data.records.splice(existing, 1);
  const insurer = kit.insurers.find((i) => i.company_group === group && i.company_logo_path);
  if (!insurer) throw new Error(`no kit logo for ${group}`);
  // The kit's JSON can name a file with the wrong extension (v7.1 replaced .jpg/.png files with .svg and kept the
  // old paths), so the file is found by its name without the extension.
  const stem = insurer.company_logo_path.split('/').pop().replace(/\.[a-z]+$/, '');
  const found = readdirSync(join(ROOT, 'insurance-data/assets/logos')).find((f) => f.replace(/\.[a-z]+$/, '') === stem);
  if (!found) throw new Error(`no logo file for ${group} (${stem}.*)`);
  const src = join(ROOT, 'insurance-data/assets/logos', found);
  const out = `/images/syarikat/${company}.webp`;
  const info = await sharp(src, { density: 300 }).trim().resize({ width: 480, withoutEnlargement: true }).webp({ quality: 90 }).toFile(join(ROOT, 'public', out));
  // The kit does not record where its v7.1 logo files came from (its company_logo_url still names the v7.0
  // image), so the record cites the insurer's own site, where the logo is shown, and says so.
  data.records.push({
    company, name, match, kind: 'logo', path: out, commonsFile: null, commonsPage: null,
    licence: 'trademark; shown for identification', commonsLicence: null, retrieved: '2026-11-26',
    source: 'official site', sourceUrl: insurer.website,
    note: 'Fail logo daripada kit data v7.1; kit tidak merekodkan URL fail yang tepat, jadi sumber yang dipautkan ialah laman rasmi syarikat.',
    ...(info.width / info.height >= 4.5 ? { wide: true } : {}),
  });
  console.log('added', company, `${info.width}x${info.height}`, info.size, 'bytes, from', found);
}
writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
