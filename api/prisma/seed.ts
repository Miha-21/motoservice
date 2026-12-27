import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import { Prisma, PrismaClient, Role } from '../src/generated/prisma/client';
import { demoHistory, KTM_ID, MT07_ID } from './demo-history';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

/**
 * Geslo demo računov. V produkciji privzetega (javno znanega) gesla ni, zato
 * se demo podatki tam vpišejo samo, če je nastavljen DEMO_PASSWORD.
 */
const demoPassword =
  process.env.DEMO_PASSWORD ||
  (process.env.NODE_ENV === 'production' ? undefined : 'motoservice123');

const serviceTypes: Prisma.ServiceTypeCreateInput[] = [
  {
    id: 'oil-change',
    name: 'Menjava olja in filtra',
    category: 'Motor',
    intervalKm: 6000,
    intervalHours: 15,
    intervalMonths: 12,
  },
  {
    id: 'air-filter',
    name: 'Zračni filter',
    category: 'Motor',
    intervalKm: 12000,
    intervalHours: 30,
    intervalMonths: 24,
  },
  {
    id: 'spark-plugs',
    name: 'Svečke',
    category: 'Motor',
    intervalKm: 12000,
    intervalMonths: 24,
  },
  {
    id: 'valves',
    name: 'Pregled ventilov',
    category: 'Motor',
    intervalKm: 24000,
    intervalHours: 50,
  },
  {
    id: 'chain',
    name: 'Čiščenje in mazanje verige',
    category: 'Pogon',
    intervalKm: 600,
    intervalHours: 5,
  },
  {
    id: 'brake-pads',
    name: 'Zavorne ploščice – pregled',
    category: 'Zavore',
    intervalKm: 10000,
    intervalHours: 20,
    intervalMonths: 12,
  },
  {
    id: 'brake-fluid',
    name: 'Zavorna tekočina',
    category: 'Zavore',
    intervalMonths: 24,
  },
];

/** Šifrant potrebujemo povsod, tudi v produkciji. Obstoječih vrst ne prepiše. */
async function seedCatalog() {
  for (const type of serviceTypes) {
    await prisma.serviceType.upsert({
      where: { id: type.id },
      create: type,
      update: {},
    });
  }
}

async function seedDemo(password: string) {
  const passwordHash = await bcrypt.hash(password, 10);
  const upsertUser = (
    email: string,
    firstName: string,
    lastName: string,
    role: Role,
    workshopName?: string,
  ) =>
    prisma.user.upsert({
      where: { email },
      create: { email, passwordHash, firstName, lastName, role, workshopName },
      update: {},
    });

  const owner = await upsertUser(
    'lastnik@example.com',
    'Mihael',
    'Grmšek',
    Role.OWNER,
  );
  const workshop = await upsertUser(
    'delavnica@example.com',
    'Moto',
    'Center',
    Role.WORKSHOP,
    'Moto Center',
  );
  await upsertUser('admin@example.com', 'Tine', 'Brezigar', Role.ADMIN);

  await prisma.motorcycle.upsert({
    where: { id: MT07_ID },
    update: {},
    create: {
      id: MT07_ID,
      ownerId: owner.id,
      make: 'Yamaha',
      model: 'MT-07',
      year: 2019,
      plate: 'LJ AB-123',
      readings: { create: { date: new Date('2026-12-26'), km: 23480 } },
      services: {
        create: [
          {
            date: new Date('2026-09-12'),
            km: 22960,
            reading: {
              create: {
                motorcycleId: MT07_ID,
                date: new Date('2026-09-12'),
                km: 22960,
              },
            },
            addedById: workshop.id,
            items: {
              create: {
                serviceTypeId: 'oil-change',
                parts: 'Motul 7100 10W-40',
                price: 145,
              },
            },
          },
          {
            date: new Date('2026-10-10'),
            km: 23060,
            reading: {
              create: {
                motorcycleId: MT07_ID,
                date: new Date('2026-10-10'),
                km: 23060,
              },
            },
            addedById: owner.id,
            items: { create: { serviceTypeId: 'chain' } },
          },
        ],
      },
      accesses: {
        create: { workshopId: workshop.id, validUntil: new Date('2027-12-31') },
      },
    },
  });

  await prisma.motorcycle.upsert({
    where: { id: KTM_ID },
    update: {},
    create: {
      id: KTM_ID,
      ownerId: owner.id,
      make: 'KTM',
      model: '350 EXC-F',
      year: 2021,
      hasHourMeter: true,
      initialHours: 0,
      readings: {
        create: { date: new Date('2026-12-26'), engineHours: 112 },
      },
      services: {
        create: {
          date: new Date('2026-10-03'),
          engineHours: 95,
          reading: {
            create: {
              motorcycleId: KTM_ID,
              date: new Date('2026-10-03'),
              engineHours: 95,
            },
          },
          addedById: owner.id,
          items: { create: { serviceTypeId: 'oil-change' } },
        },
      },
    },
  });

  await seedHistory({ owner: owner.id, workshop: workshop.id });
}

/** Doda samo manjkajoče servise, vnosov uporabnikov ne spreminja. */
async function seedHistory(authors: { owner: string; workshop: string }) {
  for (const { id, by, items, note, ...rest } of demoHistory) {
    const state = { id, ...rest, date: new Date(rest.date) };
    await prisma.service.upsert({
      where: { id },
      create: {
        ...state,
        note,
        addedById: authors[by],
        items: { create: items },
        reading: { create: state },
      },
      update: {},
    });
  }
}

async function main() {
  await seedCatalog();
  if (demoPassword) await seedDemo(demoPassword);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
