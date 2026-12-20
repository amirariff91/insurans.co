// Run on a fresh build. Use the same offline server and Playwright as check:site.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DEFAULT_CHROME, loadPlaywright, serve } from './browser.mjs';

const bm = '/tools/kalkulator-roadtax/';
const en = '/en/tools/road-tax-calculator/';
const pilots = ['axia','bezza','myvi'].map(name => '/car-insurance/perodua-' + name + '/');
const paths = [bm, en, ...pilots];
const site = 'https://insurans.co';
const sitemap = [...readFileSync('dist/sitemap-0.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
const pw = loadPlaywright(process.cwd());
assert(pw, 'Set PLAYWRIGHT_CORE as described in docs/checks.md');
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME_PATH || DEFAULT_CHROME });
const server = await serve(resolve('dist'));
const base = 'http://127.0.0.1:' + server.address().port;
const errors = [];
const shots = process.env.SHOTS;
async function context(js, width) {
  const ctx = await browser.newContext({
    viewport: {width, height: width < 400 ? 844 : 960}, reducedMotion:'reduce', javaScriptEnabled: js,
  });
  await ctx.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
  ctx.setDefaultTimeout(4000);
  ctx.on('page', p => p.on('pageerror', e => errors.push(e.message)));
  return ctx;
}
async function checkWidth(p) {
  assert(await p.evaluate(() => {
    const d = document.documentElement;
    const table = document.querySelector('.rt-scroll');
    return d.scrollWidth <= d.clientWidth && table.getBoundingClientRect().right <= d.clientWidth &&
      table.querySelector('table').scrollWidth <= table.scrollWidth+1;
  }), 'Overflow on ' + p.url() + ' at ' + p.viewportSize().width);
}
async function staticChecks() {
  const ctx = await context(false,360);
  const p = await ctx.newPage();
  const titles = new Set(), descriptions = new Set();
  let reference;
  for (const path of paths) {
    const tool = !pilots.includes(path);
    const url = site + path;
    assert.equal((await p.goto(base + path)).status(), 200);
    assert.deepEqual(sitemap.filter(u=>u.startsWith(url)),[url]);
    assert.equal(await p.locator('html').getAttribute('lang'), path === en ? 'en' : 'ms');
    assert.equal(await p.locator('h1').count(),1);
    assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'), url);
    assert.equal(await p.locator('meta[property="og:url"]').getAttribute('content'),url);
    assert.match(await p.locator('meta[name=robots]').getAttribute('content'),/^index, follow/);
    const title = await p.title();
    const desc = await p.locator('meta[name=description]').getAttribute('content');
    assert(title && desc && !titles.has(title) && !descriptions.has(desc));
    titles.add(title);
    descriptions.add(desc);
    const schemas = (await p.locator('script[type="application/ld+json"]').allTextContents()).map(s=>JSON.parse(s));
    assert(schemas.some(s=>s['@type'] === (tool ? 'WebApplication' : 'Article')));
    assert(schemas.some(s=>JSON.stringify(s).includes('"BreadcrumbList"')));
    const rows = await p.locator('[data-list] tbody tr').evaluateAll(rs => rs.map(r=>({
      slug:r.dataset.model, id:r.dataset.id, cc:r.cells[1].textContent.replaceAll(',',''),
      rates:[...r.querySelectorAll('td[data-place]')].map(td=>td.textContent),
    })));
    assert(rows.length && await p.locator('[data-filters]').isHidden());
    assert.equal(await p.locator('[data-calculate]').count(),rows.length);
    assert.equal(await p.locator('script[src*="adsbygoogle"]').count(),1);
    if (tool) {
      assert(await p.locator('#roadtax-form').isHidden());
      assert.match(await p.locator('body').innerText(),/JavaScript/);
      assert.equal(await p.locator('link[hreflang="ms-MY"]').getAttribute('href'),site+bm);
      assert.equal(await p.locator('link[hreflang="en-MY"]').getAttribute('href'),site+en);
      for (const model of pilots) assert(await p.locator('[data-list] a[href="'+model+'"]').count());
      const choices = JSON.parse(await p.locator('#roadtax-form').getAttribute('data-variants'));
      assert.deepEqual(rows.map(r=>[r.id,r.cc]),choices.map(v=>[v.id,String(v.cc)]));
      assert(rows.length>=14 && new Set(rows.map(r=>r.id)).size===rows.length);
      reference ??= rows;
      assert.deepEqual(rows,reference);
      assert(await p.locator('#rt-ncd[href]').count());
      for (const model of pilots) {
        const shortcut = p.locator('[data-rt-pick][href="'+model+'#roadtax-varian"]');
        assert(await shortcut.locator('img').evaluate(img=>img.naturalWidth>0));
      }
      const schedules = p.locator('details.schedule');
      assert.equal(await schedules.count(),path === en ? 1 : 5);
      for (const schedule of await schedules.all()) {
        await schedule.locator('summary').click();
        assert(await schedule.locator('table').isVisible(), 'Native disclosure works without JS');
      }
    } else {
      assert.deepEqual(rows,reference.filter(r=>path.endsWith('/'+r.slug+'/')));
      assert.equal(await p.locator('[data-calculate][href^="'+bm+'#rt-"]').count(),rows.length);
      assert.equal(await p.locator('.accident .scene[aria-hidden="true"] svg').count(),3);
      const engines = [...new Set(rows.map(r=>r.cc))].sort((a,b)=>a-b);
      const chart = await p.locator('[data-regional] dl > div').evaluateAll(lines=>
        lines.map(line=>[...line.querySelectorAll('dd')].map(d=>d.textContent.split('cc').at(-1).trim())));
      assert.deepEqual(chart,rows[0].rates.map((_,i)=>engines.map(cc=>rows.find(r=>r.cc===cc).rates[i])));
      const portions = await p.evaluate(() => {
        const bar = document.querySelector('.discount-bar');
        return [...document.querySelectorAll('input[name=ncd]')].map(input=>{
          input.click();
          const paid = 100 * bar.firstElementChild.getBoundingClientRect().width / bar.getBoundingClientRect().width;
          return Math.abs(paid + Number(input.dataset.tier) - 100);
        });
      });
      assert(portions.length===6 && portions.every(error=>error < .01),'Premium and NCD shares add up without JS');
    }
    await checkWidth(p);
  }
  assert.equal((await p.goto(base+bm+'unsupported-model/')).status(),404);
  assert.match(await p.locator('meta[name=robots]').getAttribute('content'),/noindex/);
  await ctx.close();
  console.log('Static HTML, routing, reciprocal alternates, 404, sitemap and cross-page figures passed');
}

// Exercise every rate cell without navigating or sending analytics.
// Real link navigation is tested separately below.
async function checkAllPrefills(page) {
  const compared = await page.evaluate(() => {
    const errors = [];
    let count = 0;
    for (const tr of document.querySelectorAll('tr[data-id]')) {
      for (const td of tr.querySelectorAll('[data-rate]')) {
        const hash = '#rt-' + tr.dataset.id + ':' + td.dataset.place;
        history.replaceState(null, '', hash);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
        const value = Number(document.querySelector('#roadtax-value').innerText.replace(/[^\d.]/g,''));
        const current = document.querySelector('[data-regional] [aria-current="true"]');
        const chartValue = Number(current?.querySelector('strong').innerText.replace(/[^\d.]/g,''));
        const max = Math.max(...[...tr.querySelectorAll('[data-rate]')].map(c=>Number(c.dataset.rate)));
        const length = parseFloat(current?.querySelector('i').style.width);
        if (value !== Number(td.dataset.rate) || current?.dataset.region !== td.dataset.place ||
            chartValue !== value || !(Math.abs(length - 100 * value / max) < .001) ||
            document.querySelector('#engine-cc').value !== tr.dataset.cc ||
            document.querySelector('#rt-car').pathname !== '/car-insurance/'+tr.dataset.model+'/') {
          errors.push({ hash, value, expected:td.dataset.rate });
        }
        count++;
      }
    }
    return { errors, count };
  });
  assert.deepEqual(compared.errors, []);
  assert(compared.count >= 56);
  console.log(compared.count + ' calculated results match the table on ' + new URL(page.url()).pathname);
}

const myvi = 'perodua-myvi-2021-av-cvt';
async function interactive(width) {
  const ctx = await context(true,width);
  await ctx.addInitScript(() => {
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text;}},configurable:true});
    Object.defineProperty(navigator,'share',{value:async data=>{window.shared=data;},configurable:true});
  });
  const p = await ctx.newPage();
  if (width === 360) {
    await p.setViewportSize({width,height:640});
    await p.goto(base+bm+'#rt-'+myvi);
    await p.locator('#roadtax-value').waitFor();
    assert(await p.locator('.annual').evaluate(e=>e.getBoundingClientRect().top>=0),'Short screen clips result');
    await p.setViewportSize({width,height:844});
  }
  const submit = p.locator('#roadtax-form button[type=submit]');
  const reset = p.locator('#roadtax-form button[type=reset]');
  const filter = name=>p.locator('[data-filters] select[name='+name+']');
  const radio = value=>p.locator('#roadtax-form input[value="'+value+'"]');
  const engine = p.locator('#engine-cc');
  const result = p.locator('#roadtax-value');
  const model = p.locator('#rt-model');
  const variant = p.locator('#rt-variant');
  const money = async n => {
    assert(await result.isVisible());
    assert.equal((await result.innerText()).replace(/\s/g,''),'RM'+n.toFixed(2));
  };
  for (const path of pilots) {
    await p.goto(base+path);
    await checkWidth(p);
    if (path === pilots[2] && shots && [390,1440].includes(width)) {
      await p.locator('[data-list]').evaluate(e=>e.scrollIntoView({block:'start'}));
      await p.screenshot({path:shots+'/myvi-'+width+'.png'});
    }
    const first = p.locator('[data-calculate]').first();
    const expected = await first.getAttribute('href');
    await first.click();
    await p.waitForURL(base+expected);
    await result.waitFor();
    assert.equal(await variant.inputValue(),expected.split('#rt-')[1]);
    await p.waitForLoadState('load');
    assert(await result.evaluate(e=>e.getBoundingClientRect().top>=0 && e.getBoundingClientRect().bottom<=innerHeight),'prefill result outside viewport '+path);
  }
  await p.goto(base+pilots[2]);
  await filter('place').selectOption('labuan');
  await p.locator('[data-id="'+myvi+'"] [data-calculate]').click();
  await p.waitForURL(base+bm+'#rt-'+myvi+':labuan');
  await result.waitFor();
  await money(36);
  for (const path of [bm,en]) {
    const english = path===en;
    await p.goto(base+path+(english?'#other-models':'#jadual-semenanjung-saloon'));
    await p.locator('.schedule[open] table').waitFor();
    const pick = p.locator('[data-rt-pick="perodua-myvi"]');
    await pick.focus();
    await p.keyboard.press('Enter');
    assert.equal(await model.inputValue(),'perodua-myvi');
    assert.equal(await variant.inputValue(),'');
    assert(await variant.evaluate(e=>document.activeElement===e));
    assert(await result.isHidden());
    await p.goto(base+path+'?utm_source=private');
    await checkWidth(p);
    assert(await submit.evaluate(el=>{
      const s=getComputedStyle(el);
      return s.color!==s.backgroundColor && el.offsetHeight>=44;
    }));
    assert.equal(await p.getByRole('textbox',{name:english?'Engine size':'Kapasiti enjin'}).count(),1);
    await radio('manual').focus();
    await p.keyboard.press('ArrowLeft');
    assert(await radio('model').isChecked());
    await p.keyboard.press('Tab');
    assert(await p.locator('#rt-brand').evaluate(e=>e===document.activeElement));
    await submit.click();
    assert.equal(await model.getAttribute('aria-invalid'),'true');
    await model.selectOption('perodua-myvi');
    await submit.click();
    assert.equal(await variant.getAttribute('aria-invalid'),'true');
    await variant.selectOption(myvi);
    assert.equal(await engine.inputValue(),'1496');
    assert.equal(await p.getByRole('combobox',{name:english?'Variant and launch series':'Varian dan siri pelancaran'}).count(),1);
    await checkWidth(p);
    await submit.focus();
    await p.keyboard.press('Enter');
    await money(90);
    assert.match(await p.locator('#rt-comparison').innerText(),/70\.00/);
    assert.equal(await p.locator('#rt-car').getAttribute('href'),pilots[2]);
    if (shots && [390,1440].includes(width)) {
      // Capture the actual viewport so sticky navigation stays at the edge.
      const prefix = shots+'/'+(english?'en':'bm')+'-'+width;
      await p.screenshot({path:prefix+'.png'});
      await p.locator('#calculator').evaluate(el=>el.scrollIntoView({block:'start'}));
      await p.screenshot({path:prefix+'-form.png'});
    }
    await radio('sabahSarawak').check();
    await money(72);
    assert.equal(await p.locator('[data-regional] [aria-current]').getAttribute('data-region'),'sabahSarawak');
    await p.click('#rt-copy');
    await p.click('#rt-share');
    const {copied,shared,events} = await p.evaluate(()=>({copied:window.copied,shared:window.shared,events:window.dataLayer.filter(x=>x.event?.startsWith('roadtax_'))}));
    assert.equal(shared.url,base+path+'#rt-'+myvi+':sabahSarawak');
    assert.equal(copied,shared.text+'\n'+shared.url);
    assert(!copied.includes('private'));
    assert.equal(events.filter(x=>x.event==='roadtax_calculate').length,1);
    assert(!/private|1496/.test(JSON.stringify(events)));
    await engine.fill('1601');
    assert(await radio('manual').isChecked() && await result.isHidden());
    await submit.click();
    await money(160.32);
    assert(await p.locator('[data-regional]').isHidden());
    assert(await p.locator('#rt-car').isHidden() && await p.locator('#rt-spec').isHidden());
    await radio('nonSaloon').check();
    await p.check('#rt-4wd');
    await submit.click();
    assert(await p.locator('#roadtax-error').isVisible() && await result.isHidden());
    await p.uncheck('#rt-4wd');
    await submit.click();
    await money(165.17);
    await engine.fill('abc');
    await submit.click();
    assert(await result.isHidden() && await p.locator('#roadtax-error').isVisible());
    await reset.click();
    await p.waitForFunction(()=>document.activeElement.id==='engine-cc');
    assert.equal(await engine.inputValue(),'');
    assert(await radio('semenanjung').isChecked() && await radio('saloon').isChecked());
    await filter('model').selectOption('perodua-bezza');
    await filter('cc').selectOption('1496');
    assert.equal(await p.locator('[data-list] tbody tr:visible').count(),0);
    assert(await p.locator('[data-count]').innerText());
    await p.click('[data-clear]');
    await filter('place').selectOption('labuan');
    await filter('order').selectOption('high');
    const top = p.locator('[data-list] tbody tr').first();
    assert.equal(await top.locator('td[data-place]:visible').innerText(),'RM36');
    await top.locator('[data-calculate]').click();
    await money(36);
    await p.click('#rt-switch');
    assert.equal(await model.inputValue(),'');
    assert(await result.isHidden());
    await reset.click();
    await engine.waitFor();
    assert(await radio('manual').isChecked());
    await p.goto(shared.url);
    await result.waitFor();
    await money(72);
    await radio('nonSaloon').check();
    assert(await radio('manual').isChecked());
    await submit.click();
    await money(60);
    await p.goto(base+path+'#rt-unknown:semenanjung');
    await p.locator('#roadtax-handoff-note').waitFor();
    assert(await result.isHidden());
    await p.goto(base+path+'?engineCC=1.5&body=saloon&region=langkawi');
    assert.equal(await engine.inputValue(),'1.5');
    await submit.click();
    await money(45);
    await p.evaluate(()=>{delete navigator.share;Object.defineProperty(navigator,'clipboard',{value:null});});
    await p.click('#rt-share');
    assert.match(await p.inputValue('#rt-text'),/#cc-1500:saloon:langkawi:litres$/);
    await p.goto(base+path+'#cc-1500:saloon:langkawi:litres');
    await result.waitFor();
    await money(45);
    assert.match(await p.innerText('#rt-summary'),/≈/);
    await p.click('#rt-again');
    assert(await result.isHidden());
    if (width === 390) await checkAllPrefills(p);
  }
  await ctx.close();
  console.log(width+'px · pilot handoffs, model, manual, errors, keyboard, reset, filters, sharing and privacy passed in both languages');
}

try {
  await staticChecks();
  for (const width of [360,390,768,1440]) await interactive(width);
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  server.close();
}
