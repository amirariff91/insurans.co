// One-off: add the insurer logos that the v7.0 kit has and the site did not (8 brands).
// Checked by eye on 26 Nov 2026. Five kit files are not the insurer's logo and are left out: AIG and Manulife
// (white icons), Prudential BSN Takaful (a promotional photo), Sun Life (an award plaque), The Pacific Insurance
// (its parent's logo). Those insurers show their name only.
// Each kit file is rasterised to WebP (max 480 px wide) so no third-party SVG markup is served, and gets a
// record in src/data/company-logos.json with its source URL (the insurer's own site) for /kredit-foto/.
// Usage: node scripts/direktori/add-logos.mjs   (needs ./insurance-data/; sharp comes with Astro)
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const kit = JSON.parse(readFileSync(join(ROOT, 'insurance-data/data/malaysia_insurance_products.json'), 'utf8'));
const file = join(ROOT, 'src/data/company-logos.json');
const data = JSON.parse(readFileSync(file, 'utf8'));
const ADD = [
  ['ammetlife', 'AmMetLife', 'AmMetLife Malaysia', ['^ammetlife(?! takaful)']],
  ['ammetlife-takaful', 'AmMetLife Takaful', 'AmMetLife Takaful', ['ammetlife takaful']],
  ['chubb', 'Chubb', 'Chubb Malaysia', ['^chubb']],
  ['fwd', 'FWD', 'FWD Malaysia', ['^fwd']],
  ['hong-leong-assurance', 'Hong Leong Assurance', 'Hong Leong Assurance', ['hong leong assurance', '^hla\\b']],
  ['hong-leong-msig-takaful', 'Hong Leong MSIG Takaful', 'Hong Leong MSIG Takaful', ['hong leong msig']],
  ['mcis-life', 'MCIS Life', 'MCIS Life', ['^mcis']],
  ['progressive', 'Progressive Insurance', 'Progressive Insurance', ['^progressive']],
];
for (const [company, name, group, match] of ADD) {
  if (data.records.some((r) => r.company === company)) { console.log('exists', company); continue; }
  const insurer = kit.insurers.find((i) => i.company_group === group && i.company_logo_path);
  if (!insurer) throw new Error(`no kit logo for ${group}`);
  const src = join(ROOT, 'insurance-data', insurer.company_logo_path.replace('assets/images/logos/', 'assets/logos/'));
  const out = `/images/syarikat/${company}.webp`;
  const info = await sharp(src, { density: 300 }).trim().resize({ width: 480, withoutEnlargement: true }).webp({ quality: 90 }).toFile(join(ROOT, 'public', out));
  data.records.push({
    company, name, match, kind: 'logo', path: out, commonsFile: null, commonsPage: null,
    licence: 'trademark; shown for identification', commonsLicence: null, retrieved: '2026-11-25',
    source: 'official site', sourceUrl: insurer.company_logo_url,
    ...(info.width / info.height >= 4.5 ? { wide: true } : {}),
  });
  console.log('added', company, `${info.width}x${info.height}`, info.size, 'bytes', insurer.company_logo_url);
}
writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
