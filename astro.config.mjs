import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import preact from '@astrojs/preact';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Sitemap <lastmod>: the content date the page itself declares, never the build time.
// 1. article:modified_time, 2. JSON-LD dateModified (both from the page's data, e.g. premiumReviewed or asAt),
// 3. for tool pages without either, the asAt of the data file their byline shows.
// Pages with no content date get no <lastmod>. Runs after the HTML is written, so it reads dist/.
const distDir = fileURLToPath(new URL('./dist/', import.meta.url));
const readJson = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const dataDatesByPath = {
  '/tools/kalkulator-insurans-rumah/': readJson('./src/data/home-insurance.json').asAt,
  '/tools/kalkulator-roadtax/': readJson('./src/data/roadtax-rates.json').asAt,
  '/tools/kalkulator-roadtax-motosikal/': readJson('./src/data/roadtax-motorcycle.json').asAt,
  '/tools/kalkulator-roadtax-ev/': readJson('./src/data/roadtax-ev.json').asAt,
};
const isoDate = /^\d{4}-\d{2}-\d{2}$/;
const direktoriDates = {
  scraped: readJson('./src/data/direktori/meta.json').scrapedAt,
  contacts: readJson('./src/data/direktori/contacts.json').checkedOn,
};

function pageContentDate(url) {
  const path = new URL(url).pathname;
  const file = join(distDir, path, 'index.html');
  if (existsSync(file)) {
    const html = readFileSync(file, 'utf8');
    const date = html.match(/<meta property="article:modified_time" content="(\d{4}-\d{2}-\d{2})/)?.[1]
      ?? html.match(/"dateModified":"(\d{4}-\d{2}-\d{2})/)?.[1];
    if (date) return date;
  }
  // Directory pages other than product pages carry no article date: their content date is the dataset's scrape
  // date, or for the contact pages the day the phone numbers were checked.
  const dataDate = dataDatesByPath[path]
    ?? (path.startsWith('/direktori/talian/') ? direktoriDates.contacts : path.startsWith('/direktori/') ? direktoriDates.scraped : undefined);
  if (isoDate.test(dataDate ?? '')) return dataDate;
  // Every model page and Terkini page (index and items) carries a content date. If one has none, the
  // reader above no longer matches the built HTML (output folder, attribute order or JSON spacing changed):
  // fail the build instead of silently dropping <lastmod> from the sitemap.
  if (/^\/car-insurance\/[^/]+\/$/.test(path) || /^\/terkini\/([^/]+\/)?$/.test(path)) {
    throw new Error(`sitemap lastmod: no content date found for ${path} (looked in ${file})`);
  }
  return undefined;
}

function isNoindexDirectoryPage(url) {
  const path = new URL(url).pathname;
  if (!path.startsWith('/direktori/')) return false;
  const file = join(distDir, path, 'index.html');
  if (!existsSync(file)) throw new Error(`sitemap: ${path} is not built (looked in ${file})`);
  // Any attribute order: find the robots meta tag first, then read its content.
  const robots = readFileSync(file, 'utf8').match(/<meta\b[^>]*\bname="robots"[^>]*>/i)?.[0];
  if (!robots) throw new Error(`sitemap: ${path} has no robots meta`);
  return /\bcontent="[^"]*noindex/i.test(robots);
}

export default defineConfig({
  site: 'https://insurans.co',
  integrations: [
    sitemap({
      // The 16 /negeri/<state>/ pages are noindex (their facts live in the /negeri/ hub table);
      // the hub itself stays in the sitemap.
      // /direktori/ pages decide their own indexing (src/lib/direktori/policy.ts): a page built with a
      // noindex robots meta stays out of the sitemap, so the sitemap never disagrees with the page.
      filter: (page) => !/\/negeri\/[^/]+\/$/.test(new URL(page).pathname) && !isNoindexDirectoryPage(page),
      serialize(item) {
        const date = pageContentDate(item.url);
        // Content dates are Malaysian calendar dates: midnight MYT, not midnight UTC, so a page
        // dated today is never stamped eight hours in the future.
        return date ? { ...item, lastmod: `${date}T00:00:00+08:00` } : item;
      },
    }),
    preact(),
  ],
  output: 'static',
  // Astro 7 changed the default to 'jsx', which drops whitespace between text,
  // inline elements and expressions on separate lines (251 lost spaces on 81
  // pages here). Keep the Astro 6 HTML whitespace rules until the templates are
  // migrated; see docs/astro-7-upgrade.md.
  compressHTML: true,
  build: {
    // The whole site uses one ~6.8 KB (gzip) stylesheet; inlining it removes the only
    // render-blocking request on every page.
    inlineStylesheets: 'always',
  },
  redirects: {
    '/sitemap.xml': '/sitemap-index.xml',
    '/companies/kurnia': '/companies/berjaya-sompo/',
    '/perbandingan/kurnia-vs-lonpac': '/perbandingan/berjaya-sompo-vs-lonpac/',
  },
});
