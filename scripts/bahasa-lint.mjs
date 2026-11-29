#!/usr/bin/env node
// Mechanical first pass of the Malay house style (docs/gaya-bahasa.md, section 3 and common grammar slips) over
// built pages. It reads the text a reader sees, skips anything marked lang="en" (dataset extracts, product
// names), scripts and styles, and prints each hit with its page. It finds patterns, not grammar: a clean run
// means "nothing obvious", and the reading pass in .claude/skills/semak-bahasa/SKILL.md is still needed.
//
//   bun run build && node scripts/bahasa-lint.mjs                # every page under dist/direktori/
//   node scripts/bahasa-lint.mjs dist/takaful dist/i-lindung     # other folders or single index.html files
// Exit code 1 when there is a hit.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'node-html-parser';

const RULES = [
  // Indonesian forms and misspellings (gaya-bahasa.md section 3)
  [/\b(asuransi|mobil|bisa|karena|uang|biaya|gratis|kantor|silakan|resiko|aktifitas|kwalitas|sopir|legendaris)\b/i, 'bentuk Indonesia; guna bentuk Malaysia'],
  [/\binsuran\b/i, '"insurans", bukan "insuran"'],
  [/\b(kemaskini|samada|sekaligus)\b/i, 'eja dua perkataan: kemas kini, sama ada, sekali gus'],
  // Constructions the house style bans
  [/\bmerupakan\b/i, '"X ialah Y", bukan "merupakan"'],
  [/\bianya\b/i, '"ia" atau nama benda itu'],
  [/\bdi mana\b|\byang mana\b/i, '"yang", "tempat", atau pecah ayat'],
  [/Walau bagaimanapun/i, '"Namun" atau "Tetapi"'],
  [/bukan (sekadar|sahaja|hanya)[^.]{0,60}(tetapi|malah)/i, 'nyatakan perkara kedua terus'],
  [/Perlu diingat|Dalam (dunia|era)\b/i, 'buang; tulis faktanya'],
  [/\badalah (se(buah|orang|suatu)|satu|pelan|produk|syarikat|insurans|takaful)\b/i, '"ialah" sebelum kata nama'],
  // Ranking words (PRODUCT.md: the site ranks nothing)
  [/\b(terbaik|termurah|paling murah|nombor satu|no\. ?1)\b/i, 'tiada perkataan penarafan'],
  // Grammar slips that a pattern can catch
  [/\bdari (laman|dokumen|syarikat|data|PDS|sumber|pihak|pada)\b/i, '"daripada" untuk sumber dan perbandingan'],
  [/\bdi (sahkan|ekstrak|semak|paparkan|lesenkan|kira|beli|jual|baca|temui|kesan|hubungi|rekodkan|nyatakan|tulis|lindungi|tawarkan|kemas)\b/i, 'awalan "di-" kata kerja ditulis rapat'],
  [/\b(dirumah|dilaman|dihalaman|disini|disitu|dimalaysia|keatas|kebawah|kedalam)\b/i, 'kata sendi "di" dan "ke" ditulis jarak'],
  [/\bpara ([a-z]+)-\1\b/i, '"para" tidak diikuti kata ganda'],
  // Formats (gaya-bahasa.md section 4)
  [/\bRM \d/, '"RM" rapat dengan nombor'],
  [/\d ?(peratus)\b.*\d%|\d %/, 'peratus: angka dan simbol rapat'],
  [/\b\d{4}-\d{2}-\d{2}\b/, 'tarikh ISO dalam teks; guna "26 Nov 2026"'],
  [/\b(Ogo|Dec|Oct|Aug|May)\b \d{4}/, 'singkatan bulan Melayu: Ogos, Dis, Okt, Mei'],
  // Machine-prose tells that survive translation (see the humanizer skill, sections 1, 2 and 4)
  [/Mari (kita )?(lihat|terokai|fahami)|Berikut (ialah|adalah) (apa|perkara) yang/i, 'pembuka kosong; terus ke isi'],
];
// Not checked here: em and en dashes. Product names from insurers carry them ("Buddy PA Takaful – Lifeline") and
// are printed as they are, so a built page cannot tell a name from the site's own prose. Check dashes in the
// templates instead: grep -rnE "—|–" src/components src/pages (comments excluded); see the skill.

function pagesIn(target) {
  if (!existsSync(target)) return [];
  if (statSync(target).isFile()) return [target];
  return readdirSync(target, { recursive: true }).filter((f) => String(f).endsWith('index.html')).map((f) => join(target, String(f)));
}

const targets = process.argv.slice(2).length ? process.argv.slice(2) : ['dist/direktori'];
const files = targets.flatMap(pagesIn);
if (!files.length) { console.error(`No built pages under: ${targets.join(', ')}. Run: bun run build`); process.exit(2); }

const hits = new Map();
for (const file of files) {
  const root = parse(readFileSync(file, 'utf8'));
  const main = root.querySelector('main') ?? root.querySelector('body') ?? root;
  for (const el of main.querySelectorAll('script, style, noscript, [lang="en"], code')) el.remove();
  const title = root.querySelector('title')?.text ?? '';
  const description = root.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
  const text = `${title}\n${description}\n${main.text}`.replace(/[ \t]+/g, ' ');
  for (const line of text.split(/\n|(?<=[.!?])\s+/)) {
    const sentence = line.trim();
    if (sentence.length < 3) continue;
    for (const [pattern, advice] of RULES) {
      const match = pattern.exec(sentence);
      if (!match) continue;
      const key = `${advice} :: ${sentence.slice(0, 140)}`;
      if (!hits.has(key)) hits.set(key, { advice, sentence: sentence.slice(0, 140), pages: [] });
      hits.get(key).pages.push(file);
    }
  }
}

for (const { advice, sentence, pages } of hits.values()) {
  console.log(`${advice}\n  "${sentence}"\n  ${pages.length} halaman, cth. ${pages[0]}`);
}
console.log(`${files.length} halaman disemak, ${hits.size} corak ditemui.`);
process.exit(hits.size ? 1 : 0);
