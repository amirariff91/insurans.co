import { describe, expect, test } from 'bun:test';
import cars from '../src/data/car-models.json';
import { vehicleSeries } from '../src/data/vehicle-specs';
import { regionKeys, verifiedRows, vehicleRows } from '../src/lib/vehicle-roadtax';
import { calcCarRoadtax, calcRoadtax, readEngineSize } from '../src/lib/roadtax';
import { modelRoadtaxRows } from '../src/lib/roadtax-tables';
import { calcEvRoadtax, checkEvData } from '../src/lib/roadtax-ev';
import { calcMotorcycleRoadtax } from '../src/lib/roadtax-motor';

// Independent expectations from JPJ Appendix A. At each upper limit check
// the previous cc, the exact limit and the next cc, particularly the 1601 jump.
const limits = [1000,1200,1400,1600,1800,2000,2500,3000];
const cases = [
  ['semenanjung','saloon', [
    [20,20,55],[55,55,70],[70,70,90],[90,90,200.40],
    [279.60,280,280.50],[379.50,380,381],[879,880,882.50],[2127.50,2130,2134.50],
  ]],
  ['semenanjung','nonSaloon', [
    [20,20,85],[85,85,100],[100,100,120],[120,120,300.30],
    [359.70,360,360.40],[439.60,440,440.80],[839.20,840,841.60],[1638.40,1640,1641.60],
  ]],
  ['sabahSarawak','saloon', [
    [20,20,44],[44,44,56],[56,56,72],[72,72,160.32],
    [223.68,224,224.25],[273.75,274,274.50],[523.50,524,525],[1023,1024,1025.35],
  ]],
  ['sabahSarawak','nonSaloon', [
    [20,20,42.50],[42.50,42.50,50],[50,50,60],[60,60,165.17],
    [198.83,199,199.22],[242.78,243,243.44],[462.56,463,463.88],[902.12,903,904.20],
  ]],
];
for (const [region,body,expected] of cases) describe(region + ' ' + body, () => {
  limits.forEach((cc,i) => test('±1cc around ' + cc, () => {
    expect([-1,0,1].map(d => calcCarRoadtax(region,body,cc+d).rate)).toEqual(expected[i]);
  }));
});

test('island threshold and half-sen display', () => {
  for (const [place,above] of [['langkawi',27.5],['labuan',22]]) {
    expect([999,1000,1001].map(n => calcCarRoadtax(place,'saloon',n).rate)).toEqual([20,20,above]);
  }
  expect(calcCarRoadtax('labuan','nonSaloon',1799)).toMatchObject({
    home: 'sabahSarawak', homeRate: 198.83, rate: 99.42, rounded: true, extraCc: 199,
  });
  expect(calcCarRoadtax('langkawi','nonSaloon',1601).rate).toBe(150.15);
});

test('invalid input, body, ownership and place are never quoted', () => {
  for (const cc of [0,-1,NaN,Infinity,1600.5,undefined]) expect(() => calcRoadtax('semenanjung','saloon',cc)).toThrow();
  for (const body of ['companySaloon','EV','motorcycle','toString']) expect(() => calcCarRoadtax('semenanjung',body,998)).toThrow();
  expect(() => calcCarRoadtax('unknown','saloon',998)).toThrow();
  for (const s of ['-99','15cc','10000','10L','1.3x','1e3','1600.5cc','1.3L turbo','12abc']) expect(readEngineSize(s).kind).toBe('invalid');
  expect(readEngineSize(' ')).toEqual({kind:'empty'});
  expect(readEngineSize('1,496 cc')).toEqual({kind:'cc',cc:1496});
  expect(readEngineSize('1,3L')).toMatchObject({kind:'litres',cc:1300});
});

const trims = [
  ['axia-2023', ['e-mt','g-cvt','x-cvt','se-cvt','av-cvt'],998],
  ['bezza-2020', ['g-mt','g-at'],998],
  ['bezza-2020', ['x-at','av-at'],1329],
  ['myvi-2021', ['g-psda','g-basic'],1329],
  ['myvi-2021', ['x-cvt','h-cvt','av-cvt'],1496],
];
const annual = {998:[20,20,20,20],1329:[70,56,35,28],1496:[90,72,45,36]};
test('Perodua series and individual saloon rates, one model per catalogue reference', () => {
  expect(new Set(cars.map(c=>c.slug)).size).toBe(cars.length);
  const rows = new Map(vehicleRows.map(r=>[r.id,r]));
  expect(rows.size).toBe(vehicleRows.length);
  expect(regionKeys).toEqual(['semenanjung','sabahSarawak','langkawi','labuan']);
  for (const [series,ids,cc] of trims) for (const id of ids) {
    const row = rows.get('perodua-' + series + '-' + id);
    expect(row).toMatchObject({cc,brand:'Perodua',body:'saloon',fuel:'petrol'});
    expect(row.source).toStartWith('https://www.perodua.com.my/our-models/');
    expect(row.launchSource).toStartWith('https://www.perodua.com.my/articles/');
    expect(row.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(regionKeys.map(p=>row.annual[p])).toEqual(annual[cc]);
  }
  const legacy=modelRoadtaxRows();
  const slugs=new Set(vehicleRows.map(v=>v.slug));
  expect(legacy.rows.some(r=>slugs.has(r.slug))).toBe(false);
  expect(legacy.rows.length+slugs.size+legacy.leftOut.length).toBe(cars.length);
});

test('reject incomplete, ambiguous or stale catalogue records at build time', () => {
  for (const mutate of [
    s=>s.slug='unknown', s=>s.source='', s=>s.checked='2026-02-31', s=>s.checked='2999-12-20',
    s=>s.launchSource='http://example.org/',s=>s.generation='',s=>s.lastYear=2019,
    s=>s.assumedBody='other',s=>s.registration='company',s=>s.places=['sabah'],
    s=>s.engines[0].cc=undefined,s=>s.engines[0].fuel='electric',s=>s.engines[0].trims=[],
    s=>s.engines[0].trims.push({id:'other',label:'1.0 E Manual'}),
    s=>s.engines[0].trims.push({id:'e-mt',label:'other'}),
    s=>{s.assumedBody='nonSaloon'; s.engines[0].fuel='diesel';},
  ]) {
    const series=structuredClone(vehicleSeries);
    mutate(series[0]);
    expect(()=>verifiedRows(series)).toThrow();
  }
  expect(()=>verifiedRows(vehicleSeries,[...cars,cars[0]])).toThrow();
  const stale=structuredClone(cars);
  stale.find(c=>c.slug==='perodua-myvi').roadtaxMin=0;
  expect(()=>verifiedRows(vehicleSeries,stale)).toThrow();
});

test('motorcycle and EV schedules stay independent', () => {
  expect(calcMotorcycleRoadtax('semenanjung',150)).toMatchObject({rate:null,kadarSediaAda:true});
  expect(calcMotorcycleRoadtax('semenanjung',151).rate).toBe(30);
  expect(calcMotorcycleRoadtax('sabahSarawak',151).rate).toBe(9);
  expect(()=>calcMotorcycleRoadtax('sabahSarawak',0)).toThrow();
  checkEvData();
  expect(calcEvRoadtax(150,'semenanjung').rate).toBe(160);
  expect(calcEvRoadtax(150.1,'sabah').rate).toBe(180);
  expect(calcEvRoadtax(150,'labuan').rate).toBe(80);
  expect(()=>calcEvRoadtax(0,'semenanjung')).toThrow();
});
