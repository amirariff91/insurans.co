import type { RoadtaxBody, RoadtaxPlace } from '../lib/roadtax';

// One record per Malaysian specification sheet. Launch year identifies the
// range, never a promise that every car registered that year belongs to it.
export interface VehicleSeries {
  slug: string;
  generation: string;
  launchYear: number;
  lastYear?: number;
  source: string;
  launchSource: string;
  checked: string;
  registration: 'individual';
  assumedBody: RoadtaxBody;
  places: readonly RoadtaxPlace[];
  limitation?: string;
  engines: {
    fuel: 'petrol' | 'diesel' | 'hybrid';
    cc: number;
    powerKw?: number;
    trims: { id: string; label: string }[];
  }[];
}

const standard = {
  checked: '2026-12-20',
  registration: 'individual',
  assumedBody: 'saloon',
  places: ['semenanjung', 'sabahSarawak', 'langkawi', 'labuan'],
} as const;

export const vehicleSeries: VehicleSeries[] = [
  {
    ...standard,
    slug: 'perodua-axia', generation: 'E Manual', launchYear: 2023,
    source: 'https://www.perodua.com.my/our-models/hatchback/axia',
    launchSource: 'https://www.perodua.com.my/articles/perodua-axia-e-debuts-new-price',
    limitation: 'The 2023 E manual uses the 2017 design. Do not select by registration year alone.',
    engines: [{ fuel: 'petrol', cc: 998, trims: [{ id: 'e-mt', label: '1.0 E Manual' }] }],
  },
  {
    ...standard,
    slug: 'perodua-axia', generation: 'D-CVT', launchYear: 2023,
    source: 'https://www.perodua.com.my/our-models/hatchback/axia',
    launchSource: 'https://www.perodua.com.my/articles/perodua-axia-launched-with-nationwide-deliveries-to-first-2900-customers',
    engines: [{ fuel: 'petrol', cc: 998, trims: [
      { id: 'g-cvt', label: '1.0 G' }, { id: 'x-cvt', label: '1.0 X' },
      { id: 'se-cvt', label: '1.0 SE' }, { id: 'av-cvt', label: '1.0 AV' },
    ] }],
  },
  {
    ...standard,
    slug: 'perodua-bezza', generation: 'Facelift', launchYear: 2020,
    source: 'https://www.perodua.com.my/our-models/sedan/bezza',
    launchSource: 'https://www.perodua.com.my/articles/2020-perodua-bezza-launched-with-5600-expected-deliveries-by-end-jan',
    engines: [
      { fuel: 'petrol', cc: 998, trims: [
        { id: 'g-mt', label: '1.0 G Manual' }, { id: 'g-at', label: '1.0 G Auto' },
      ] },
      { fuel: 'petrol', cc: 1329, trims: [
        { id: 'x-at', label: '1.3 X Auto' }, { id: 'av-at', label: '1.3 AV Auto' },
      ] },
    ],
  },
  {
    ...standard,
    slug: 'perodua-myvi', generation: 'D-CVT', launchYear: 2021,
    source: 'https://www.perodua.com.my/our-models/hatchback/myvi',
    launchSource: 'https://www.perodua.com.my/articles/new-myvi-launched-with-4303-units-booked-within-9-days',
    engines: [
      { fuel: 'petrol', cc: 1329, trims: [
        { id: 'g-psda', label: '1.3 G (PSDA)' }, { id: 'g-basic', label: '1.3 G (−PSDA)' },
      ] },
      { fuel: 'petrol', cc: 1496, trims: [
        { id: 'x-cvt', label: '1.5 X' }, { id: 'h-cvt', label: '1.5 H' }, { id: 'av-cvt', label: '1.5 AV' },
      ] },
    ],
  },
];
