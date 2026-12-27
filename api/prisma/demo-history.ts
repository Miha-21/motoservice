export const MT07_ID = '00000000-0000-4000-8000-000000000001';
export const KTM_ID = '00000000-0000-4000-8000-000000000002';

interface DemoService {
  /** Stalen id, da ponovni seed doda samo manjkajoče servise. */
  id: string;
  motorcycleId: string;
  by: 'owner' | 'workshop';
  date: string;
  km?: number;
  engineHours?: number;
  note?: string;
  items: { serviceTypeId: string; parts?: string; price?: number }[];
}

const id = (number: number) =>
  `00000000-0000-4000-8001-${String(number).padStart(12, '0')}`;

/**
 * Izmišljena starejša zgodovina. Skupaj s servisi v `seed.ts` pokrije vse vrste
 * posegov, zato je pri MT-07 najnujnejša veriga (SOON), pri KTM pa olje (OVERDUE).
 */
export const demoHistory: DemoService[] = [
  {
    id: id(1),
    motorcycleId: MT07_ID,
    by: 'workshop',
    date: '2024-09-14',
    km: 11300,
    items: [
      { serviceTypeId: 'oil-change', parts: 'Motul 7100 10W-40', price: 129 },
    ],
  },
  {
    id: id(2),
    motorcycleId: MT07_ID,
    by: 'workshop',
    date: '2025-09-20',
    km: 17100,
    items: [
      { serviceTypeId: 'oil-change', parts: 'Motul 7100 10W-40', price: 138 },
      { serviceTypeId: 'brake-pads', price: 15 },
    ],
  },
  {
    id: id(3),
    motorcycleId: MT07_ID,
    by: 'workshop',
    date: '2026-04-11',
    km: 19800,
    note: 'Večji servis pred sezono. Ventili v mejah, nastavitev ni bila potrebna.',
    items: [
      { serviceTypeId: 'valves', price: 180 },
      { serviceTypeId: 'spark-plugs', parts: 'NGK, 2 kosa', price: 42 },
      { serviceTypeId: 'air-filter', parts: 'Originalni filter', price: 36.5 },
      { serviceTypeId: 'brake-fluid', parts: 'DOT 4', price: 45 },
    ],
  },
  {
    id: id(4),
    motorcycleId: MT07_ID,
    by: 'owner',
    date: '2026-07-18',
    km: 21900,
    items: [
      {
        serviceTypeId: 'brake-pads',
        parts: 'Sprednje ploščice Brembo',
        price: 62.9,
      },
      { serviceTypeId: 'chain' },
    ],
  },
  {
    id: id(5),
    motorcycleId: MT07_ID,
    by: 'owner',
    date: '2026-08-15',
    km: 22450,
    items: [{ serviceTypeId: 'chain', parts: 'Sprej za verigo', price: 14.9 }],
  },
  {
    id: id(6),
    motorcycleId: KTM_ID,
    by: 'owner',
    date: '2025-09-13',
    engineHours: 51,
    items: [
      { serviceTypeId: 'oil-change', parts: 'Motorex 10W-50', price: 38 },
    ],
  },
  {
    id: id(7),
    motorcycleId: KTM_ID,
    by: 'owner',
    date: '2026-02-28',
    engineHours: 66,
    items: [
      { serviceTypeId: 'oil-change', parts: 'Motorex 10W-50', price: 38 },
      { serviceTypeId: 'air-filter', price: 24 },
    ],
  },
  {
    id: id(8),
    motorcycleId: KTM_ID,
    by: 'owner',
    date: '2026-05-16',
    engineHours: 80,
    note: 'Večji servis.',
    items: [
      { serviceTypeId: 'oil-change', parts: 'Motorex 10W-50', price: 39.5 },
      { serviceTypeId: 'valves' },
      { serviceTypeId: 'spark-plugs', parts: 'NGK', price: 19 },
      { serviceTypeId: 'brake-fluid', parts: 'DOT 5.1', price: 12 },
    ],
  },
  {
    id: id(9),
    motorcycleId: KTM_ID,
    by: 'owner',
    date: '2026-11-07',
    engineHours: 103,
    items: [
      { serviceTypeId: 'air-filter', price: 24 },
      { serviceTypeId: 'brake-pads', parts: 'Zadnje ploščice', price: 34 },
    ],
  },
  {
    id: id(10),
    motorcycleId: KTM_ID,
    by: 'owner',
    date: '2026-12-12',
    engineHours: 110,
    note: 'Po blatni vožnji.',
    items: [{ serviceTypeId: 'chain' }],
  },
];
