import { BadRequestException } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import { Role } from '../generated/prisma/client';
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
  const setup = (hasHourMeter: boolean, before: State, after: State) => {
    assertOwner.mockResolvedValue({ id: 'm1', hasHourMeter });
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

  it('zavrne ure za motocikel brez števca ur', async () => {
    setup(false, {}, {});
    await expect(add({ engineHours: 5 })).rejects.toThrow(BadRequestException);
  });
});
