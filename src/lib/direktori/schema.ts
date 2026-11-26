// JSON-LD for directory pages. Built from the records, never from the kit's .jsonld file.
// - An insurer is an Organization (it is not an agent or broker, so not InsuranceAgency).
// - A product is a FinancialProduct with no offers, price or rating: the indicative premium is unverified and
//   filled for a minority of records. FinancialProduct earns no Google rich result; it is here for entity clarity.
// - Only what the page shows is marked up.
import type { DirInsurer, ProductDetail, ProductRow } from './data';
import { insurerPath, productPath } from './data';
import { isoTarikh } from './format';

const SITE = 'https://insurans.co';
const abs = (path: string) => `${SITE}${path}`;

export interface Crumb { label: string; href?: string }

/** BreadcrumbList for the same items the Breadcrumbs component shows. The last item is the page itself. */
export function breadcrumbNode(items: Crumb[], pagePath: string) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      item: abs(item.href ?? pagePath),
    })),
  };
}

export const insurerId = (slug: string) => `${abs(insurerPath(slug))}#organisasi`;

export function insurerNode(insurer: DirInsurer) {
  return {
    '@type': 'Organization',
    '@id': insurerId(insurer.slug),
    name: insurer.company_legal_name,
    legalName: insurer.company_legal_name,
    ...(insurer.website ? { url: insurer.website } : {}),
    identifier: { '@type': 'PropertyValue', propertyID: 'SSM', value: insurer.ssm_reg_no_12digit },
    ...(insurer.customer_service_phone ? { telephone: insurer.customer_service_phone } : {}),
    ...(insurer.customer_service_email ? { email: insurer.customer_service_email } : {}),
    ...(insurer.headquarters_address
      ? { address: { '@type': 'PostalAddress', streetAddress: insurer.headquarters_address, addressLocality: insurer.headquarters_city, addressCountry: 'MY' } }
      : {}),
  };
}

export function productNode(product: ProductDetail, insurer: DirInsurer, description: string) {
  const path = productPath(product);
  const modified = isoTarikh(product.latest_document_date);
  return {
    '@type': 'FinancialProduct',
    '@id': `${abs(path)}#produk`,
    name: product.product_name,
    description,
    url: abs(path),
    category: product.category,
    areaServed: { '@type': 'Country', name: 'Malaysia' },
    provider: { '@type': 'Organization', '@id': insurerId(insurer.slug), name: insurer.company_legal_name },
    ...(product.product_url ? { sameAs: product.product_url } : {}),
    ...(modified ? { dateModified: modified } : {}),
  };
}

/** One JSON-LD object for Base.astro's `schema` prop. */
export const graph = (...nodes: object[]) => ({ '@context': 'https://schema.org', '@graph': nodes });

export function itemListNode(name: string, rows: Pick<ProductRow, 'id' | 'kategori' | 'name'>[]) {
  return {
    '@type': 'ItemList',
    name,
    numberOfItems: rows.length,
    itemListElement: rows.map((row, index) => ({ '@type': 'ListItem', position: index + 1, name: row.name, url: abs(productPath(row)) })),
  };
}
