// Index policy for /direktori/: the one place that decides which pages search engines may index.
// To pull a family out of the index (thin-content flag, cannibalisation), change it here and rebuild. The
// sitemap filter in astro.config.mjs reads each built page's robots meta, so the sitemap always agrees.
//
// Why not everything: the data is a single automated scrape with partial fill. A product page is indexed only
// when the importer's richness gate passes (parsed PDS summary, enough of its own benefits and exclusions,
// filled specs, documents, not a rider, no editorial page for the same plan). Two list pages duplicate the
// intent of editorial pages and defer to them.
import type { ProductRow } from './data';

export const FAMILY = {
  hub: true,
  kategori: true,
  syarikat: true,
  danaIlp: true,
  /** /i-lindung/ is the answer for "i-Lindung KWSP". */
  epfILindung: false,
  /** /bantuan-insurans/perlindungan-tenang/ is the answer for "Perlindungan Tenang". */
  perlindunganTenang: false,
  /** Brand contact pages: indexed only when at least one number was confirmed on the insurer's own site. */
  talian: 'verified' as 'verified' | boolean,
  /** 'gate' = per product (ProductRow.indexable); true = all; false = none. */
  produk: 'gate' as 'gate' | boolean,
} as const;

export const productIndexable = (row: Pick<ProductRow, 'indexable'>): boolean =>
  FAMILY.produk === 'gate' ? row.indexable : FAMILY.produk;

export const brandIndexable = (brand: { verified: unknown[] }): boolean =>
  FAMILY.talian === 'verified' ? brand.verified.length > 0 : FAMILY.talian;
/** The contact hub is indexed when the family is on and at least one brand has a confirmed number. */
export const talianHubIndexable = (brands: { verified: unknown[] }[]): boolean =>
  FAMILY.talian !== false && brands.some((b) => b.verified.length > 0);

/** Props for Base.astro. Non-indexed pages stay crawlable: "noindex, follow". Ads are never on in the directory. */
export const robotsProps = (indexable: boolean) =>
  indexable ? { noindex: false } : { noindex: true, noindexFollow: true };
