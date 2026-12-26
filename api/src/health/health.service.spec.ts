import { ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { HealthService } from './health.service';

describe('HealthService', () => {
  const queryRaw = jest.fn();
  const service = new HealthService({
    $queryRaw: queryRaw,
  } as unknown as PrismaService);

  it('vrne ok, če baza odgovori', async () => {
    queryRaw.mockResolvedValueOnce([{ '?column?': 1 }]);
    await expect(service.check()).resolves.toEqual({ status: 'ok' });
  });

  it('vrne 503, če baza ni dosegljiva', async () => {
    queryRaw.mockRejectedValueOnce(new Error('connection refused'));
    await expect(service.check()).rejects.toThrow(ServiceUnavailableException);
  });
});
