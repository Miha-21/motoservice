import type { MotorcycleDto } from '../motorcycles/dto/motorcycle.dto';
import type { ServiceDto } from '../services/dto/service.dto';
import { formatDate, formatPrice, formatState } from './format';
import { buildHistoryPdf } from './history-pdf';

const motorcycle = {
  make: 'Yamaha',
  model: 'MT-07',
  year: 2019,
  plate: 'LJ AB-123',
  vin: null,
  purchaseDate: null,
  currentKm: 23480,
  currentHours: null,
} as MotorcycleDto;
const service = {
  date: new Date('2026-09-12'),
  km: 22960,
  engineHours: null,
  note: 'Čiščenje, šport, žarnica',
  addedBy: { firstName: 'Ana', lastName: 'Novak', workshopName: null },
  items: [
    { serviceType: { name: 'Menjava olja' }, parts: 'Motul', price: 98 },
    { serviceType: { name: 'Svečke' }, parts: null, price: null },
  ],
  totalPrice: 98,
} as unknown as ServiceDto;

const build = (services: ServiceDto[]) =>
  buildHistoryPdf({
    motorcycle,
    services,
    code: 'ABC123',
    exportedOn: new Date('2026-12-27'),
  });
const pageCount = (pdf: Buffer) =>
  pdf.toString('latin1').match(/\/Type \/Page\b/g)?.length;

describe('buildHistoryPdf', () => {
  it('sestavi PDF tudi brez servisov', async () => {
    const pdf = await build([]);
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pageCount(pdf)).toBe(1);
  });

  it('dolgo zgodovino razdeli na strani brez praznih', async () => {
    expect(pageCount(await build([service, service]))).toBe(1);
    // Na stran gre približno 8 takih servisov.
    const pages = pageCount(await build(Array<ServiceDto>(40).fill(service)));
    expect(pages).toBeGreaterThanOrEqual(4);
    expect(pages).toBeLessThanOrEqual(7);
  });

  it('servis, daljši od strani, se nadaljuje na naslednji', async () => {
    const long = { ...service, note: 'vrstica\n'.repeat(90) };
    expect(pageCount(await build([long]))).toBeGreaterThanOrEqual(2);
  });
});

it('zapisi so slovenski', () => {
  expect(formatDate(new Date('2026-09-12'))).toBe('12. september 2026');
  expect(formatPrice(1234.5)).toMatch(/^1\.234,50\s€$/);
  expect(formatState(5480, 7.5)).toBe('5.480 km · 7,5 h');
  expect(formatState(null, null)).toBe('');
});
