import 'dotenv/config';
import { execSync } from 'node:child_process';

/**
 * Testi e2e tečejo v ločeni bazi (ime s pripono `_test`), da ne spreminjajo
 * razvojnih podatkov. `migrate deploy` bazo po potrebi ustvari.
 */
export default function globalSetup() {
  const url = new URL(
    process.env.DATABASE_URL ??
      'postgresql://motoservice:motoservice@localhost:5432/motoservice',
  );
  if (!url.pathname.endsWith('_test')) url.pathname += '_test';

  process.env.DATABASE_URL = url.toString();
  process.env.JWT_ACCESS_SECRET = 'e2e-access';
  process.env.JWT_REFRESH_SECRET = 'e2e-refresh';
  // Testi nikoli ne pošiljajo pravih obvestil.
  process.env.VAPID_PUBLIC_KEY = '';
  process.env.VAPID_PRIVATE_KEY = '';
  execSync('npx prisma migrate deploy', { stdio: 'pipe' });
  // V produkcijskem načinu seed vpiše samo šifrant, brez demo podatkov.
  execSync('npx prisma db seed', {
    stdio: 'pipe',
    env: { ...process.env, NODE_ENV: 'production', DEMO_PASSWORD: '' },
  });
}
