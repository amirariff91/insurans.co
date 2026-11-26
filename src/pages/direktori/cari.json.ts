// Search index for the directory search box (components/direktori/Carian.astro). Built once at build time.
// Arrays, not objects, to keep it small; the client (scripts/direktori-carian.ts) reads the same layout:
//   k: categories  [slug, Malay label, English name]
//   g: brand names [group]                 (products and funds point here by index)
//   i: insurers    [slug, legal name, group index, sub-brands joined by " · ", licence type]
//   p: products    [id, name, group index, category index, takaful 0|1, hidden text]
//   f: funds       [name, group index, asset class, risk profile, Shariah 0|1, URL]
// Hidden text is searched but never shown: risk tags, Shariah concepts and exclusions, normalised (lower-case,
// no diacritics or punctuation), stop words dropped, each word once, capped at HIDDEN_CAP characters.
import type { APIRoute } from 'astro';
import { DETAILS, FUNDS, INSURERS, KATEGORI, PRODUCTS } from '../../lib/direktori/data';

export const prerender = true;

const HIDDEN_CAP = 220;
const STOP = new Set(
  'the of or and to in any due from which be is by for with if not as an on at that this all are was been other its such than under who whose within where while have has into'.split(' '),
);

// Same rule as normalise() in scripts/direktori-carian.ts.
const normalise = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

function hidden(parts: string[]): string {
  const words = new Set(normalise(parts.join(' ')).split(' ').filter((w) => w.length > 2 && !STOP.has(w)));
  let out = '';
  for (const word of words) {
    const next = out ? `${out} ${word}` : word;
    if (next.length > HIDDEN_CAP) break;
    out = next;
  }
  return out;
}

export const GET: APIRoute = () => {
  const groups: string[] = [];
  const groupIndex = new Map<string, number>();
  const g = (name: string) => {
    let index = groupIndex.get(name);
    if (index === undefined) {
      index = groups.length;
      groups.push(name);
      groupIndex.set(name, index);
    }
    return index;
  };
  const katIndex = new Map(KATEGORI.map((k, index) => [k.slug, index]));
  const detail = new Map(DETAILS.map((d) => [d.product_id, d]));

  const i = INSURERS.map((x) => [x.slug, x.company_legal_name, g(x.company_group), x.sub_brands.join(' · '), x.license_type]);
  const p = PRODUCTS.map((row) => {
    const d = detail.get(row.id);
    const text = d ? hidden([...(d.key_risks_covered ?? []), ...(d.shariah_concepts ?? []), ...(d.major_exclusions ?? [])]) : '';
    return [row.id, row.name, g(row.group), katIndex.get(row.kategori) ?? 0, row.takaful ? 1 : 0, text];
  });
  const f = FUNDS.map((x) => [x.fund_name, g(x.company_group), x.asset_class, x.risk_profile, x.shariah_compliant ? 1 : 0, [x.fact_sheet_url, x.source_url].find((u) => u?.startsWith('https://')) ?? '/direktori/dana-ilp/']);
  const k = KATEGORI.map((x) => [x.slug, x.label, x.name]);

  return new Response(JSON.stringify({ k, g: groups, i, p, f }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
