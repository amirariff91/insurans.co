import { calcCarRoadtax, DUTY_FREE, isRoadtaxBody, isRoadtaxPlace, readEngineSize } from '../lib/roadtax';
import { track } from '../lib/track';
import type { VariantRow } from '../lib/vehicle-roadtax';

type Choice = Pick<VariantRow, 'id' | 'slug' | 'brand' | 'generation' | 'label' | 'cc' | 'body' | 'source' | 'checked'> & { model: string; places: string[] };
const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const num = (n: number) => n.toLocaleString('en-MY');
const money = (n: number) => 'RM ' + n.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function initRoadtax() {
  const form = el<HTMLFormElement>('roadtax-form');
  const en = document.documentElement.lang === 'en';
  const t = (ms: string, english: string) => en ? english : ms;
  const variants: Choice[] = JSON.parse(form.dataset.variants!);
  const brand = el<HTMLSelectElement>('rt-brand');
  const model = el<HTMLSelectElement>('rt-model');
  const variant = el<HTMLSelectElement>('rt-variant');
  const input = el<HTMLInputElement>('engine-cc');
  const diesel = el<HTMLInputElement>('rt-4wd');
  const error = el('roadtax-error');
  const note = el('roadtax-handoff-note');
  const amount = el('roadtax-value');
  const output = el('rt-output');
  const chart = output.querySelector<HTMLElement>('[data-regional]')!;
  const fallback = el<HTMLTextAreaElement>('rt-text');
  const modes = form.elements.namedItem('mode') as RadioNodeList;
  const bodies = form.elements.namedItem('body') as RadioNodeList;
  const regions = form.elements.namedItem('region') as RadioNodeList;
  const regionName = (place: string) => form.querySelector(`input[name=region][value="${place}"]`)!.parentElement!.textContent!.trim();
  const current = () => modes.value === 'model' ? variants.find(v => v.id === variant.value) : undefined;
  const log = (event: string, extra = {}) => track('roadtax_' + event, { page_lang: en ? 'en' : 'ms', mode: modes.value, ...extra });
  let shared: {text: string; url: string} | undefined;

  function clearResult() {
    shared = undefined;
    output.hidden = error.hidden = note.hidden = fallback.hidden = true;
    amount.textContent = el('engine-cc-understood').textContent = el('rt-feedback').textContent = '';
    fallback.value = '';
    form.querySelectorAll('[aria-invalid]').forEach(n => n.removeAttribute('aria-invalid'));
  }

  function showFields() {
    const manual = modes.value === 'manual';
    el('rt-vehicle').hidden = manual;
    el('rt-engine').hidden = el('rt-class').hidden = !manual && !current();
    el('rt-override').hidden = !current();
    el('rt-diesel').hidden = !manual || !['sabahSarawak', 'labuan'].includes(regions.value);
    if (el('rt-diesel').hidden) diesel.checked = false;
  }

  function chooseModel() {
    const models = new Map(variants.filter(v => v.brand === brand.value).map(v => [v.slug, v.model]));
    model.replaceChildren(new Option(t('Pilih model', 'Select model'), ''));
    models.forEach((name, slug) => model.add(new Option(name, slug)));
    chooseVariant();
  }

  function chooseVariant() {
    variant.replaceChildren(new Option(t('Pilih varian', 'Select variant'), ''));
    variant.disabled = !model.value;
    for (const v of variants.filter(v => v.slug === model.value)) {
      variant.add(new Option(v.label + ' · ' + v.generation, v.id));
    }
  }

  function fillEngine() {
    const v = current();
    input.value = v ? String(v.cc) : '';
    bodies.value = v?.body ?? 'saloon';
    showFields();
  }

  function fail(message: string, field: HTMLElement) {
    error.textContent = message;
    error.hidden = false;
    field.setAttribute('aria-invalid', 'true');
    field.focus();
  }

  function showRegions(vehicle: Choice | undefined, selected: string) {
    chart.hidden = !vehicle;
    if (!vehicle) return;
    const rates = new Map(vehicle.places.filter(isRoadtaxPlace).map(region =>
      [region, calcCarRoadtax(region, vehicle.body, vehicle.cc).rate] as const));
    const max = Math.max(1, ...rates.values());
    for (const row of chart.querySelectorAll<HTMLElement>('[data-region]')) {
      const region = row.dataset.region!;
      const rate = isRoadtaxPlace(region) ? rates.get(region) : undefined;
      row.hidden = rate == null;
      if (rate == null) continue;
      if (region === selected) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
      row.querySelector('strong')!.textContent = money(rate);
      row.querySelector('i')!.style.width = 100 * rate / max + '%';
    }
  }

  function calculate(intent: 'submit' | 'prefill' | 'region') {
    clearResult();
    const v = current();
    if (modes.value === 'model' && !v) {
      return fail(t('Pilih model dan varian, atau masukkan cc sendiri.', 'Choose a model and variant or enter your own cc.'), model.value ? variant : model);
    }
    const parsed = readEngineSize(input.value);
    if (parsed.kind === 'empty' || parsed.kind === 'invalid') {
      const msg = t('Masukkan cc mengikut geran, contohnya 1496.', 'Enter the cc shown on your geran, e.g. 1496.');
      return fail(msg, input);
    }
    const { cc } = parsed;
    const body = bodies.value;
    const place = regions.value;
    if (!isRoadtaxBody(body) || !isRoadtaxPlace(place) || (v && (!v.places.includes(place) || v.cc !== cc || v.body !== body))) {
      return fail(t('Semak wilayah atau kelas pada geran.', 'Check the region and class on your registration.'), input);
    }
    if (diesel.checked) return fail(t('Kadar ini tidak dinyatakan dalam jadual. Sila semak dengan JPJ Sabah.', 'This rate is unavailable. Check with JPJ Sabah.'), diesel);
    const w = calcCarRoadtax(place, body, cc);
    const { band } = w;
    const approximate = parsed.kind === 'litres';
    const capacity = num(cc) + 'cc';
    el('engine-cc-understood').textContent = approximate
      ? t('Anggaran ' + capacity + '. Sahkan cc sebenar pada VOC.', 'Estimated ' + capacity + '. Confirm the actual cc on your VOC.')
      : t('Kiraan untuk ', 'Using ') + capacity + '.';
    const title = v ? [v.brand, v.model, v.label, v.generation].join(' ') : t('Kiraan manual', 'Manual entry');
    const summary = [title, (approximate ? '≈ ' : '') + capacity, regionName(place),
      body === 'saloon' ? 'Saloon' : t('Bukan saloon','Non-saloon'), t('Individu', 'Individual')].join(' · ');
    const range = band.maxCc === 99999 ? '>' + num(band.minCc - 1) : band.minCc ? num(band.minCc) + '–' + num(band.maxCc) : '≤' + num(band.maxCc);
    const working = band.perCc ? money(band.base) + ' + ' + money(band.perCc) + ' × ' + num(w.extraCc) + 'cc = ' : t('kadar rata ', 'flat rate ');
    let detail = regionName(w.home) + ' · ' + range + 'cc. ' + working + money(w.homeRate) + '.';
    if (w.island === 'half') detail += ' ' + regionName(place) + ' · ' + DUTY_FREE.sharePct + '% × ' + money(w.homeRate) + ' = ' + money(w.rate) + '.';
    if (w.island === 'flat') detail += ' ' + regionName(place) + ' · ≤' + num(DUTY_FREE.flatMaxCc) + 'cc = ' + money(w.rate) + '.';
    if (w.rounded) detail += t(' Setengah sen dibundarkan ke atas.', ' Half a sen is rounded up.');
    el('roadtax-breakdown').textContent = detail;
    el('rt-summary').textContent = summary;
    showRegions(v, place);
    const link = el<HTMLAnchorElement>('rt-car');
    const spec = el<HTMLAnchorElement>('rt-spec');
    link.hidden = spec.hidden = !v;
    const comparison = el('rt-comparison');
    comparison.hidden = true;
    if (v) {
      link.href = '/car-insurance/' + v.slug + '/';
      link.textContent = t('Anggaran insurans ', 'Insurance estimate (BM) · ') + v.model + ' →';
      spec.href = v.source;
      spec.textContent = v.brand + ' (' + v.checked + ')';
      const other = variants.find(x => x.slug === v.slug && x.generation === v.generation && x.cc !== cc && x.places.includes(place));
      if (other) {
        comparison.textContent = t('Bandingkan dengan ', 'Compare with ') + other.label + ' (' + num(other.cc) + 'cc) · ' + money(calcCarRoadtax(place, other.body, other.cc).rate);
        comparison.hidden = false;
      }
    }
    // Never share arbitrary input, the incoming URL, a referrer or tracking parameters.
    const hash = v ? 'rt-' + v.id + ':' + place : 'cc-' + cc + ':' + body + ':' + place + (approximate ? ':litres' : '');
    shared = { text: t('Anggaran roadtax setahun ', 'Estimated annual road tax ') + money(w.rate) + ' · ' + summary,
      url: location.origin + location.pathname + '#' + hash };
    output.hidden = false;
    amount.textContent = money(w.rate);
    if (intent !== 'region') {
      const result = el('roadtax-result');
      result.focus({ preventScroll: true });
      result.scrollIntoView({ block: 'start' });
    }
    if (intent === 'submit') log('calculate', { region: place, body, model: v?.slug ?? null, variant: v?.id ?? null,
      band_min_cc: band.minCc, band_max_cc: band.maxCc });
  }

  function cleanHash() {
    if (/^#(rt|cc)-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-rt-pick]')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
      const car = variants.find(v => v.slug === link.dataset.rtPick);
      if (!car) return;
      event.preventDefault();
      cleanHash();
      clearResult();
      modes.value = 'model';
      brand.value = car.brand;
      chooseModel();
      model.value = car.slug;
      chooseVariant();
      fillEngine();
      log('model_selected', { model: car.slug });
      variant.focus({ preventScroll: true });
      el('calculator').scrollIntoView({ block: 'start' });
    });
  }
  form.addEventListener('submit', event => { event.preventDefault(); calculate('submit'); });
  form.addEventListener('reset', () => {
    cleanHash();
    clearResult();
    setTimeout(() => { chooseModel(); showFields(); input.focus(); }, 0);
  });
  form.addEventListener('input', event => {
    if (event.target !== input) return;
    clearResult();
    cleanHash();
    if (modes.value === 'model') {
      modes.value = 'manual';
      log('manual_mode');
      showFields();
    }
  });
  form.addEventListener('change', event => {
    const field = event.target as HTMLInputElement | HTMLSelectElement;
    if (field === input) return;
    const recalculate = !output.hidden;
    clearResult();
    cleanHash();
    if (field.name === 'mode') {
      if (modes.value === 'model') fillEngine();
      else log('manual_mode');
    } else if (field === brand) {
      chooseModel();
      fillEngine();
    } else if (field === model) {
      chooseVariant();
      fillEngine();
      if (model.value) log('model_selected', { model: model.value });
    } else if (field === variant) {
      fillEngine();
      if (variant.value) log('variant_selected', { model: model.value, variant: variant.value });
    } else if (field.name === 'body' && modes.value === 'model') {
      modes.value = 'manual';
      log('manual_mode');
    } else if (field.name === 'region') log('region_changed', { region: regions.value });
    showFields();
    if (field.name === 'region' && recalculate) calculate('region');
  });

  el('rt-switch').onclick = () => {
    clearResult();
    cleanHash();
    modes.value = 'model';
    chooseModel();
    fillEngine();
    model.focus();
  };
  el('rt-again').onclick = () => {
    clearResult();
    cleanHash();
    (current() ? variant : input).focus();
  };
  el('rt-ncd').onclick = () => log('ncd_clicked');
  el('rt-car').onclick = () => log('related_model_clicked', { model: current()?.slug });
  async function share(native: boolean) {
    const result = shared;
    if (!result) return;
    const text = result.text + '\n' + result.url;
    const feedback = el('rt-feedback');
    fallback.hidden = true;
    feedback.textContent = '';
    if (native && navigator.share) {
      try { await navigator.share(result); return; }
      catch (e) { if (e instanceof Error && e.name === 'AbortError') return; }
    }
    if (result !== shared) return;
    try {
      await navigator.clipboard.writeText(text);
      if (shared !== result) return;
      feedback.textContent = t('Keputusan dan pautan disalin.', 'Result and link copied.');
      log('result_copied');
    } catch {
      if (shared !== result) return;
      feedback.textContent = t('Salin teks di bawah.', 'Copy the text below.');
      fallback.hidden = false;
      fallback.value = text;
      fallback.select();
    }
  }
  el('rt-copy').onclick = () => share(false);
  el('rt-share').onclick = () => share(true);

  function invalidLink() {
    note.hidden = false;
    note.textContent = t('Pilihan dalam pautan tidak sah. Semak maklumat sebelum mengira.', 'Invalid link settings. Check the details before calculating.');
  }
  function restore(hash: string) {
    if (!/^#(rt|cc)-/.test(hash)) return;
    clearResult();
    const [key, a, b, unit] = hash.slice(1).split(':');
    const v = variants.find(v => 'rt-' + v.id === key);
    if (v && isRoadtaxPlace(a ?? 'semenanjung') && hash.split(':').length <= 2) {
      modes.value = 'model';
      regions.value = a ?? 'semenanjung';
      brand.value = v.brand;
      chooseModel();
      model.value = v.slug;
      chooseVariant();
      variant.value = v.id;
      fillEngine();
    } else if (/^#cc-\d{2,4}:[a-zA-Z]+:[a-zA-Z]+(:litres)?$/.test(hash) && isRoadtaxBody(a) && isRoadtaxPlace(b) && Number(key.slice(3)) >= 50) {
      modes.value = 'manual';
      bodies.value = a;
      regions.value = b;
      input.value = unit ? Number(key.slice(3)) / 1000 + 'L' : key.slice(3);
      showFields();
    } else { invalidLink(); note.scrollIntoView({ block: 'center' }); return; }
    calculate('prefill');
  }

  // The fragment points at an SSR row when scripting is disabled. Once the
  // form can handle it, prevent the browser scrolling back there after load.
  document.querySelectorAll('[data-list] tr[id^="rt-"]').forEach(row => row.removeAttribute('id'));
  chooseModel();
  showFields();
  if (/^#(rt|cc)-/.test(location.hash)) restore(location.hash);
  else {
    // Older links prefill the manual form without treating a visit as a calculation.
    const params = new URLSearchParams(location.search);
    const key = ['cc', 'engineCC', 'engineCc'].find(k => params.has(k));
    const size = key ? params.get(key)! : '';
    const place = params.get('region') ?? 'semenanjung';
    const body = params.get('body') ?? 'saloon';
    if (isRoadtaxPlace(place) && isRoadtaxBody(body) && (!key || ['cc','litres'].includes(readEngineSize(size).kind))) {
      regions.value = place;
      bodies.value = body;
      input.value = size;
      showFields();
    } else invalidLink();
  }
  window.addEventListener('hashchange', () => restore(location.hash));
  document.querySelector('[data-list]')?.addEventListener('click', event => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('[data-calculate]');
    if (!link || !(event instanceof MouseEvent) || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    restore(link.hash);
    history.replaceState(null, '', link.hash);
  });
}
