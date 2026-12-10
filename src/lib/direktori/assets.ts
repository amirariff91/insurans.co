// Asset CDN (Cloudflare R2) for the directory's mirrored PDFs and product images.
//
// PUBLIC_ASSETS_CDN_URL (e.g. https://assets.insurans.co) is read at build time; the site is static, so the
// value is baked into the HTML. NEXT_PUBLIC_ASSETS_CDN_URL is accepted as an alias because the dataset kit's
// guide names it. When neither is set, every document link goes to the insurer's own URL and no product image
// is shown: the site never links to a mirror that may not exist.
import type { DocKind, ProductDetail, ProductDoc } from './data';

// `||`, not `??`: Docker passes an empty string when the build argument is not set.
const raw = (import.meta.env.PUBLIC_ASSETS_CDN_URL || process.env.NEXT_PUBLIC_ASSETS_CDN_URL || '').trim();

/** A set but unusable value fails the build: silently linking every PDF to a broken host is worse. */
function parseBase(value: string): string {
  if (!value) return '';
  let url: URL;
  try { url = new URL(value); } catch { throw new Error(`PUBLIC_ASSETS_CDN_URL is not a URL: "${value}"`); }
  if (url.protocol !== 'https:' || url.search || url.hash || url.username) {
    throw new Error(`PUBLIC_ASSETS_CDN_URL must be an https URL without query or fragment: "${value}"`);
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
}
/** Base URL without a trailing slash, or '' when no CDN is configured. */
export const CDN_BASE: string = parseBase(raw);

/** URL of a kit-relative path (assets/documents/…, assets/images/products/…) on the CDN, or null without a CDN. */
export function cdnUrl(path: string | null | undefined): string | null {
  if (!CDN_BASE || !path) return null;
  return `${CDN_BASE}/${path.split('/').map(encodeURIComponent).join('/')}`;
}

export interface DocLink extends ProductDoc {
  /** Where the link goes: the mirrored copy when there is one, else the insurer's URL. */
  href: string;
  /** True when href is the mirrored copy. The page then also links the insurer's original. */
  mirrored: boolean;
}

/** A product's documents, each with the link to use. Order: PDS, brochure, policy wording, other. */
export function docLinks(product: Pick<ProductDetail, 'docs'>): DocLink[] {
  const order: DocKind[] = ['pds', 'brochure', 'wording', 'other'];
  return [...product.docs]
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))
    .map((doc) => {
      const mirror = cdnUrl(doc.path);
      return { ...doc, href: mirror ?? doc.url, mirrored: Boolean(mirror) };
    });
}

/** The first Product Disclosure Sheet link (mirror, else official), or null when the product has none. */
export function pdsLink(product: Pick<ProductDetail, 'docs'>): DocLink | null {
  return docLinks(product).find((doc) => doc.kind === 'pds') ?? null;
}

export interface HeroImage { src: string; width: number; height: number; credit: string }

/**
 * The product's own image from the CDN. Null without a CDN, without a mirrored file, or when the image is the
 * insurer's generic fallback (image_is_product_specific false): a generic banner says nothing about the product.
 */
export function heroImage(product: ProductDetail): HeroImage | null {
  const src = cdnUrl(product.local_image_path);
  if (!src || !product.image_is_product_specific || !product.image_width || !product.image_height) return null;
  return { src, width: product.image_width, height: product.image_height, credit: product.company_group };
}
