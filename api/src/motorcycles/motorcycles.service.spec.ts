import { BadRequestException } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import { type Motorcycle, Role } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ScheduleService } from '../schedule/schedule.service';
import { MotorcycleAccessService } from './motorcycle-access.service';
import { ReadingsService } from './readings.service';
import { MotorcyclesService } from './motorcycles.service';

describe('MotorcyclesService', () => {
  const motorcycle = {
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };
  const groupBy = jest.fn();
  const assertOwner = jest.fn();
  const compute = jest.fn();
  const service = new MotorcyclesService(
    { motorcycle, odometerReading: { groupBy } } as unknown as PrismaService,
    { assertOwner } as unknown as MotorcycleAccessService,
    { compute } as unknown as ScheduleService,
    { assertInitialValid: jest.fn() } as unknown as ReadingsService,
  );
  const user: AuthUser = { id: 'u1', role: Role.OWNER };
  const bike = (data: Partial<Motorcycle>) =>
    ({
      id: 'm1',
      ownerId: 'u1',
      initialKm: 0,
      initialHours: null,
      hasHourMeter: false,
      ...data,
    }) as Motorcycle;

  beforeEach(() => {
    jest.resetAllMocks();
    groupBy.mockResolvedValue([]);
  });

  it('doda trenutno stanje iz vpisov ali začetnega stanja', async () => {
    motorcycle.findMany.mockResolvedValueOnce([
      bike({ id: 'vpisi', initialKm: 100 }),
      bike({ id: 'brez-vpisov', initialKm: 500 }),
      bike({ id: 'ure', hasHourMeter: true, initialHours: 10 }),
    ]);
    groupBy.mockResolvedValueOnce([
      { motorcycleId: 'vpisi', _max: { km: 23480, engineHours: null } },
      { motorcycleId: 'ure', _max: { km: null, engineHours: 112 } },
    ]);

    const [first, second] = [{ worst: 0.1 }, { worst: 0.5 }];
    compute.mockResolvedValueOnce(new Map([['vpisi', [first, second]]]));

    const result = await service.findAll(user);

    expect(
      result.map(({ id, currentKm, currentHours }) => [
        id,
        currentKm,
        currentHours,
      ]),
    ).toEqual([
      ['vpisi', 23480, null],
      ['brez-vpisov', 500, null],
      ['ure', 0, 112],
    ]);
    expect(result.map(({ nextDue }) => nextDue)).toEqual([first, null, null]);
    expect(result[0]).not.toHaveProperty('ownerId');
  });

  it('ob urejanju ohrani neposlana polja, null pa pobriše datum', async () => {
    assertOwner.mockResolvedValue(bike({}));
    motorcycle.update.mockResolvedValue(bike({}));
    const sentDate = () =>
      (
        motorcycle.update.mock.lastCall as [
          { data: { purchaseDate: Date | null | undefined } },
        ]
      )[0].data.purchaseDate;

    await service.update(user, 'm1', { plate: 'LJ 1' });
    expect(sentDate()).toBeUndefined();
    await service.update(user, 'm1', { purchaseDate: null });
    expect(sentDate()).toBeNull();
    await service.update(user, 'm1', { purchaseDate: '2020-05-01' });
    expect(sentDate()).toEqual(new Date('2020-05-01'));
  });

  it('začetne ure zavrne, če motocikel nima števca ur', async () => {
    const dto = { make: 'A', model: 'B', year: 2020, initialHours: 5 };
    await expect(service.create(user, dto)).rejects.toThrow(
      BadRequestException,
    );
    assertOwner.mockResolvedValue(bike({ hasHourMeter: false }));
    await expect(
      service.update(user, 'm1', { initialHours: 5 }),
    ).rejects.toThrow(BadRequestException);
  });
});
