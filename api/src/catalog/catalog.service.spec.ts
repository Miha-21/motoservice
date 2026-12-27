import type { PrismaService } from '../prisma/prisma.service';
import { CatalogService } from './catalog.service';
import { toSlug } from './slug';

it.each([
  ['Čiščenje in mazanje verige', 'ciscenje-in-mazanje-verige'],
  ['  Olje (vilice) – 5W ', 'olje-vilice-5w'],
  ['???', ''],
])('toSlug(%s) → %s', (name, slug) => {
  expect(toSlug(name)).toBe(slug);
});

it('shrani intervale, izpuščene pa počisti', async () => {
  const update = jest.fn();
  const service = new CatalogService({
    serviceType: {
      findUnique: jest.fn().mockResolvedValue({ id: 'chain' }),
      findFirst: jest.fn().mockResolvedValue(null),
      update,
    },
  } as unknown as PrismaService);

  await service.updateServiceType('chain', {
    name: 'Veriga',
    category: 'Pogon',
    intervalKm: 800,
    intervalHours: 7.5,
  });
  expect(update).toHaveBeenCalledWith({
    where: { id: 'chain' },
    data: {
      name: 'Veriga',
      category: 'Pogon',
      intervalKm: 800,
      intervalHours: 7.5,
      intervalMonths: null,
    },
  });
});
