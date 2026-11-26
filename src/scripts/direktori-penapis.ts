// Filter and sort bar for /direktori/ list pages (components/direktori/Penapis.astro).
// The table is fully rendered on the server; this script only hides rows (data-dj-hidden) and reorders them.
// Controls are read from the form itself:
//   input[type=checkbox][name=K]        keeps rows whose data-K is "1" (a feature that was detected)
//   select[data-dp-filter][name=K]      data-match="min": data-K >= value (an empty data-K never matches);
//                                       otherwise data-K must equal the value
//   select[name=susun]                  option data-type="num" sorts by data-<value>, high to low (low to high
//                                       with data-order="asc"), empty last;
//                                       "nama" is the server order, "syarikat" sorts by the insurer under the name
// State is kept in the query string (history.replaceState) and restored on load.
import { track } from '../lib/track';

const SORT = 'susun';
const DEFAULT_SORT = 'nama';

function setup(form: HTMLFormElement): void {
  const table = document.getElementById(form.dataset.target ?? '');
  const tbody = table instanceof HTMLTableElement ? table.tBodies[0] : null;
  if (!tbody) return;

  const original = Array.from(tbody.querySelectorAll<HTMLTableRowElement>('tr[data-dj-row]'));
  const total = original.length;
  const kategori = form.dataset.kategori ?? '';
  const noun = form.dataset.noun ?? 'pelan';
  const kira = form.querySelector<HTMLElement>('[data-dj-kira]');
  const checks = Array.from(form.querySelectorAll<HTMLInputElement>('input[type="checkbox"][name]'));
  const selects = Array.from(form.querySelectorAll<HTMLSelectElement>('select[data-dp-filter][name]'));
  const sort = form.querySelector<HTMLSelectElement>(`select[name="${SORT}"]`);
  const collator = new Intl.Collator('ms', { sensitivity: 'base', numeric: true });
  const position = new Map(original.map((row, index) => [row, index]));

  const text = (row: HTMLTableRowElement, selector: string) => row.querySelector(selector)?.textContent?.trim() ?? '';
  const nameOf = (row: HTMLTableRowElement) => text(row, '.dj-name a, .dj-name strong');
  const insurerOf = (row: HTMLTableRowElement) => text(row, '.dj-sub');

  function matches(row: HTMLTableRowElement): boolean {
    for (const check of checks) {
      if (check.checked && row.getAttribute(`data-${check.name}`) !== '1') return false;
    }
    for (const select of selects) {
      if (!select.value) continue;
      const value = row.getAttribute(`data-${select.name}`) ?? '';
      if (select.dataset.match === 'min') {
        if (value === '') return false;
        const n = Number(value);
        if (!Number.isFinite(n) || n < Number(select.value)) return false;
      } else if (value !== select.value) {
        return false;
      }
    }
    return true;
  }

  function filter(): void {
    let shown = 0;
    for (const row of original) {
      const keep = matches(row);
      row.toggleAttribute('data-dj-hidden', !keep);
      if (keep) shown += 1;
    }
    if (kira) {
      kira.textContent = shown === total
        ? `Menunjukkan semua ${total} ${noun}`
        : shown === 0
          ? `Tiada ${noun} yang sepadan daripada ${total}. Buang satu penapis atau tekan Set semula.`
          : `Menunjukkan ${shown} daripada ${total} ${noun}`;
    }
  }

  function order(): void {
    const key = sort?.value || DEFAULT_SORT;
    const option = sort?.selectedOptions[0];
    let rows = original;
    if (key === 'syarikat') {
      rows = original.slice().sort((a, b) => collator.compare(insurerOf(a), insurerOf(b)) || collator.compare(nameOf(a), nameOf(b)));
    } else if (key !== DEFAULT_SORT && option?.dataset.type === 'num') {
      const num = (row: HTMLTableRowElement) => {
        const raw = row.getAttribute(`data-${key}`) ?? '';
        const n = raw === '' ? Number.NaN : Number(raw);
        return Number.isFinite(n) ? n : null;
      };
      const asc = option.dataset.order === 'asc';
      rows = original.slice().sort((a, b) => {
        const x = num(a);
        const y = num(b);
        if (x === null && y === null) return position.get(a)! - position.get(b)!;
        if (x === null) return 1;
        if (y === null) return -1;
        return (asc ? x - y : y - x) || position.get(a)! - position.get(b)!;
      });
    }
    tbody!.append(...rows);
  }

  function writeQuery(): void {
    const params = new URLSearchParams(window.location.search);
    for (const check of checks) {
      if (check.checked) params.set(check.name, '1');
      else params.delete(check.name);
    }
    for (const select of selects) {
      if (select.value) params.set(select.name, select.value);
      else params.delete(select.name);
    }
    if (sort && sort.value && sort.value !== DEFAULT_SORT) params.set(SORT, sort.value);
    else params.delete(SORT);
    const query = params.toString();
    history.replaceState(history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
  }

  function readQuery(): void {
    const params = new URLSearchParams(window.location.search);
    for (const check of checks) check.checked = params.get(check.name) === '1';
    for (const select of [...selects, ...(sort ? [sort] : [])]) {
      const value = params.get(select.name);
      if (value && Array.from(select.options).some((option) => option.value === value)) select.value = value;
    }
  }

  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('change', (event) => {
    const control = event.target;
    if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement) || !control.name) return;
    if (control.name === SORT) order();
    else filter();
    writeQuery();
    const value = control instanceof HTMLInputElement && control.type === 'checkbox' ? (control.checked ? '1' : '0') : control.value;
    track('direktori_filter', { kategori, filter: control.name, value });
  });
  // The reset event fires before the controls return to their defaults: act on the next task.
  form.addEventListener('reset', () => {
    window.setTimeout(() => {
      filter();
      order();
      writeQuery();
      track('direktori_filter', { kategori, filter: 'set_semula', value: '' });
    }, 0);
  });

  readQuery();
  filter();
  order();
  form.hidden = false;
}

export function initPenapis(): void {
  document.querySelectorAll<HTMLFormElement>('form[data-dj-penapis]').forEach(setup);
}
