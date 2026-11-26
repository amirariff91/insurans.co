// Index policy for /direktori/: the one place that decides which pages search engines may index.
// To pull a family out of the index (thin-content flag, cannibalisation), change it here and rebuild; the
// sitemap filter in astro.config.mjs reads the same rules through noindexPaths().
//
// Why not everything: the data is a single automated scrape with partial fill. A product page is indexed only
// when the importer's richness gate passes (parsed PDS summary, enough of its own benefits and exclusions,
// filled specs, documents, not a rider, no editorial page for the same plan). Two list pages duplicate the
// intent of editorial pages and defer to them.
import { PRODUCTS, productPath, type ProductRow } from './data';

export const FAMILY = {
  hub: true,
  kategori: true,
  syarikat: true,
  danaIlp: true,
  /** /i-lindung/ is the answer for "i-Lindung KWSP". */
  epfILindung: false,
  /** /bantuan-insurans/perlindungan-tenang/ is the answer for "Perlindungan Tenang". */
  perlindunganTenang: false,
  /** 'gate' = per product (ProductRow.indexable); true = all; false = none. */
  produk: 'gate' as 'gate' | boolean,
} as const;

export const productIndexable = (row: Pick<ProductRow, 'indexable'>): boolean =>
  FAMILY.produk === 'gate' ? row.indexable : FAMILY.produk;

/** Props for Base.astro. Non-indexed pages stay crawlable: "noindex, follow". Ads are never on in the directory. */
export const robotsProps = (indexable: boolean) =>
  indexable ? { noindex: false } : { noindex: true, noindexFollow: true };

/** Site paths of every directory page that is noindex, for the sitemap filter. */
export function noindexPaths(): Set<string> {
  const paths = new Set<string>();
  if (!FAMILY.epfILindung) paths.add('/direktori/epf-i-lindung/');
  if (!FAMILY.perlindunganTenang) paths.add('/direktori/perlindungan-tenang/');
  for (const row of PRODUCTS) if (!productIndexable(row)) paths.add(productPath(row));
  return paths;
}
