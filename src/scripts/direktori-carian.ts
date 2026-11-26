// Instant search for the directory (components/direktori/Carian.astro).
// The index (/direktori/cari.json, built by pages/direktori/cari.json.ts) is fetched on first focus, not on load.
// A record matches when every query token is the prefix of a word in its searchable text. Rank: all tokens in
// the name, then in name + insurer, then anywhere (hidden text included); shorter names first within a rank.
// Results are plain links in groups (Pelan, Syarikat, Dana); a polite live region states the counts.
// ?q= prefills and runs the search; the URL follows the field through history.replaceState.
import { track } from '../lib/track';

type Kat = [slug: string, label: string, name: string];
type Ins = [slug: string, legal: string, group: number, subBrands: string, licence: string];
type Prod = [id: string, name: string, group: number, kat: number, takaful: 0 | 1, hidden: string];
type Fund = [name: string, group: number, asset: string, risk: string, shariah: 0 | 1, url: string];
interface Index { k: Kat[]; g: string[]; i: Ins[]; p: Prod[]; f: Fund[] }

interface Rec {
  name: string;
  sub: string;
  href: string;
  external: boolean;
  /** Word lists: name; name + insurer; everything. */
  w0: string[];
  w1: string[];
  w2: string[];
}

const MAX = 6;
const DEBOUNCE = 120;
const TRACK_DELAY = 1500;

// Malay words readers type, mapped to the English words in the dataset (and the other way where useful).
const ALIAS: Record<string, string[]> = {
  denggi: ['dengue'],
  banjir: ['flood'],
  kanser: ['cancer'],
  kereta: ['car', 'motor'],
  motosikal: ['motorcycle'],
  perjalanan: ['travel'],
  rumah: ['home', 'house'],
  hibah: ['hibah'],
  tabarru: ['tabarru'],
  syariah: ['shariah'],
  ekuiti: ['equity'],
  bon: ['bond'],
  kemalangan: ['accident'],
  hospital: ['hospital'],
  perubatan: ['medical'],
  kematian: ['death'],
};

const normalise = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const words = (...parts: string[]) => normalise(parts.join(' ')).split(' ').filter(Boolean);

function build(index: Index): { pelan: Rec[]; syarikat: Rec[]; dana: Rec[] } {
  const kat = index.k;
  const group = (n: number) => index.g[n] ?? '';
  const pelan = index.p.map(([id, name, g, k, takaful, hidden]) => {
    const [slug, label, en] = kat[k] ?? ['', '', ''];
    const insurer = group(g);
    const w0 = words(name);
    const w1 = w0.concat(words(insurer));
    return {
      name,
      sub: [insurer, label, takaful ? 'Takaful' : ''].filter(Boolean).join(' · '),
      href: `/direktori/${slug}/${id}/`,
      external: false,
      w0, w1,
      w2: w1.concat(words(label, en, takaful ? 'takaful' : 'konvensional'), hidden ? hidden.split(' ') : []),
    };
  });
  const syarikat = index.i.map(([slug, legal, g, subBrands, licence]) => {
    const w0 = words(legal);
    const w1 = w0.concat(words(group(g), subBrands));
    return {
      name: legal,
      sub: [group(g), subBrands].filter(Boolean).join(' · '),
      href: `/direktori/syarikat/${slug}/`,
      external: false,
      w0, w1,
      w2: w1.concat(words(licence, 'syarikat insurans')),
    };
  });
  const dana = index.f.map(([name, g, asset, risk, shariah, url]) => {
    const w0 = words(name);
    const w1 = w0.concat(words(group(g)));
    return {
      name,
      sub: [group(g), asset, risk ? `Risiko: ${risk}` : '', shariah ? 'Patuh Syariah' : ''].filter(Boolean).join(' · '),
      href: url,
      external: true,
      w0, w1,
      w2: w1.concat(words(asset, risk, shariah ? 'shariah syariah' : '', 'dana fund ilp')),
    };
  });
  return { pelan, syarikat, dana };
}

/** Each query token with its aliases: a token is satisfied when any variant prefixes a word. */
function tokens(query: string): string[][] {
  return words(query).map((t) => {
    const variants = new Set([t]);
    for (const [key, values] of Object.entries(ALIAS)) {
      if (key === t || (t.length >= 4 && key.startsWith(t))) values.forEach((v) => variants.add(v));
    }
    return [...variants];
  });
}

const hit = (list: string[], variants: string[]) => list.some((w) => variants.some((v) => w.startsWith(v)));
const all = (list: string[], toks: string[][]) => toks.every((variants) => hit(list, variants));

function search(records: Rec[], toks: string[][]): Rec[] {
  const ranked: { rec: Rec; rank: number }[] = [];
  for (const rec of records) {
    if (!all(rec.w2, toks)) continue;
    ranked.push({ rec, rank: all(rec.w0, toks) ? 0 : all(rec.w1, toks) ? 1 : 2 });
  }
  ranked.sort((a, b) => a.rank - b.rank || a.rec.name.length - b.rec.name.length || a.rec.name.localeCompare(b.rec.name));
  return ranked.map((r) => r.rec);
}

function setup(form: HTMLFormElement): void {
  const input = form.querySelector<HTMLInputElement>('input[type="search"]');
  const results = form.parentElement?.querySelector<HTMLElement>('[data-dc-hasil]');
  const status = form.parentElement?.querySelector<HTMLElement>('[data-dc-status]');
  const empty = form.parentElement?.querySelector<HTMLElement>('[data-dc-kosong]');
  if (!input || !results || !status || !empty) return;
  const src = form.dataset.src ?? '/direktori/cari.json';

  let data: ReturnType<typeof build> | null = null;
  let loading: Promise<void> | null = null;
  let timer = 0;
  let trackTimer = 0;
  let last = { length: 0, results: 0 };

  const load = () => {
    loading ??= fetch(src)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<Index>;
      })
      .then((index) => { data = build(index); })
      .catch(() => {
        loading = null;
        status.textContent = 'Carian tidak dapat dimuatkan. Buka senarai kategori di bawah.';
      });
    return loading;
  };

  const flushTrack = () => {
    window.clearTimeout(trackTimer);
    if (last.length) track('direktori_search', { query_length: last.length, results: last.results });
    last = { length: 0, results: 0 };
  };

  function group(label: string, noun: string, list: Rec[]): HTMLElement | null {
    if (!list.length) return null;
    const section = document.createElement('section');
    section.className = 'dc-g';
    const head = document.createElement('p');
    head.className = 'dc-gh';
    const title = document.createElement('span');
    title.textContent = label;
    const count = document.createElement('span');
    count.className = 'dc-gc';
    count.textContent = list.length > MAX ? `${list.length} ${noun} sepadan, ${MAX} yang pertama` : `${list.length} ${noun} sepadan`;
    head.append(title, ' ', count);
    const ul = document.createElement('ul');
    ul.className = 'dc-l';
    for (const rec of list.slice(0, MAX)) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = rec.href;
      if (rec.external) a.rel = 'noopener';
      const name = document.createElement('span');
      name.className = 'dc-n';
      name.lang = 'en';
      name.textContent = rec.name;
      const sub = document.createElement('span');
      sub.className = 'dc-s';
      sub.textContent = rec.external ? `${rec.sub} · Laman syarikat` : rec.sub;
      a.append(name, sub);
      li.append(a);
      ul.append(li);
    }
    section.append(head, ul);
    return section;
  }

  function writeQuery(q: string): void {
    const params = new URLSearchParams(window.location.search);
    if (q) params.set('q', q);
    else params.delete('q');
    const query = params.toString();
    history.replaceState(history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
  }

  // The query goes into the URL only when the reader submits it. Writing it on every keystroke would put the
  // search text into analytics through the page URL; the event itself carries only a length and a count.
  function run(): void {
    const q = input!.value.trim();
    results!.replaceChildren();
    empty!.hidden = true;
    if (!q) {
      status!.textContent = '';
      return;
    }
    if (!data) return;
    const toks = tokens(q);
    // A query with no letters or digits (punctuation, emoji) has no tokens; without this it would match everything.
    if (!toks.length) {
      status!.textContent = `Tiada hasil untuk "${q}".`;
      empty!.hidden = false;
      return;
    }
    const pelan = search(data.pelan, toks);
    const syarikat = search(data.syarikat, toks);
    const dana = search(data.dana, toks);
    const total = pelan.length + syarikat.length + dana.length;
    if (total === 0) {
      status!.textContent = `Tiada hasil untuk "${q}".`;
      empty!.hidden = false;
    } else {
      status!.textContent = `${total} hasil: ${pelan.length} pelan, ${syarikat.length} syarikat, ${dana.length} dana.`;
      for (const node of [group('Pelan', 'pelan', pelan), group('Syarikat', 'syarikat', syarikat), group('Dana', 'dana', dana)]) {
        if (node) results!.append(node);
      }
    }
    last = { length: q.length, results: total };
    window.clearTimeout(trackTimer);
    trackTimer = window.setTimeout(flushTrack, TRACK_DELAY);
  }

  input.addEventListener('focus', () => { void load(); }, { once: true });
  input.addEventListener('input', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (data) run();
      else void load().then(run);
    }, DEBOUNCE);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    window.clearTimeout(timer);
    void load().then(() => {
      run();
      writeQuery(input!.value.trim());
      flushTrack();
      // Enter opens the first result on this site; a fund result leads to the insurer's site and is never auto-opened.
      const first = [...results!.querySelectorAll<HTMLAnchorElement>('a[href]')].find((a) => a.origin === window.location.origin);
      if (first) window.location.assign(first.href);
    });
  });
  window.addEventListener('pagehide', flushTrack);

  const initial = new URLSearchParams(window.location.search).get('q')?.trim();
  if (initial) {
    input.value = initial;
    void load().then(run);
  }
}

export function initCarian(): void {
  document.querySelectorAll<HTMLFormElement>('form[data-dc-carian]').forEach(setup);
}
