// Share cards (1200x630 PNG) for the /direktori/ hub, the 11 category lists, the entity list, the fund screener,
// the hotline hub and each brand hotline page. Written to public/og/direktori/, with the text of each card in
// src/data/direktori/kad-kongsi.json so the pages pass the same words as og:image:alt (and use a card only when
// it exists). Every number comes from src/data/direktori/; no phone number is printed (numbers change, a card
// would go stale). A brand with no confirmed number says so and claims no verification.
// Run: bun run assets:og:direktori  (after scripts/direktori/import.mjs or a contacts.json change)
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from '@shuding/opentype.js';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { DIREKTORI_FONTS_URL, DIREKTORI_FONT_SPECS, createSatoriFonts, loadFonts } from './lib/og-fonts.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'src/data/direktori');
const OUT = path.join(ROOT, 'public/og/direktori');
const WIDTH = 1200;
const HEIGHT = 630;
const X = 72;
const CONTENT_WIDTH = WIDTH - 2 * X;
const TITLE_SIZES = [136, 120, 104, 92, 80, 72];
const LINE_SIZES = [36, 32, 28];
const FOOTER = { site: 'insurans.co', rest: 'Bukan ejen. Bukan broker.' };
// The five design tokens (DESIGN.md), exactly.
const C = { paper: '#FFFFFF', ink: '#000000', mute: '#595959', mark: '#FFF3B0', magenta: '#D0106F' };

const readJson = async (file) => JSON.parse(await readFile(path.join(DATA, file), 'utf8'));
const nf = (n) => n.toLocaleString('en-MY');
const BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'];
const tarikh = (iso) => { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return `${d} ${BULAN[m - 1]} ${y}`; };
const senaraiDan = (parts) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} dan ${parts.at(-1)}`);

// Brands as in src/lib/direktori/data.ts (BRANDS): keep BRAND_NAME, slugify and the "verified" rule in step.
const BRAND_NAME = {
  'Liberty General Insurance': 'Liberty',
  'Berjaya Sompo Insurance': 'Berjaya Sompo',
  'Lonpac Insurance': 'Lonpac',
  'Syarikat Takaful Malaysia': 'Takaful Malaysia',
};
const slugify = (text) => text.toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const https = (url) => typeof url === 'string' && url.startsWith('https://');
// The kinds a card may name, in the order the brand pages list them.
const KIND = { tunda: 'towing', bantuan: 'bantuan', tuntutan: 'claim', khidmat_pelanggan: 'khidmat pelanggan', whatsapp: 'WhatsApp' };

function brands(insurers, contacts) {
  return [...new Set(insurers.map((i) => i.company_group))].map((group) => {
    const name = BRAND_NAME[group] ?? group.replace(/ Malaysia$/, '');
    const raw = contacts?.brands.find((b) => b.group === group);
    const verified = (raw?.numbers ?? []).filter((n) => (n.status === 'verified' || n.status === 'corrected') && n.number && https(n.sourceUrl));
    return { name, slug: slugify(name), roles: new Set(verified.map((n) => n.role)) };
  });
}

const el = (type, style, children) => ({ type, props: { style, children } });

function wrap(text, font, size, max) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && font.getAdvanceWidth(next, size) > max) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
function fit(text, font, sizes, max, maxLines) {
  for (const size of sizes) {
    const lines = wrap(text, font, size, max);
    if (lines.length <= maxLines && lines.every((l) => font.getAdvanceWidth(l, size) <= max)) return { size, lines };
  }
  throw new Error(`Does not fit: ${text}`);
}

/** One card: headline, one supporting line (optionally with a figure on the mark), footer with the magenta dot. */
function card({ title, line, mark }, fonts) {
  const t = fit(title, fonts.display, TITLE_SIZES, CONTENT_WIDTH, 2);
  const lineText = mark ? `${mark} ${line}` : line;
  const s = fit(lineText, fonts.text, LINE_SIZES, CONTENT_WIDTH, 1);
  const lineChildren = mark
    ? [el('span', { backgroundColor: C.mark, color: C.ink, fontWeight: 600, padding: '0 10px', marginRight: 10, borderRadius: 8 }, mark), el('span', {}, line)]
    : line;
  return el('div', { width: WIDTH, height: HEIGHT, display: 'flex', flexDirection: 'column', backgroundColor: C.paper, padding: `0 ${X}px`, position: 'relative' }, [
    el('div', { display: 'flex', flexDirection: 'column', position: 'absolute', left: X, top: 96, width: CONTENT_WIDTH },
      t.lines.map((l) => el('div', { fontFamily: 'Gabarito', fontWeight: 800, fontSize: t.size, lineHeight: 1.02, letterSpacing: '-0.02em', color: C.ink, whiteSpace: 'nowrap' }, l))),
    el('div', { display: 'flex', position: 'absolute', left: X, top: 96 + t.lines.length * t.size * 1.02 + 28, fontFamily: 'Figtree', fontWeight: 400, fontSize: s.size, lineHeight: 1.25, color: C.ink, whiteSpace: 'nowrap' }, lineChildren),
    el('div', { display: 'flex', alignItems: 'center', position: 'absolute', left: X, bottom: 64, fontFamily: 'Figtree', fontSize: 32 }, [
      el('div', { width: 26, height: 26, borderRadius: 13, backgroundColor: C.magenta, marginRight: 22 }),
      el('span', { fontWeight: 600, color: C.ink }, FOOTER.site),
      el('span', { color: C.mute, margin: '0 14px' }, '·'),
      el('span', { color: C.mute }, FOOTER.rest),
    ]),
  ]);
}

async function main() {
  const [meta, products, insurers, funds] = await Promise.all(['meta.json', 'products.json', 'insurers.json', 'ilp-funds.json'].map(readJson));
  let contacts = null;
  try { contacts = await readJson('contacts.json'); } catch { /* no confirmed numbers yet */ }
  const buffers = await loadFonts(DIREKTORI_FONT_SPECS, DIREKTORI_FONTS_URL);
  const satoriFonts = createSatoriFonts(buffers, DIREKTORI_FONT_SPECS);
  const ab = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  const fonts = { display: opentype.parse(ab(buffers[0])), text: opentype.parse(ab(buffers[1])) };
  const diekstrak = tarikh(meta.scrapedAt);
  const allBrands = brands(insurers, contacts);
  const withNumbers = allBrands.filter((b) => b.roles.size > 0).length;

  const cards = [
    { key: 'hub', file: 'hub.png', title: 'Direktori insurans dan takaful', mark: `${nf(products.length)} pelan`, line: `${insurers.length} syarikat berlesen, ${nf(meta.documents)} dokumen rasmi` },
    ...meta.categories.map((c) => {
      const rows = products.filter((p) => p.kategori === c.slug);
      return {
        key: `kategori/${c.slug}`, file: `${c.slug}.png`,
        title: `Senarai ${rows.length} pelan ${c.label.toLowerCase()}`,
        line: `Daripada ${new Set(rows.map((r) => r.insurer)).size} syarikat, diekstrak daripada dokumen rasmi pada ${diekstrak}`,
      };
    }),
    { key: 'syarikat', file: 'syarikat.png', title: `${insurers.length} syarikat insurans dan takaful berlesen`, line: 'No. SSM, jenis lesen dan pelan dalam direktori' },
    { key: 'dana-ilp', file: 'dana-ilp.png', title: `${funds.length} dana ILP`, line: 'Kelas aset, profil risiko dan status patuh Syariah' },
    { key: 'talian', file: 'talian.png', title: 'Hotline insurans dan takaful', line: `Nombor ${withNumbers} jenama, disahkan di laman rasmi masing-masing` },
    ...allBrands.map((b) => {
      const kinds = Object.keys(KIND).filter((r) => b.roles.has(r)).map((r) => KIND[r]);
      return {
        key: `talian/${b.slug}`, file: `talian/${b.slug}.png`, title: `Hotline ${b.name}`,
        line: kinds.length ? `Nombor ${senaraiDan(kinds)} yang disahkan` : 'Nombor belum disahkan',
      };
    }),
  ];

  const manifest = {};
  let total = 0;
  let largest = 0;
  for (const c of cards) {
    const svg = await satori(card(c, fonts), { width: WIDTH, height: HEIGHT, fonts: satoriFonts });
    const png = new Resvg(svg).render().asPng();
    const out = path.join(OUT, c.file);
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, png);
    await chmod(out, 0o644);
    total += png.length;
    largest = Math.max(largest, png.length);
    manifest[c.key] = { image: `/og/direktori/${c.file}`, alt: `${c.title}. ${c.mark ? `${c.mark}, ${c.line}` : c.line}.` };
  }
  await writeFile(path.join(DATA, 'kad-kongsi.json'), `${JSON.stringify(manifest, null, 1)}\n`);
  console.log(`Generated ${cards.length} direktori share cards (total ${total} bytes, largest ${largest} bytes).`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
