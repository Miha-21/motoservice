import { BadRequestException } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import { type Motorcycle, Role } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReadingDto } from './dto/create-reading.dto';
import { MotorcycleAccessService } from './motorcycle-access.service';
import { ReadingsService } from './readings.service';

describe('ReadingsService', () => {
  const aggregate = jest.fn();
  const create = jest.fn();
  const assertOwner = jest.fn();
  const service = new ReadingsService(
    { odometerReading: { aggregate, create } } as unknown as PrismaService,
    { assertOwner } as unknown as MotorcycleAccessService,
  );
  const user: AuthUser = { id: 'u1', role: Role.OWNER };

  type State = { km?: number; engineHours?: number };
  const setup = (
    hasHourMeter: boolean,
    before: State,
    after: State,
    motorcycle: Partial<Motorcycle> = {},
  ) => {
    assertOwner.mockResolvedValue({
      id: 'm1',
      hasHourMeter,
      purchaseDate: null,
      createdAt: new Date('2026-11-01T12:00:00Z'),
      initialKm: 0,
      initialHours: null,
      ...motorcycle,
    });
    aggregate
      .mockResolvedValueOnce({
        _max: { km: null, engineHours: null, ...before },
      })
      .mockResolvedValueOnce({
        _min: { km: null, engineHours: null, ...after },
      });
  };
  const add = (reading: Partial<CreateReadingDto>) =>
    service.create(user, 'm1', { date: '2026-12-01', ...reading });

  beforeEach(() => jest.resetAllMocks());

  it('shrani vpis med starejšim in novejšim stanjem', async () => {
    setup(true, { km: 100, engineHours: 5 }, { km: 300, engineHours: 9 });
    await add({ km: 200, engineHours: 7.5 });
    expect(create).toHaveBeenCalledWith({
      data: {
        motorcycleId: 'm1',
        date: new Date('2026-12-01'),
        km: 200,
        engineHours: 7.5,
      },
      omit: { serviceId: true },
    });
  });

  it('dovoli enako stanje kot pri sosednjih vpisih', async () => {
    setup(false, { km: 200 }, { km: 200 });
    await add({ km: 200 });
    expect(create).toHaveBeenCalled();
  });

  it.each<[string, State, State, Partial<CreateReadingDto>, string]>([
    ['nižje km', { km: 100 }, {}, { km: 99 }, 'nižje'],
    ['višje km', {}, { km: 300 }, { km: 301 }, 'višje'],
    ['nižje ure', { engineHours: 95 }, {}, { engineHours: 94.9 }, 'nižje'],
    ['prazen vpis', {}, {}, {}, 'Vpiši kilometre ali ure'],
    [
      'datum v prihodnosti',
      {},
      {},
      { date: '2999-01-01', km: 1 },
      'prihodnosti',
    ],
  ])('zavrne %s', async (_name, before, after, reading, message) => {
    setup(true, before, after);
    await expect(add(reading)).rejects.toThrow(message);
    expect(create).not.toHaveBeenCalled();
  });

  describe('stanje ob nakupu', () => {
    const initial = { initialKm: 8000, initialHours: 50 };
    const purchased = { ...initial, purchaseDate: new Date('2026-12-01') };

    it.each<[string, Partial<Motorcycle>, State]>([
      ['km na dan nakupa', purchased, { km: 7999 }],
      ['ure na dan nakupa', purchased, { engineHours: 49.9 }],
      ['km brez datuma nakupa', initial, { km: 7999 }],
    ])('zavrne nižje %s', async (_name, motorcycle, reading) => {
      setup(true, {}, {}, motorcycle);
      await expect(add(reading)).rejects.toThrow('nižje od stanja ob nakupu');
      expect(create).not.toHaveBeenCalled();
    });

    it('dovoli enako stanje in nižje stanje pred nakupom', async () => {
      setup(true, {}, {}, purchased);
      await add({ km: 8000, engineHours: 50 });
      setup(true, {}, {}, purchased);
      await add({ date: '2026-11-30', km: 5000 });
      expect(create).toHaveBeenCalledTimes(2);
    });
  });

  it('zavrne ure za motocikel brez števca ur', async () => {
    setup(false, {}, {});
    await expect(add({ engineHours: 5 })).rejects.toThrow(BadRequestException);
  });
});
