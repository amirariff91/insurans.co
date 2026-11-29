// Browser checks 6–10 (playwright-core + a local Chromium). Missing browser => SKIPPED, and run.mjs fails a
// skipped check. playwright-core: the project's own if installed, else PLAYWRIGHT_CORE, else the workstation copy.
// Chromium: CHROME_PATH, else the workstation's Playwright Chromium. See docs/checks.md.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { siteHelpers } from './site-helpers.mjs';

const BLOCK = /googletagmanager\.com|google-analytics\.com|googlesyndication\.com|fundingchoicesmessages\.google\.com|doubleclick\.net/;
const DEFAULT_CHROME = '/home/dev/.cache/ms-playwright/chromium-1247/chrome-linux64/chrome';
const FALLBACK_PW = '/home/dev/.local/lib/node_modules/@playwright/cli/node_modules/playwright-core';
const mk = (id, name) => ({ id, name, fails: [], warns: [], passes: 0 });
const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

function loadPlaywright(repo) {
  const req = createRequire(path.join(repo, 'package.json'));
  try { return req('playwright-core'); } catch {}
  if (process.env.PLAYWRIGHT_CORE) { try { return createRequire(import.meta.url)(path.resolve(process.env.PLAYWRIGHT_CORE)); } catch {} }
  try { return createRequire(import.meta.url)(FALLBACK_PW); } catch {}
  return null;
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain', '.jpg': 'image/jpeg' };
function serve(dist) {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let f = path.join(dist, p);
    if (!f.startsWith(dist)) { res.writeHead(403).end(); return; }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { res.writeHead(404, { 'content-type': 'text/html' }); res.end(fs.existsSync(path.join(dist, '404.html')) ? fs.readFileSync(path.join(dist, '404.html')) : 'not found'); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

async function pool(items, n, fn) {
  const q = [...items];
  await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); }));
}

// ---- in-page probes (serialised into the page) ----
const SEL = (el) => { const p = []; let e = el; for (let i = 0; e && e.nodeType === 1 && i < 3; i++, e = e.parentElement) { let s = e.tagName.toLowerCase(); if (e.id) s += '#' + e.id; const c = [...e.classList].filter((x) => !/^astro-|^data-astro/.test(x)).slice(0, 2); if (c.length) s += '.' + c.join('.'); p.unshift(s); if (e.id) break; } return p.join('>'); };

function probeLayout({ w, touch, selSrc }) {
  const sel = new Function('return ' + selSrc)();
  const de = document.documentElement;
  const out = { overflow: de.scrollWidth - de.clientWidth, wide: [], small: {}, targets: {} };
  const visible = (el) => { const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0; };
  for (const el of document.body.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (el.closest('.sr-only, [aria-hidden="true"] .sr-only')) continue;
    let anc = el.parentElement, scroller = false;
    while (anc && anc !== document.body) { const o = getComputedStyle(anc).overflowX; if (o !== 'visible') { scroller = true; break; } anc = anc.parentElement; }
    if (!scroller && (r.right > w + 1 || r.left < -1) && visible(el)) out.wide.push(`${sel(el)} [${Math.round(r.left)}..${Math.round(r.right)}]`);
  }
  // smallest font on visible text
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement;
    if (!el || el.closest('script,style,noscript,.sr-only,svg')) continue;
    const rr = document.createRange(); rr.selectNodeContents(n); const rect = rr.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden') continue;
    const fs = parseFloat(cs.fontSize);
    if (fs < 14 - 0.01) { const k = `${sel(el)} ${fs}px`; out.small[k] = (out.small[k] || 0) + 1; }
  }
  if (touch) {
    for (const el of document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], label:has(input)')) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || !visible(el)) continue;
      if (el.matches('input[type=radio], input[type=checkbox]') && el.closest('label')) continue; // the label is the target
      if (el.closest('.sr-only')) continue; // skip link: only on screen when focused
      if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') {
        const p = el.parentElement; const own = p ? p.textContent.replace(el.textContent, '').trim() : '';
        if (own.length > 0 && el.closest('p, li, td, dd, figcaption, blockquote')) continue; // inline prose link
      }
      if (r.width < 44 - 0.5 || r.height < 44 - 0.5) {
        const k = el.tagName.toLowerCase() + ([...el.classList].filter((c) => !/^astro-/.test(c)).slice(0, 2).map((c) => '.' + c).join('') || '') + ` (in ${el.parentElement ? sel(el.parentElement).split('>').pop() : '?'})`;
        out.targets[k] = (out.targets[k] || 0) + 1;
      }
    }
  }
  return out;
}

function probeFirstScreen({ H, selSrc }) {
  const sel = new Function('return ' + selSrc)();
  const W = innerWidth;
  const h1 = document.querySelector('h1');
  const o = { h1px: h1 ? parseFloat(getComputedStyle(h1).fontSize) : null, h1class: h1?.className || '', h1rules: [] };
  if (h1) {
    const rules = [];
    const walk = (list, media) => { for (const r of list) { if (r.cssRules && r.media) { if (matchMedia(r.media.mediaText).matches) walk(r.cssRules, r.media.mediaText); } else if (r.cssRules && !r.selectorText) walk(r.cssRules, media); else if (r.selectorText && r.style?.fontSize || r.style?.font) { try { if (h1.matches(r.selectorText)) rules.push(`${r.selectorText} { font-size: ${r.style.fontSize || r.style.font} }${media ? ' @media ' + media : ''}`); } catch {} } } };
    for (const s of document.styleSheets) { try { walk(s.cssRules, ''); } catch {} }
    o.h1rules = rules.slice(-4);
  }
  const ans = document.querySelector('.mod:has(.mod-bar), .et-panel, [data-section="page-answer"], .ea-price, [data-price]');
  o.answerTop = ans ? Math.round(ans.getBoundingClientRect().top + scrollY) : null;
  o.answerSel = ans ? sel(ans) : null;
  const btns = [...document.querySelectorAll('.ea .ea-btn')].filter((b) => b.getBoundingClientRect().height);
  o.btnBottoms = btns.map((b) => Math.round(b.getBoundingClientRect().bottom + scrollY));
  const price = document.querySelector('.ea-price');
  if (price) { const r = price.getBoundingClientRect(); o.price = [Math.round(r.left), Math.round(r.right), W]; }
  // magenta fills in the first screen
  const hsl = (c) => { const m = c.match(/[\d.]+/g); if (!m) return null; const [r, g, b, a = 1] = m.map(Number); if (+a < 0.5) return null; const R = r / 255, G = g / 255, B = b / 255; const mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, d = mx - mn; if (!d) return { h: 0, s: 0, l }; const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h = (h * 60 + 360) % 360; return { h, s, l }; };
  const isMag = (c) => { const x = hsl(c); return x && x.h >= 300 && x.h <= 350 && x.s > 0.6 && x.l > 0.25 && x.l < 0.65; };
  const mags = [];
  let ncdCounted = false;
  for (const el of document.body.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.top + scrollY >= H) continue;
    const cs = getComputedStyle(el);
    const fill = isMag(cs.backgroundColor) || isMag(getComputedStyle(el, '::after').backgroundColor) && getComputedStyle(el, '::after').content !== 'none';
    if (!fill) continue;
    if (el.closest('.ea-ncd')) { if (ncdCounted) continue; ncdCounted = true; mags.push('NCD control (selected bar + knob)'); continue; }
    mags.push(sel(el));
  }
  o.magenta = mags;
  return o;
}

function probePx() {
  const ea = document.querySelector('[data-ea]');
  const read = (el) => {
    if (!el) return { v: null, n: 0 };
    const pv = el.querySelector('.pv');
    const pvShown = pv && getComputedStyle(pv).display !== 'none';
    const after = getComputedStyle(el, '::after').content;
    const afterShown = after && after !== 'none' && after !== 'normal' && after !== '""';
    return { v: pvShown ? pv.textContent.trim() : afterShown ? after.replace(/^"|"$/g, '') : null, n: (pvShown ? 1 : 0) + (afterShown ? 1 : 0) };
  };
  const all = [...(ea || document).querySelectorAll('.px')].filter((e) => e.getBoundingClientRect().width || e.closest('[data-ea]'));
  const multi = all.map(read).filter((x) => x.n !== 1).length;
  const knob = document.querySelector('.ins-knob');
  return {
    slug: ea?.dataset.slug, price: read(ea?.querySelector('.ea-pnum')).v, total: read(ea?.querySelector('.ea-sum-t')).v,
    save: read(ea?.querySelector('.ea-save .px')).v, multi, nPx: all.length,
    rt: (ea?.querySelector('.ea-sum')?.textContent.match(/roadtax\s*RM\s?([\d,]+)/i) || [])[1],
    knobY: knob ? Math.round(knob.getBoundingClientRect().top * 10) / 10 : null,
  };
}

// 32 calculator fixtures (from the fx-tools review run of the merged build, 2026-11; EV cases from JPJ Pekeliling Bil.01/2026; six more car roadtax cases from roadtax-rates.json, 2026-11-15).
const CALC = [
  // Typed premium at the unchanged default tier (55%), different from the pre-rendered RM2,000 example.
  { tool: 'ncd', in: [2400, 55], expect: ['RM 1,080', 'RM 1,320'] },
  { tool: 'ncd', in: [1234, 38.33], expect: ['RM 761', 'RM 473'] },
  { tool: 'ncd', in: [3500, 0], expect: ['RM 3,500', 'RM 0'] },
  { tool: 'claim', in: [900, 55, 800, 400], expect: ['tidak melebihi ambang dua tahun', 'RM 400'] },
  { tool: 'claim', in: [1500, 25, 3000, 0], expect: ['Bayaran bersih melebihi ambang dua tahun', 'RM 3,000'] },
  { tool: 'roadtax', in: ['1498', 'semenanjung', 'saloon'], expect: ['RM 90.00'] },
  { tool: 'roadtax', in: ['2500', 'sabahSarawak', 'nonSaloon'], expect: ['RM 463.00'] },
  { tool: 'roadtax', in: ['1800', 'semenanjung', 'nonSaloon'], expect: ['RM 360.00'] },
  // roadtax-rates.json testCases: Sabah/Sarawak saloon 2354cc = 274 + 0.50 × 354 = 451; Semenanjung non-saloon 2398cc = 440 + 0.80 × 398 = 758.40.
  { tool: 'roadtax', in: ['2354', 'sabahSarawak', 'saloon'], expect: ['RM 451.00'] },
  { tool: 'roadtax', in: ['2398', 'semenanjung', 'nonSaloon'], expect: ['RM 758.40'] },
  // Band edge, Semenanjung saloon: 1600cc is the top of the flat RM90 band; 1601cc opens the next band, 200 + 0.40 × 1 = 200.40.
  { tool: 'roadtax', in: ['1600', 'semenanjung', 'saloon'], expect: ['RM 90.00'] },
  { tool: 'roadtax', in: ['1601', 'semenanjung', 'saloon'], expect: ['RM 200.40'] },
  { tool: 'motor', in: ['150', 'semenanjung'], expect: ['Kadar sedia ada'] },
  { tool: 'motor', in: ['250', 'sabahSarawak'], expect: ['RM 12.00'] },
  { tool: 'motor', in: ['600', 'semenanjung'], expect: ['RM 250.00'] },
  { tool: 'rumah', in: ['landed', '1A', '300000', '50000'], expect: ['RM 449.00'] },
  { tool: 'rumah', in: ['flat', '1B', '500000', '80000'], expect: ['RM 1,641.00'] },
  { tool: 'nyawa', in: ['5000', '10', '500000', '50000', '100000'], expect: ['RM 950,010'] },
  { tool: 'nyawa', in: ['8000', '15', '300000', '20000', '0'], expect: ['RM 1,240,015'] },
  // Electric-car road tax. The value is read whole (trailing "|"), so RM120 cannot pass as RM1,200.
  ...[['50', 'RM20'], ['130', 'RM120'], ['150', 'RM160'], ['150.1', 'RM180'], ['220', 'RM305'], ['390', 'RM965'], ['1010', 'RM14,415'],
    ['1200', 'RM20,000'], ['130 kW', 'RM120'], ['10000 kW', 'RM20,000']].map(([kw, rm]) => ({ tool: 'ev', in: [kw, 'semenanjung'], expect: [`Roadtax setahun: ${rm}|`] })),
  { tool: 'ev', in: ['130', 'langkawi'], expect: ['Roadtax setahun: RM60|'] },
];
// The English road tax calculator (/en/tools/road-tax-calculator/) shares the Malay page's arithmetic: the same nine
// inputs must give the same amounts, read from the same #roadtax-value element.
CALC.push(...CALC.filter((c) => c.tool === 'roadtax').map((c) => ({ ...c, tool: 'roadtax-en' })), { tool: 'roadtax-en', in: ['1000', 'langkawi', 'saloon'], expect: ['RM 20.00'] }, { tool: 'roadtax-en', in: ['2354', 'langkawi', 'saloon'], expect: ['RM 367.00'] }, { tool: 'roadtax-en', in: ['1799', 'labuan', 'nonSaloon'], expect: ['RM 99.42'] });
// The English NCD calculator (/en/tools/ncd-calculator/) shares the Malay page's arithmetic (src/lib/ncd-calculator.ts):
// the same NCD and claim inputs must give the same amounts. The claim verdict is worded in English.
const CLAIM_EN = { 'tidak melebihi ambang dua tahun': 'not above the two-year threshold', 'Bayaran bersih melebihi ambang dua tahun': 'The net payout is above the two-year threshold' };
CALC.push(...CALC.filter((c) => c.tool === 'ncd').map((c) => ({ ...c, tool: 'ncd-en' })));
CALC.push(...CALC.filter((c) => c.tool === 'claim').map((c) => ({ ...c, tool: 'claim-en', expect: c.expect.map((x) => CLAIM_EN[x] ?? x) })));
// EV inputs the calculator must refuse: no amount shown, a message under the input.
const EV_REJECT = ['0', '-5', 'abc', ''];
const CC = [['1.5', '1,500cc'], ['1496', '1,496cc'], ['2', '2,000cc'], ['0.66', '660cc'], ['15', null], ['15cc', null]];
const TOOLS = { '/tools/ncd-calculator/': '#kalkulator, form', '/en/tools/ncd-calculator/': '#kalkulator, form', '/tools/kalkulator-roadtax/': '#roadtax-form', '/en/tools/road-tax-calculator/': '#roadtax-form', '/tools/kalkulator-roadtax-motosikal/': '#motor-roadtax-form', '/tools/kalkulator-insurans-rumah/': '#fire-form', '/tools/kalkulator-coverage-nyawa/': '#coverage-form', '/tools/kalkulator-roadtax-ev/': '#ev-form' };
// Car road tax pages whose engine-size parser is tested (CC above), with the words each prints for an understood input.
const RT_PAGES = ['/tools/kalkulator-roadtax/', '/en/tools/road-tax-calculator/'];
// NCD calculator pages and the word of the example label each must show when it opens at 55%.
const NCD_PAGES = [['/tools/ncd-calculator/', 'Contoh'], ['/en/tools/ncd-calculator/', 'Example']];

async function runCalc(page, base, c) {
  const T = base + '/tools/';
  const txt = async (s) => clean(await page.textContent(s));
  // Wait for the expected output instead of a fixed pause; on timeout, return what is there (the case then fails).
  const until = async (sel, want) => { await page.waitForFunction(([s, w]) => (document.querySelector(s)?.textContent || '').replace(/\s+/g, ' ').includes(w), [sel, want], { timeout: 4000 }).catch(() => {}); };
  const e0 = c.expect[0];
  const ncdUrl = c.tool.endsWith('-en') ? base + '/en/tools/ncd-calculator/' : T + 'ncd-calculator/';
  if (c.tool === 'ncd' || c.tool === 'ncd-en') { await page.goto(ncdUrl); await page.fill('#base-premium', String(c.in[0])); await page.check(`#ncd-selector input[value="${c.in[1]}"]`, { force: true }); await until('#result-premium', e0); await until('#result-saving', c.expect[1]); return (await txt('#result-premium')) + ' / jimat ' + (await txt('#result-saving')); }
  if (c.tool === 'claim' || c.tool === 'claim-en') { await page.goto(ncdUrl); await page.fill('#current-premium', String(c.in[0])); await page.selectOption('#current-ncd-pct', String(c.in[1])); await page.fill('#repair-cost', String(c.in[2])); await page.fill('#excess', String(c.in[3])); await page.click('#claim-calc-btn'); await until('#claim-result', e0); return txt('#claim-result'); }
  if (c.tool === 'roadtax' || c.tool === 'roadtax-en') { await page.goto(c.tool === 'roadtax' ? T + 'kalkulator-roadtax/' : base + '/en/tools/road-tax-calculator/'); await page.fill('#engine-cc', c.in[0]); await page.check(`input[name=region][value=${c.in[1]}]`, { force: true }); await page.check(`input[name=body][value=${c.in[2]}]`, { force: true }); await page.click('#roadtax-form button[type=submit]'); await until('#roadtax-value', e0); return txt('#roadtax-value'); }
  if (c.tool === 'motor') { await page.goto(T + 'kalkulator-roadtax-motosikal/'); await (await page.$('#motor-roadtax-form input:not([type=radio])')).fill(c.in[0]); await page.check(`input[name=region][value=${c.in[1]}]`, { force: true }); await page.click('#motor-roadtax-form button[type=submit]'); await until('#motor-result', e0); return txt('#motor-result'); }
  if (c.tool === 'ev') { await page.goto(T + 'kalkulator-roadtax-ev/'); await page.fill('#ev-kw', c.in[0]); await page.selectOption('#ev-region', c.in[1]); await page.click('#ev-form button[type=submit]'); await until('#ev-value', e0.slice(0, -1)); return (await txt('#ev-value')) + '|'; }
  if (c.tool === 'rumah') { await page.goto(T + 'kalkulator-insurans-rumah/'); await page.check(`input[name=propertyType][value="${c.in[0]}"]`, { force: true }); await page.check(`input[name=constructionClass][value="${c.in[1]}"]`, { force: true }); const ins = await page.$$('#fire-form input:not([type=radio])'); await ins[0].fill(c.in[2]); await ins[1].fill(c.in[3]); await page.click('#fire-form button[type=submit]'); await until('#fire-result', e0); return txt('#fire-result'); }
  if (c.tool === 'nyawa') { await page.goto(T + 'kalkulator-coverage-nyawa/'); const ins = await page.$$('#coverage-form input:not([type=radio])'); for (let i = 0; i < ins.length && i < c.in.length; i++) await ins[i].fill(c.in[i]); await page.click('#coverage-form button[type=submit]'); await until('#coverage-result', e0); return txt('#coverage-result'); }
}

// ---- DIRECTORY: behaviour cases for /direktori/ (counted under check 9, tool "direktori-*" in results[].cases) ----
// List filter (src/scripts/direktori-penapis.ts) on /direktori/kad-perubatan/: the "had tahunan minimum RM1,000,000"
// choice leaves exactly the rows whose data-had >= 1000000 (expected count read from the built HTML), the count line
// says so, the query string carries had=1000000, and "Set semula" restores every row; with JavaScript off the form
// stays hidden and every row shows. Search (src/scripts/direktori-carian.ts) on /direktori/: "mediflex" finds the
// AIA A-Life Mediflex page; ?q=kurnia finds Liberty General Insurance under Syarikat; a nonsense query shows the
// empty message; with JavaScript off the fallback links show; /direktori/cari.json holds the counts in meta.json.
const DIR_LIST = '/direktori/kad-perubatan/';
const DIR_HAD = 1000000;
const DIR_CASES = [
  { q: 'mediflex', href: '/direktori/kad-perubatan/aia-a-life-mediflex/', group: 'Pelan' },
  { url: '/direktori/?q=kurnia', href: '/direktori/syarikat/liberty-general-insurance/', group: 'Syarikat' },
];
const DIR_NONSENSE = 'qzxjvw';
async function directoryCases({ newCtx, base, DIST, REPO, r }) {
  r.cases = r.cases || [];
  const record = (tool, input, ok, got, page, check, source) => {
    r.cases.push({ tool, in: [input], ok, got: String(got).slice(0, 160) });
    if (ok) r.passes++; else r.fails.push({ page, check, value: String(got).slice(0, 200), source });
  };
  // Expected rows from the built HTML: every row of the filtered table, and those with data-had >= 1,000,000.
  const { parse } = await import('./lib.mjs');
  const doc = parse(fs.readFileSync(path.join(DIST, DIR_LIST.slice(1), 'index.html'), 'utf8'));
  const target = doc.querySelector('form[data-dj-penapis]')?.getAttribute('data-target');
  const rowsHtml = target ? doc.querySelectorAll(`#${target} tbody tr[data-dj-row]`) : [];
  const total = rowsHtml.length;
  const expected = rowsHtml.filter((t) => { const v = t.getAttribute('data-had'); return v != null && v !== '' && Number(v) >= DIR_HAD; }).length;
  const rowState = (sel) => { const rows = [...document.querySelectorAll(sel + ' tbody tr[data-dj-row]')]; const vis = rows.filter((x) => x.getBoundingClientRect().height > 0); return { total: rows.length, shown: vis.length, below: vis.filter((x) => !(Number(x.dataset.had) >= 1000000) || x.dataset.had === '').length, kira: (document.querySelector('[data-dj-kira]')?.textContent || '').replace(/\s+/g, ' ').trim(), formShown: !!document.querySelector('form[data-dj-penapis]')?.getBoundingClientRect().height, q: location.search }; };
  const SRC_F = 'src/scripts/direktori-penapis.ts / src/components/direktori/Penapis.astro';
  const SRC_C = 'src/scripts/direktori-carian.ts / src/components/direktori/Carian.astro';
  const ctx = await newCtx({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  try {
    // Filter, JavaScript on.
    try {
      await page.goto(base + DIR_LIST);
      await page.waitForFunction(() => !document.querySelector('form[data-dj-penapis]')?.hidden, null, { timeout: 4000 }).catch(() => {});
      await page.selectOption('form[data-dj-penapis] select[name="had"]', String(DIR_HAD));
      await page.waitForFunction((n) => /Memaparkan \d+ daripada/.test(document.querySelector('[data-dj-kira]')?.textContent || '') || n === 0, expected, { timeout: 4000 }).catch(() => {});
      const s = await page.evaluate(rowState, `#${target}`);
      const ok = total > 0 && s.total === total && s.shown === expected && s.below === 0 && s.kira.includes(`Memaparkan ${expected} daripada ${total}`) && new URLSearchParams(s.q).get('had') === String(DIR_HAD);
      record('direktori-filter', `had>=${DIR_HAD}`, ok, `expected ${expected} of ${total} rows; shown ${s.shown} of ${s.total}, ${s.below} below the minimum; count "${s.kira}"; query "${s.q}"`, DIR_LIST, `filter had >= RM1,000,000 leaves ${expected} rows, count text and query string match`, SRC_F);
      await page.click('form[data-dj-penapis] [type="reset"]');
      await page.waitForFunction(() => /Memaparkan semua/.test(document.querySelector('[data-dj-kira]')?.textContent || ''), null, { timeout: 4000 }).catch(() => {});
      const s2 = await page.evaluate(rowState, `#${target}`);
      const ok2 = s2.shown === total && s2.kira.includes(`Memaparkan semua ${total}`) && !new URLSearchParams(s2.q).has('had');
      record('direktori-filter', 'Set semula', ok2, `shown ${s2.shown} of ${total}; count "${s2.kira}"; query "${s2.q}"`, DIR_LIST, '"Set semula" restores every row and clears the query', SRC_F);
    } catch (e) { record('direktori-filter', 'js on', false, 'ERROR ' + e.message, DIR_LIST, 'filter case threw', SRC_F); }
    // Search, JavaScript on.
    const link = (href, group) => page.evaluate(([h, g]) => { const a = document.querySelector(`[data-dc-hasil] a[href="${h}"]`); const head = a?.closest('.dc-g')?.querySelector('.dc-gh span')?.textContent?.trim(); return { found: !!a && a.getBoundingClientRect().height > 0, group: head || null, ok: !!a && head === g, status: document.querySelector('[data-dc-status]')?.textContent?.trim() || '' }; }, [href, group]);
    for (const c of DIR_CASES) {
      try {
        if (c.q) { await page.goto(base + '/direktori/'); await page.fill('form[data-dc-carian] input[type="search"]', c.q); } else await page.goto(base + c.url);
        await page.waitForSelector(`[data-dc-hasil] a[href="${c.href}"]`, { timeout: 5000 }).catch(() => {});
        const o = await link(c.href, c.group);
        record('direktori-search', c.q || c.url, o.ok, `${c.href} found=${o.found} group=${o.group} (want ${c.group}); status "${o.status}"`, '/direktori/', `search ${c.q || c.url} lists ${c.href} under ${c.group}`, SRC_C);
      } catch (e) { record('direktori-search', c.q || c.url, false, 'ERROR ' + e.message, '/direktori/', 'search case threw', SRC_C); }
    }
    try {
      await page.goto(base + '/direktori/');
      await page.fill('form[data-dc-carian] input[type="search"]', DIR_NONSENSE);
      await page.waitForFunction(() => { const e = document.querySelector('[data-dc-kosong]'); return e && !e.hidden; }, null, { timeout: 5000 }).catch(() => {});
      const o = await page.evaluate(() => ({ empty: !!document.querySelector('[data-dc-kosong]')?.getBoundingClientRect().height, links: document.querySelectorAll('[data-dc-hasil] a').length, status: document.querySelector('[data-dc-status]')?.textContent?.trim() || '' }));
      record('direktori-search', DIR_NONSENSE, o.empty && o.links === 0, JSON.stringify(o), '/direktori/', 'nonsense query shows the empty-result message and no results', SRC_C);
    } catch (e) { record('direktori-search', DIR_NONSENSE, false, 'ERROR ' + e.message, '/direktori/', 'empty-result case threw', SRC_C); }
  } finally { await ctx.close(); }
  // JavaScript off: no filter form, every row; search fallback links visible.
  const nctx = await newCtx({ viewport: { width: 390, height: 900 }, javaScriptEnabled: false });
  const np = await nctx.newPage();
  try {
    await np.goto(base + DIR_LIST);
    const s = await np.evaluate(rowState, `#${target}`);
    record('direktori-filter', 'js off', !s.formShown && s.shown === total && total > 0, `form shown=${s.formShown}; rows shown ${s.shown} of ${total}`, DIR_LIST, 'JS off: filter form hidden and every row shown', SRC_F);
    await np.goto(base + '/direktori/');
    const o = await np.evaluate(() => { const links = [...document.querySelectorAll('.dc-alt a[href]')].filter((a) => a.getBoundingClientRect().height > 0).map((a) => a.getAttribute('href')); return links; });
    record('direktori-search', 'js off', o.length >= 2 && o.includes('/direktori/syarikat/'), `visible fallback links: ${o.join(', ') || 'none'}`, '/direktori/', 'JS off: search fallback links visible', SRC_C);
  } catch (e) { record('direktori-filter', 'js off', false, 'ERROR ' + e.message, DIR_LIST, 'JS-off case threw', SRC_F); }
  finally { await nctx.close(); }
  // Search index: valid JSON, counts equal src/data/direktori/meta.json.
  try {
    const counts = JSON.parse(fs.readFileSync(path.join(REPO, 'src/data/direktori/meta.json'), 'utf8')).counts;
    const res = await fetch(base + '/direktori/cari.json');
    const j = JSON.parse(await res.text());
    const got = { products: j.p?.length, insurers: j.i?.length, funds: j.f?.length };
    const want = { products: counts.products, insurers: counts.insurers, funds: counts.ilp_funds };
    record('direktori-index', '/direktori/cari.json', res.ok && JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`, '/direktori/cari.json', 'search index counts equal meta.json', 'src/pages/direktori/cari.json.ts');
  } catch (e) { record('direktori-index', '/direktori/cari.json', false, 'ERROR ' + e.message, '/direktori/cari.json', 'search index is not valid JSON or not served', 'src/pages/direktori/cari.json.ts'); }
  const d = r.cases.filter((c) => c.tool.startsWith('direktori-'));
  r.info = `directory cases: ${d.filter((c) => c.ok).length} of ${d.length} pass (filter, search, index)`;
}

export async function browserChecks({ DIST, REPO, pages, directory = null, want }) {
  const names = { 6: 'Layout (320/390/1280)', 7: 'First screen at 390×844', 8: 'NCD control', 9: 'Calculators and directory controls', 10: 'Console and requests' };
  const R = Object.fromEntries([6, 7, 8, 9, 10].filter(want).map((n) => [n, mk(n, names[n])]));
  const pw = loadPlaywright(REPO);
  const exe = process.env.CHROME_PATH || DEFAULT_CHROME;
  if (!pw || !fs.existsSync(exe)) { for (const r of Object.values(R)) r.skipped = `SKIPPED: ${!pw ? 'playwright-core not found' : 'no Chromium at ' + exe}`; return Object.values(R); }
  let srv, browser;
  const selSrc = SEL.toString();
  const newCtx = async (opts = {}) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', ...opts });
    await ctx.route((u) => BLOCK.test(u.toString()), (r) => r.abort());
    return ctx;
  };
  const content = pages.filter((u) => u !== '/404.html');
  let base;
  try {
    // Server and browser lifetimes sit inside the try, so a failed launch still closes the server.
    srv = await serve(DIST);
    base = `http://127.0.0.1:${srv.address().port}`;
    browser = await pw.chromium.launch({ executablePath: exe });
    // ---- 6 + 10: every page at three widths (directory: the sample from lib.mjs directorySample) ----
    if (R[6] || R[10]) {
      const ctxs = await Promise.all([320, 390, 1280].map((w) => newCtx({ viewport: { width: w, height: 900 } })));
      const targetAgg = {};
      const smallAgg = {};
      const visit = directory ? content.filter((u) => !u.startsWith('/direktori/') || directory.keep.has(u)) : content;
      if (directory) {
        const nDir = visit.filter((u) => u.startsWith('/direktori/')).length;
        const info = `directory: ${nDir} of ${directory.total} pages visited (${directory.all ? 'DIRECTORY_SAMPLE=all' : `every non-product page + ${directory.sampledProducts} of ${directory.products} product pages; DIRECTORY_SAMPLE=all visits all`}); ${visit.length - nDir} other pages`;
        for (const n of [6, 10]) if (R[n]) R[n].info = info;
      }
      const t6 = Date.now();
      await pool(visit.flatMap((u) => [0, 1, 2].map((i) => [u, i])), 6, async ([u, i]) => {
        const w = [320, 390, 1280][i];
        const page = await ctxs[i].newPage();
        const errs = [];
        if (i === 2) {
          page.on('pageerror', (e) => errs.push('pageerror: ' + e.message.slice(0, 160)));
          page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|net::ERR_BLOCKED|Failed to load resource: net::ERR/.test(m.text())) errs.push('console: ' + m.text().slice(0, 160)); });
          page.on('requestfailed', (q) => { if (q.url().startsWith(base)) errs.push('requestfailed: ' + q.url().replace(base, '')); });
          page.on('response', (s) => { if (s.url().startsWith(base) && s.status() >= 400) errs.push(`HTTP ${s.status()}: ${s.url().replace(base, '')}`); });
        }
        try {
          await page.goto(base + u, { waitUntil: 'load' });
          if (R[6]) {
            const o = await page.evaluate(probeLayout, { w, touch: w === 390, selSrc });
            const bad = [];
            if (o.overflow > 0) bad.push({ page: u, width: w, check: 'horizontal page overflow', value: `${o.overflow}px` });
            if (o.wide.length) bad.push({ page: u, width: w, check: 'element wider than viewport', value: o.wide.slice(0, 5).join(' | ') + (o.wide.length > 5 ? ` (+${o.wide.length - 5})` : '') });
            for (const [k, n] of Object.entries(o.small)) { smallAgg[k] = smallAgg[k] || { n: 0, pages: new Set(), widths: new Set() }; smallAgg[k].n += n; smallAgg[k].pages.add(u); smallAgg[k].widths.add(w); }
            for (const [k, n] of Object.entries(o.targets)) { targetAgg[k] = targetAgg[k] || { n: 0, pages: new Set() }; targetAgg[k].n += n; targetAgg[k].pages.add(u); }
            if (bad.length) R[6].fails.push(...bad); else R[6].passes++;
          }
          if (R[10] && i === 2) { await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {}); if (errs.length) R[10].fails.push(...[...new Set(errs)].map((e) => ({ page: u, check: 'console/request', value: e }))); else R[10].passes++; }
        } catch (e) { (R[6] || R[10]).fails.push({ page: u, width: w, check: 'load error', value: String(e.message).slice(0, 160) }); }
        await page.close();
      });
      if (R[6]) {
        for (const [k, v] of Object.entries(smallAgg).sort((a, b) => b[1].pages.size - a[1].pages.size)) R[6].fails.push({ page: [...v.pages].slice(0, 3).join(', ') + (v.pages.size > 3 ? ` (+${v.pages.size - 3} pages)` : ''), check: 'font under 14px', value: `${k} ×${v.n} at ${[...v.widths].join('/')}` });
        for (const [k, v] of Object.entries(targetAgg).sort((a, b) => b[1].n - a[1].n)) R[6].warns.push({ check: 'target under 44×44 at 390', value: `${k}: ${v.n} on ${v.pages.size} pages`, page: [...v.pages][0] });
      }
      await Promise.all(ctxs.map((c) => c.close()));
      for (const n of [6, 10]) if (R[n]) R[n].runtimeSec = Math.round((Date.now() - t6) / 100) / 10; // checks 6 and 10 share one pass
      for (const n of [6, 10]) if (R[n]) R[n].info = `${R[n].info ? R[n].info + '; ' : ''}6+10 pass ${R[n].runtimeSec}s`;
    }

    // ---- 7: first screen per template family ----
    if (R[7]) {
      const ctx = await newCtx({ viewport: { width: 390, height: 844 } });
      const fam = (u) => (u === '/' ? '(home)' : u.split('/').filter(Boolean).length > 1 ? u.split('/')[1] + '/*' : u.split('/')[1]);
      const reps = new Map();
      for (const u of content) { if (u.startsWith('/direktori/')) continue; if (/^\/car-insurance\/[^/]+\/$/.test(u) || u === '/') { reps.set(u, u); continue; } const f = fam(u); if (![...reps.values()].includes(f)) reps.set(u, f); }
      // Directory: one page per template family (a single "direktori/*" family would cover only one template).
      const firstOf = (re) => content.find((u) => re.test(u));
      const dirReps = [
        ['direktori: hub', '/direktori/'], ['direktori: category list', '/direktori/kad-perubatan/'],
        ['direktori: takaful sub-list', '/direktori/kad-perubatan/takaful/'], ['direktori: product', '/direktori/kad-perubatan/aia-a-life-mediflex/'],
        ['direktori: entity', firstOf(/^\/direktori\/syarikat\/[^/]+\/$/)], ['direktori: brand contact', firstOf(/^\/direktori\/talian\/[^/]+\/$/)],
        ['direktori: fund list', '/direktori/dana-ilp/'], ['direktori: scheme list', '/direktori/epf-i-lindung/'],
      ];
      if (content.some((u) => u.startsWith('/direktori/'))) for (const [f, u] of dirReps) { if (u && content.includes(u)) reps.set(u, f); else R[7].fails.push({ page: u || f, check: 'directory template representative not built', value: f }); }
      const page = await ctx.newPage();
      await page.goto(base + '/');
      const homeH1 = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.ea-h1') || document.querySelector('h1')).fontSize));
      R[7].info = `homepage .ea-h1 at 390 = ${homeH1}px; ${reps.size} pages probed`;
      const h1Table = {};
      for (const [u, f] of reps) {
        await page.goto(base + u);
        const o = await page.evaluate(probeFirstScreen, { H: 844, selSrc });
        const bad = [];
        const key = /^\/car-insurance\/[^/]+\/$/.test(u) ? 'car-insurance/<model>' : f;
        h1Table[key] = h1Table[key] || { px: new Set(), rules: o.h1rules, page: u };
        h1Table[key].px.add(o.h1px);
        if (o.h1px !== homeH1) bad.push({ check: 'phone H1 size differs from homepage ea-h1', value: `${o.h1px}px (home ${homeH1}px); h1.class="${o.h1class}"; rules: ${o.h1rules.join(' ; ')}` });
        if (o.answerTop == null) R[7].warns.push({ page: u, check: 'no answer box (.mod/.mod-bar, PageAnswer, price block)' });
        else if (o.answerTop >= 844) bad.push({ check: 'answer box starts below first screen', value: `${o.answerSel} top=${o.answerTop}` });
        if (/^\/car-insurance\/[^/]+\/$/.test(u)) {
          if (o.btnBottoms.length < 2) bad.push({ check: 'model page: expected 2 buttons', value: o.btnBottoms.length });
          else if (o.btnBottoms.some((b) => b > 844)) bad.push({ check: 'model page: button ends below 844', value: o.btnBottoms.join(',') });
          if (o.price && (o.price[0] < 8 || o.price[1] > o.price[2] - 8)) bad.push({ check: 'model page: price touches the screen edge', value: `left ${o.price[0]} right ${o.price[1]} of ${o.price[2]}` });
        }
        if (o.magenta.length > 3) R[7].warns.push({ page: u, check: 'more than 3 magenta fills in first screen', value: `${o.magenta.length}: ${o.magenta.join(' | ')}` });
        (R[7].magenta = R[7].magenta || {})[u] = o.magenta.length;
        if (bad.length) R[7].fails.push(...bad.map((b) => ({ page: u, ...b }))); else R[7].passes++;
      }
      R[7].h1Table = Object.fromEntries(Object.entries(h1Table).map(([k, v]) => [k, { px: [...v.px], page: v.page, rules: v.rules }]));
      await ctx.close();
    }

    // ---- 8: NCD control ----
    // JavaScript off: every model page and the homepage, all six steps (CSS shows each step's data attribute).
    // JavaScript on: four representative pages, all six steps, plus the logo knob. Expected values come from
    // car-models.json through the site's own carSteps(); the rendered price is waited for, not slept on.
    if (R[8]) {
      const h = await siteHelpers(REPO);
      const models = JSON.parse(fs.readFileSync(path.join(REPO, 'src/data/car-models.json'), 'utf8'));
      const bySlug = Object.fromEntries(models.map((m) => [m.slug, m]));
      const all = ['/', ...models.map((m) => `/car-insurance/${m.slug}/`)];
      const jsTargets = ['/', '/car-insurance/perodua-axia/', '/car-insurance/honda-civic/', '/car-insurance/mercedes-c-class/'];
      const ORDER = ['25', '0', '30', '38', '45', '55']; // start away from 55, so every step (55 included) is a change
      const shownPrice = (w) => { const el = document.querySelector('[data-ea] .ea-pnum'); if (!el) return false; const pv = el.querySelector('.pv'); const a = getComputedStyle(el, '::after').content; const v = pv && getComputedStyle(pv).display !== 'none' ? pv.textContent.trim() : (a || '').replace(/^"|"$/g, ''); return v === w; };
      for (const js of [false, true]) {
        const ctx = await newCtx({ viewport: { width: 390, height: 844 }, javaScriptEnabled: js }); // fresh storage
        await pool(js ? jsTargets : all, 4, async (u) => {
          const page = await ctx.newPage();
          try {
            await page.goto(base + u);
            const o0 = await page.evaluate(probePx);
            const m = bySlug[o0.slug];
            if (!m) { R[8].fails.push({ page: u, js, check: 'no [data-ea] model slug' }); return; }
            const s = h.carSteps(m);
            let ok = true;
            for (const k of ORDER) {
              const before = js ? (await page.evaluate(probePx)).knobY : null;
              await page.check(`#ncd-${k}`, { force: true });
              const ex = { price: s.price[k], total: s.total[k] || null, save: s.saving[k] };
              await page.waitForFunction(shownPrice, ex.price, { timeout: 2000 }).catch(() => {});
              if (js) await page.waitForFunction((y) => { const n = document.querySelector('.ins-knob'); return !n || Math.round(n.getBoundingClientRect().top * 10) / 10 !== y; }, before, { timeout: 1500 }).catch(() => {});
              const o = await page.evaluate(probePx);
              for (const f of ['price', 'total', 'save']) if (ex[f] != null && o0[f] != null && o[f] !== ex[f]) { ok = false; R[8].fails.push({ page: u, js, step: k, check: `${f} at NCD ${k}%`, value: `got "${o[f]}" expected "${ex[f]}"`, source: 'src/components/edisi/steps.ts / ModelAnswer.astro / HomeAnswer.astro / edisi-answer.css' }); }
              if (o.multi) { ok = false; R[8].fails.push({ page: u, js, step: k, check: 'price element shows 0 or 2 values', value: `${o.multi} of ${o.nPx}`, source: 'src/styles/edisi-answer.css' }); }
              if (js && o.knobY === before) { ok = false; R[8].fails.push({ page: u, js, step: k, check: 'logo dot did not move with the step', value: `y ${o.knobY}`, source: 'src/scripts/edisi-logo.ts' }); }
            }
            if (ok) R[8].passes++;
          } catch (e) { R[8].fails.push({ page: u, js, check: 'load error', value: String(e.message).slice(0, 160) }); }
          finally { await page.close(); }
        });
        await ctx.close();
      }
      R[8].info = `${all.length} pages × 6 steps without JavaScript, ${jsTargets.length} × 6 with`;
    }

    // ---- 9: calculators ----
    if (R[9]) {
      const ctx = await newCtx({ viewport: { width: 1280, height: 900 } });
      const page = await ctx.newPage();
      R[9].cases = [];
      for (const c of CALC) {
        let got;
        try { got = await runCalc(page, base, c); } catch (e) { got = 'ERROR ' + String(e.message).slice(0, 120); }
        const ok = c.expect.every((x) => got.includes(x));
        R[9].cases.push({ tool: c.tool, in: c.in, ok, got: got.slice(0, 160) });
        if (ok) R[9].passes++; else R[9].fails.push({ page: '/tools/', check: `calculator ${c.tool} ${c.in.join(',')}`, value: `expected ${c.expect.join(' & ')}; got "${got.slice(0, 140)}"`, source: 'src/pages/tools/**' });
      }
      for (const [ncdPage, word] of NCD_PAGES) {
        await page.evaluate(() => localStorage.clear());
        await page.goto(base + ncdPage);
        const ncd0 = await page.evaluate((w) => ({ checked: document.querySelector('#ncd-selector input:checked')?.value, ex: [...document.querySelectorAll('#ncd-selector .mk-c, #ncd-selector [data-ex]')].some((e) => e.getBoundingClientRect().width && new RegExp(w).test(e.textContent)) }), word);
        if (ncd0.checked === '55' && ncd0.ex) R[9].passes++; else R[9].fails.push({ page: ncdPage, check: `opens at 55% with a labelled example ("${word}")`, value: JSON.stringify(ncd0), source: `src/pages${ncdPage}index.astro` });
      }
      for (const rtPage of RT_PAGES) for (const [v, exp] of CC) {
        await page.goto(base + rtPage);
        await page.fill('#engine-cc', v);
        await page.click('#roadtax-form button[type=submit]');
        await page.waitForFunction(() => (document.querySelector('#engine-cc-understood')?.textContent || '').trim() || (document.querySelector('#roadtax-value')?.textContent || '').trim(), null, { timeout: 2000 }).catch(() => {});
        const und = clean(await page.textContent('#engine-cc-understood').catch(() => ''));
        const val = clean(await page.textContent('#roadtax-value').catch(() => ''));
        const ok = exp ? und.includes(exp) && /RM\s?\d/.test(val) : !/RM\s?\d/.test(val);
        if (ok) R[9].passes++; else R[9].fails.push({ page: rtPage, check: `engine-size parser "${v}"`, value: `expected ${exp || 'rejected'}; understood "${und}" value "${val}"`, source: `src/pages${rtPage}index.astro, src/lib/roadtax.ts` });
        R[9].cases.push({ tool: rtPage.startsWith('/en/') ? 'cc-parser-en' : 'cc-parser', in: [v], ok, got: `${und} | ${val}`.slice(0, 160) });
      }
      // EV: rejected inputs (no amount, a message under the input), and a result that clears when the input changes.
      const evState = () => page.evaluate(() => ({ val: document.querySelector('#ev-value')?.textContent ?? '', hidden: !!document.querySelector('#ev-result')?.classList.contains('hidden'), msg: document.querySelector('#ev-kw-msg')?.textContent?.trim() ?? '' }));
      for (const v of EV_REJECT) {
        await page.goto(base + '/tools/kalkulator-roadtax-ev/');
        await page.fill('#ev-kw', v);
        await page.click('#ev-form button[type=submit]');
        await page.waitForFunction(() => (document.querySelector('#ev-kw-msg')?.textContent || '').trim() || (document.querySelector('#ev-value')?.textContent || '').trim(), null, { timeout: 2000 }).catch(() => {});
        const st = await evState();
        const ok = !/RM\s?\d/.test(st.val) && st.hidden && st.msg.length > 0;
        if (ok) R[9].passes++; else R[9].fails.push({ page: '/tools/kalkulator-roadtax-ev/', check: `EV input "${v}" rejected`, value: JSON.stringify(st), source: 'src/pages/tools/kalkulator-roadtax-ev/index.astro' });
        R[9].cases.push({ tool: 'ev-reject', in: [v], ok, got: JSON.stringify(st).slice(0, 160) });
      }
      {
        await page.goto(base + '/tools/kalkulator-roadtax-ev/');
        await page.fill('#ev-kw', '130');
        await page.click('#ev-form button[type=submit]');
        await page.waitForFunction(() => /RM120/.test(document.querySelector('#ev-value')?.textContent || ''), null, { timeout: 4000 }).catch(() => {});
        const before = clean(await page.textContent('#ev-value'));
        await page.type('#ev-kw', '0');
        await page.waitForFunction(() => !!document.querySelector('#ev-result')?.classList.contains('hidden'), null, { timeout: 2000 }).catch(() => {});
        const st = await evState();
        const ok = before.includes('RM120') && st.hidden && !/RM\s?\d/.test(st.val);
        if (ok) R[9].passes++; else R[9].fails.push({ page: '/tools/kalkulator-roadtax-ev/', check: 'EV stale result cleared when the input changes', value: `before "${before}" after ${JSON.stringify(st)}`, source: 'src/pages/tools/kalkulator-roadtax-ev/index.astro' });
        R[9].cases.push({ tool: 'ev-stale', in: ['130', '1300'], ok, got: `${before} | ${JSON.stringify(st)}`.slice(0, 160) });
      }
      await ctx.close();
      const nctx = await newCtx({ viewport: { width: 390, height: 900 }, javaScriptEnabled: false });
      const np = await nctx.newPage();
      let navs = 0; np.on('framenavigated', (f) => { if (f === np.mainFrame()) navs++; });
      for (const [slug, form] of Object.entries(TOOLS)) {
        await np.goto(base + slug);
        navs = 0;
        const notice = await np.evaluate(() => /JavaScript/i.test(document.body.innerText));
        const btn = await np.$(`${form.split(',')[0]} button[type=submit], ${form.split(',').pop().trim()} button[type=submit]`);
        if (btn && (await btn.isVisible())) { await btn.click({ timeout: 2000 }).catch(() => {}); await np.waitForEvent('framenavigated', { timeout: 600 }).catch(() => {}); /* a navigation would be the failure */ }
        const url = np.url();
        if (notice && navs === 0 && url === base + slug) R[9].passes++;
        else R[9].fails.push({ page: slug, check: 'JS off: notice shown and submit does not navigate', value: `notice=${notice} navigations=${navs} url=${url.replace(base, '')}`, source: `src/pages${slug}index.astro` });
      }
      // EV with JavaScript off: the full table (97 bands + the open top band) is the fallback.
      await np.goto(base + '/tools/kalkulator-roadtax-ev/');
      const evRows = await np.evaluate(() => document.querySelectorAll('.ev-table-box tbody tr').length);
      if (evRows === 98) R[9].passes++; else R[9].fails.push({ page: '/tools/kalkulator-roadtax-ev/', check: 'JS off: 98-row EV table present', value: `rows=${evRows}`, source: 'src/pages/tools/kalkulator-roadtax-ev/index.astro' });
      await nctx.close();
      if (pages.some((u) => u.startsWith('/direktori/'))) await directoryCases({ newCtx, base, DIST, REPO, r: R[9] });
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (srv) srv.close();
  }
  return Object.values(R);
}
