import { afterAll, beforeAll, expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const dist = mkdtempSync(join(tmpdir(), 'insurans-gate-'));
const words = (count, prefix) => Array.from({length: count}, (_, i) => prefix + i).join(' ');
const loader = '<script src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"></script>';
let pages;
function page(url, content, head = '') {
  const file = join(dist, url, 'index.html');
  mkdirSync(dirname(file), {recursive: true});
  writeFileSync(file, head + '<main>' + content + '</main>');
}

beforeAll(() => {
  const extra = ['nav', 'footer', 'header', 'script', 'style', 'svg', 'noscript', 'template']
    .map(tag => '<' + tag + '>excluded text</' + tag + '>').join('');
  page('/', words(699, 'a') + extra + '<!-- excluded too -->', loader);
  page('/about/', words(700, 'b'), '<!--' + loader + '-->');
  page('/guides/missing/', '', loader + words(800, 'outside'));
  page('/negeri/test/', words(800, 'state'), '<meta content="noindex, follow" name="robots">');
  page('/old/', words(800, 'old'), '<meta http-equiv="refresh" content="0;url=/">');

  // A shared prefix of n words has n - 4 common 5-grams. Each suffix adds 338.
  for (const [family, n] of [['equal', 368], ['under', 367], ['over', 369]]) {
    page('/' + family + '/a/', words(n, 'shared') + ' ' + words(338, 'x'), loader);
    page('/' + family + '/b/', words(n, 'shared') + ' ' + words(338, 'y'));
  }
  page('/tools/original/', words(701, 'same'), loader);
  page('/en/tools/duplicate/', words(701, 'same'));
  page('/companies/other/', words(701, 'same'));
  const output = execFileSync('python3', ['scripts/ads-gate-audit.py', dist, '-'], {encoding: 'utf8'});
  pages = new Map(Object.values(JSON.parse(output)).flat().map(row => [row.url, row]));
});
afterAll(() => rmSync(dist, {recursive: true, force: true}));

test('only main content counts and 700 words passes', () => {
  expect(pages.get('/')).toMatchObject({words: 699, gatefail: true, ads: true});
  expect(pages.get('/about/')).toMatchObject({words: 700, gatefail: false, ads: false});
  expect(pages.get('/guides/missing/')).toMatchObject({words: 0, gatefail: true});
});
test('a noindex or redirect remains ineligible regardless of length', () => {
  expect(pages.get('/negeri/test/')).toMatchObject({noindex: true, gatefail: true});
  expect(pages.get('/old/')).toMatchObject({redirect: true, gatefail: true});
});
test('similarity must be strictly below 0.35 before rounding, even against an ad-free sibling', () => {
  expect(pages.get('/equal/a/')).toMatchObject({jmax: 0.35, gatefail: true, nearestUrl: '/equal/b/'});
  expect(pages.get('/under/a/').gatefail).toBe(false);
  expect(pages.get('/over/a/').gatefail).toBe(true);
});
test('compare tool siblings across languages but not with other families', () => {
  expect(pages.get('/tools/original/')).toMatchObject({jmax: 1, gatefail: true, nearestUrl: '/en/tools/duplicate/'});
  expect(pages.get('/companies/other/')).toMatchObject({jmax: 0, gatefail: false});
});
