import type { AuthUser } from '../auth/auth-user';
import { Prisma, Role } from '../generated/prisma/client';
import { MotorcycleAccessService } from '../motorcycles/motorcycle-access.service';
import { ReadingsService } from '../motorcycles/readings.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { ServicesService } from './services.service';

describe('ServicesService', () => {
  const service = { create: jest.fn(), findMany: jest.fn() };
  const odometerReading = { create: jest.fn() };
  const count = jest.fn();
  const assertCanRead = jest.fn();
  const assertValid = jest.fn();
  const prisma = {
    service,
    odometerReading,
    serviceType: { count },
    $transaction: (run: (tx: unknown) => unknown) => run(prisma),
  };
  const services = new ServicesService(
    prisma as unknown as PrismaService,
    { assertCanRead } as unknown as MotorcycleAccessService,
    { assertValid } as unknown as ReadingsService,
  );
  const user: AuthUser = { id: 'u1', role: Role.WORKSHOP };
  const dto: CreateServiceDto = {
    date: '2026-09-12',
    km: 22960,
    note: '',
    items: [{ serviceTypeId: 'oil-change', price: 98 }],
  };
  const row = (...prices: (string | null)[]) => ({
    id: 's1',
    items: prices.map((price) => ({
      price: price === null ? null : new Prisma.Decimal(price),
    })),
  });

  beforeEach(() => {
    jest.resetAllMocks();
    count.mockResolvedValue(1);
    service.create.mockResolvedValue(row());
  });

  it('shrani servis, avtorja in stanje števca', async () => {
    await services.create(user, 'm1', dto);
    const state = {
      motorcycleId: 'm1',
      date: new Date('2026-09-12'),
      km: 22960,
      engineHours: undefined,
    };
    expect(odometerReading.create).toHaveBeenCalledWith({ data: state });
    expect(service.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          ...state,
          note: null,
          addedById: 'u1',
          items: {
            create: [{ serviceTypeId: 'oil-change', parts: null, price: 98 }],
          },
        },
      }),
    );
  });

  it('brez stanja števca ne ustvari vpisa števca', async () => {
    await services.create(user, 'm1', { ...dto, km: null });
    expect(service.create).toHaveBeenCalled();
    expect(odometerReading.create).not.toHaveBeenCalled();
  });

  it('ista vrsta posega se sme ponoviti, neznana pa ne', async () => {
    await services.create(user, 'm1', {
      ...dto,
      items: [...dto.items, ...dto.items],
    });
    expect(service.create).toHaveBeenCalledTimes(1);

    count.mockResolvedValue(0);
    await expect(services.create(user, 'm1', dto)).rejects.toThrow(
      'Izbrana vrsta posega ne obstaja.',
    );
    expect(service.create).toHaveBeenCalledTimes(1);
  });

  it('neveljavno stanje števca ali dostop prepreči vpis', async () => {
    assertValid.mockRejectedValueOnce(new Error('števec'));
    await expect(services.create(user, 'm1', dto)).rejects.toThrow('števec');
    assertCanRead.mockRejectedValueOnce(new Error('dostop'));
    await expect(services.create(user, 'm1', dto)).rejects.toThrow('dostop');
    expect(service.create).not.toHaveBeenCalled();
  });

  it('cene vrne kot števila in jih natančno sešteje', async () => {
    service.findMany.mockResolvedValueOnce([
      row('0.10', '0.20', null),
      row(null),
      row('0'),
    ]);
    const result = await services.findAll(user, 'm1');
    expect(result.map(({ totalPrice }) => totalPrice)).toEqual([0.3, null, 0]);
    expect(result[0].items.map(({ price }) => price)).toEqual([0.1, 0.2, null]);
  });
});
