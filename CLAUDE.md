# MotoService – kontekst projekta za Claude Code

> To datoteko daj v koren repozitorija kot `CLAUDE.md`. Stanje: 26. 12. 2026.

## 1. Kaj gradimo

MotoService je digitalna servisna knjižica za motocikle (spletna aplikacija in aplikacija za Android).
Lastnik vpisuje servise in stanje števca (km in/ali ure motorja). Aplikacija sama izračuna, kdaj je na vrsti
naslednji poseg, in ga opomni. Delavnica (serviser) lahko z dovoljenjem lastnika vpisuje servise
v zgodovino motocikla. Administrator ureja šifrante (vrste posegov in priporočene intervale).

To je študentski projekt pri predmetu na UL FRI. Ocenjuje se tudi vodenje projekta,
zato je pomembno, da do roka deluje **ena celovita pot od začetka do konca**, ne veliko polovičnih funkcij.

## 2. Ekipa

| Član | Vloga | V kodi |
|---|---|---|
| Mihael Grmšek | vodja projekta, razvijalec zaledja | `api/` (lastnik repozitorija) |
| Martin Lazar | analitik, UX | testni podatki, seed, testni scenariji, test uporabnosti |
| Luka Kranjc | razvijalec odjemalca | `android/` (Kotlin, Jetpack Compose) |
| Anže Pichler | razvijalec odjemalca | `web/` (React) |
| Tine Brezigar | kakovost, DevOps | CI, testi, algoritem `schedule`, namestitev |

Uporabnik, ki dela s tabo, je običajno **Mihael** (zaledje).

## 3. Rok in trenutno stanje

- **Rok: 3. 1. 2027** (oddaja in zaključek). 1. 1. je praznik.
- **Stanje 26. 12.: nič še ni narejeno.** Ni repozitorija, ni kode. Načrt arhitekture, podatkovni model in prototip
  vmesnika obstajajo kot dokumenti (povzeti spodaj).
- Razvoj zamuja ~1 teden glede na prvotni načrt. Obseg je zato razvrščen po MoSCoW (spodaj).
- **Po 30. 12. ni novih funkcionalnosti**: 31. 12. testiranje in popravki, 2. 1. dokumentacija, 3. 1. oddaja.

### Plan po dnevih

| Dan | Cilj |
|---|---|
| sob 26. 12. | repozitorij, okolje, osnova zaledja (NestJS + Prisma + PostgreSQL + Swagger), push |
| ned 27. – pon 28. 12. | `auth`, `motorcycles` + vpis števca, `services` s postavkami, `schedule`; CI; namestitev na Render/Railway |
| tor 29. 12. | integracija s spletnim odjemalcem, celoten tok deluje; odločitev o »zaželenem« |
| sre 30. 12. | zaželene funkcije (če je čas), zaklepanje funkcionalnosti ob 20.00 |
| čet 31. 12. | sistemski testi, popravki kritičnih napak, produkcijska namestitev |
| sob 2. 1. | dokumentacija, navodila, posnetek demonstracije |
| ned 3. 1. | oddaja |

## 4. Obseg (MoSCoW)

| Prioriteta | Funkcionalnosti |
|---|---|
| **Must** | registracija in prijava (JWT) · dodajanje motocikla · vpis stanja števca · vnos servisa s postavkami · izračun naslednjega servisa s stanji OK / SOON / OVERDUE · Swagger · spletni odjemalec za lastnika |
| **Should** | dostop delavnice (serviser vpiše servis) · priloge (fotografija računa) · izvoz PDF · Android z osnovnimi zasloni |
| **Could** | potisna obvestila (FCM) · statistika stroškov za grafe · skrbniški CRUD za šifrante |
| **Won't (zdaj)** | e-poštni opomniki · koda za preverjanje PDF (`/verify`) · iOS |

**Pravilo:** ne začni ničesar iz Should/Could, dokler vse iz Must ni integrirano in pokrito s testi.
Če te uporabnik prosi za kaj izven Must, ga na to opozori.

## 5. Tehnologije in struktura repozitorija

Monorepo:

```
motoservice/
  api/        # NestJS (TypeScript), Prisma, PostgreSQL
  web/        # React (Vite, TypeScript)
  android/    # Kotlin, Jetpack Compose
  .github/workflows/ci.yml
  docker-compose.yml   # PostgreSQL za lokalni razvoj
  CLAUDE.md
```

Zaledje:
- Node.js 24 LTS, NestJS 11, TypeScript (strict)
- Prisma ORM 7, PostgreSQL 16 (lokalno v Dockerju)
- `@nestjs/swagger`: dokumentacija na `/api/docs`, vsi klici pod `/api/v1`
- `@nestjs/jwt` + `passport-jwt`, gesla z `bcrypt`
- `class-validator` / `class-transformer` za DTO-je
- Jest za enotske in integracijske (e2e) teste
- Namestitev: Render ali Railway (aplikacija + upravljan PostgreSQL)
- Konfiguracija prek `.env` (v Git samo `.env.example`)

## 6. Konvencije

- **Identifikatorji v kodi so v angleščini**, besedila za uporabnika v slovenščini.
- En modul NestJS na področje: `controller` (klici), `service` (logika), DTO-ji, testi.
- Poslovna logika ne sme biti v kontrolerjih.
- Algoritem za izračun roka je **čista funkcija brez dostopa do baze** (`api/src/schedule/next-due.ts`).
- Veje: `feat/<ime>`, `fix/<ime>`. Na `main` samo prek PR z vsaj enim pregledom. Majhni PR-ji.
- Vsak PR mora imeti zelen CI (lint + testi).
- Ne commitaj skrivnosti. Ne spreminjaj migracij, ki so že na `main`, ampak dodaj novo.
- Cilj pokritosti zaledja s testi: **≥ 70 %**.

## 7. Podatkovni model (Prisma)

Imena entitet v dokumentaciji projekta so slovenska. V kodi uporabljaj angleška:

| Dokumentacija | Koda |
|---|---|
| Uporabnik | `User` |
| Motocikel | `Motorcycle` |
| StanjeStevca | `OdometerReading` |
| Servis | `Service` |
| PostavkaServisa | `ServiceItem` |
| VrstaPosega | `ServiceType` |
| DostopDelavnice | `WorkshopAccess` |
| Priloga | `Attachment` |
| IzvozPDF | `PdfExport` |

Predlog sheme (izhodišče, smiselno dopolni):

```prisma
enum Role { OWNER WORKSHOP ADMIN }
enum AccessStatus { PENDING ACTIVE REVOKED }

model User {
  id            String   @id @default(uuid())
  email         String   @unique
  passwordHash  String
  firstName     String
  lastName      String
  role          Role     @default(OWNER)
  workshopName  String?  // samo za WORKSHOP
  motorcycles   Motorcycle[]      @relation("Owner")
  accesses      WorkshopAccess[]  @relation("Workshop")
  servicesAdded Service[]         @relation("AddedBy")
  createdAt     DateTime @default(now())
}

model Motorcycle {
  id             String   @id @default(uuid())
  ownerId        String
  owner          User     @relation("Owner", fields: [ownerId], references: [id])
  make           String
  model          String
  year           Int
  vin            String?
  plate          String?
  hasHourMeter   Boolean  @default(false)
  purchaseDate   DateTime?
  initialKm      Int      @default(0)
  initialHours   Float?
  readings       OdometerReading[]
  services       Service[]
  accesses       WorkshopAccess[]
  exports        PdfExport[]
  createdAt      DateTime @default(now())
}

model OdometerReading {
  id           String   @id @default(uuid())
  motorcycleId String
  motorcycle   Motorcycle @relation(fields: [motorcycleId], references: [id], onDelete: Cascade)
  date         DateTime
  km           Int?
  engineHours  Float?
}

model Service {
  id           String   @id @default(uuid())
  motorcycleId String
  motorcycle   Motorcycle @relation(fields: [motorcycleId], references: [id], onDelete: Cascade)
  date         DateTime
  km           Int?
  engineHours  Float?
  note         String?
  addedById    String
  addedBy      User     @relation("AddedBy", fields: [addedById], references: [id])
  items        ServiceItem[]
  attachments  Attachment[]
  createdAt    DateTime @default(now())
}

model ServiceItem {
  id            String  @id @default(uuid())
  serviceId     String
  service       Service @relation(fields: [serviceId], references: [id], onDelete: Cascade)
  serviceTypeId String
  serviceType   ServiceType @relation(fields: [serviceTypeId], references: [id])
  parts         String?
  price         Decimal? @db.Decimal(10, 2)
}

model ServiceType {
  id             String  @id   // npr. "oil-change"
  name           String        // npr. "Menjava olja in filtra"
  category       String        // Motor, Pogon, Zavore ...
  intervalKm     Int?
  intervalHours  Float?
  intervalMonths Int?
  items          ServiceItem[]
}

model WorkshopAccess {
  id           String   @id @default(uuid())
  motorcycleId String
  motorcycle   Motorcycle @relation(fields: [motorcycleId], references: [id], onDelete: Cascade)
  workshopId   String
  workshop     User     @relation("Workshop", fields: [workshopId], references: [id])
  validUntil   DateTime
  status       AccessStatus @default(ACTIVE)
}

model Attachment {
  id        String  @id @default(uuid())
  serviceId String
  service   Service @relation(fields: [serviceId], references: [id], onDelete: Cascade)
  path      String
  mimeType  String
  sizeBytes Int
}

model PdfExport {
  id           String   @id @default(uuid())
  motorcycleId String
  motorcycle   Motorcycle @relation(fields: [motorcycleId], references: [id], onDelete: Cascade)
  code         String   @unique
  sha256       String
  createdAt    DateTime @default(now())
}
```

### Seed (začetni podatki)

Vrste posegov (intervali; `null` = se ne spremlja):

| id | Naziv | Kategorija | km | ure | meseci |
|---|---|---|---|---|---|
| oil-change | Menjava olja in filtra | Motor | 6000 | 15 | 12 |
| air-filter | Zračni filter | Motor | 12000 | 30 | 24 |
| spark-plugs | Svečke | Motor | 12000 | null | 24 |
| valves | Pregled ventilov | Motor | 24000 | 50 | null |
| chain | Čiščenje in mazanje verige | Pogon | 600 | 5 | null |
| brake-pads | Zavorne ploščice – pregled | Zavore | 10000 | 20 | 12 |
| brake-fluid | Zavorna tekočina | Zavore | null | null | 24 |

Testni podatki (skladni s prototipom vmesnika):
- uporabnik Mihael Grmšek (OWNER), delavnica »Moto Center« (WORKSHOP), administrator Tine Brezigar (ADMIN)
- **Yamaha MT-07**, 2019, LJ AB-123, brez števca ur, trenutno 23.480 km; zadnji servis olja 12. 9. 2026 pri 22.960 km (vpisala delavnica, 145 €); veriga zadnjič pri 23.060 km
- **KTM 350 EXC-F**, 2021, terenski, s števcem ur, trenutno 112 h; zadnja menjava olja pri 95 h

## 8. REST API (`/api/v1`)

Vsak klic razen `auth/*` zahteva `Authorization: Bearer <JWT>`.

| Metoda | Pot | Kaj | Kdo | Prioriteta |
|---|---|---|---|---|
| POST | `/auth/register` | ustvari račun | vsi | Must |
| POST | `/auth/login` | vrne access (15 min) + refresh (7 dni) žeton | vsi | Must |
| POST | `/auth/refresh` | nov access žeton | vsi | Must |
| GET | `/users/me` | profil | prijavljen | Must |
| GET | `/motorcycles` | lastnikovi motocikli + najnujnejši naslednji poseg | OWNER | Must |
| POST | `/motorcycles` | doda motocikel | OWNER | Must |
| GET | `/motorcycles/:id` | podrobnosti | OWNER, WORKSHOP z dostopom | Must |
| PATCH | `/motorcycles/:id` | uredi | OWNER | Must |
| POST | `/motorcycles/:id/readings` | vpis stanja števca | OWNER | Must |
| GET | `/motorcycles/:id/readings` | vpisi števca, najnovejši prvi | OWNER | Must |
| DELETE | `/motorcycles/:id/readings/:readingId` | izbriše samostojen vpis števca | OWNER | Must |
| GET | `/motorcycles/:id/services` | zgodovina, najnovejše prvo | OWNER, WORKSHOP z dostopom | Must |
| POST | `/motorcycles/:id/services` | vnos servisa s postavkami | OWNER, WORKSHOP z dostopom | Must |
| GET | `/motorcycles/:id/schedule` | naslednji posegi s stanjem | OWNER, WORKSHOP z dostopom | Must |
| GET | `/catalog/service-types` | šifrant vrst posegov | vsi | Must |
| POST | `/catalog/service-types` | doda vrsto posega | ADMIN | Could |
| PUT | `/catalog/service-types/:id` | zamenja podatke vrste posega | ADMIN | Could |
| PUT | `/motorcycles/:id/services/:serviceId` | zamenja podatke servisa | avtor servisa (WORKSHOP 24 ur) | Must |
| DELETE | `/motorcycles/:id/services/:serviceId` | izbriše servis in njegov vpis števca | avtor servisa (WORKSHOP 24 ur) | Must |
| GET | `/motorcycles/:id/access` | delavnice z veljavnim dostopom | OWNER | Should |
| POST | `/motorcycles/:id/access` | dostop delavnici do datuma | OWNER | Should |
| DELETE | `/motorcycles/:id/access/:accessId` | preklic dostopa | OWNER | Should |
| GET | `/workshop/motorcycles` | motocikli z aktivnim dostopom | WORKSHOP | Should |
| POST | `/services/:id/attachments` | naloži JPG/PNG/PDF do 10 MB | avtor servisa | Should |
| GET | `/motorcycles/:id/export.pdf` | izvoz zgodovine | OWNER | Should |
| GET | `/push/key` | javni ključ VAPID, `null` = izklopljeno | OWNER | Could |
| POST | `/push/subscriptions` | naroči brskalnik na opomnike | OWNER | Could |
| GET | `/motorcycles/:id/costs?year=` | stroški po mesecih in vrsti | OWNER | Could |

Primer telesa `POST /motorcycles/:id/services`:

```json
{
  "date": "2026-09-12",
  "km": 22960,
  "engineHours": null,
  "items": [
    { "serviceTypeId": "oil-change", "parts": "Motul 7100 10W-40", "price": 98.00 }
  ],
  "note": ""
}
```

Ob vnosu servisa z `km`/`engineHours` se samodejno ustvari tudi `OdometerReading`.

## 9. Pravice

| Dejanje | OWNER | WORKSHOP | ADMIN |
|---|---|---|---|
| svoj motocikel: dodaj/uredi | da | ne | ne |
| vidi motocikel in zgodovino | svoje | samo z aktivnim dostopom (`status=ACTIVE`, `validUntil` v prihodnosti) | ne |
| vpiše servis | da | samo z aktivnim dostopom | ne |
| uredi/izbriše servis | svoje vnose | svoje vnose, 24 ur | ne |
| dostop delavnici | da | ne | ne |
| šifranti, uporabniki | ne | ne | da |

Izvedba: `JwtAuthGuard` → `RolesGuard` → preverjanje lastništva/dostopa v servisu (npr. `MotorcycleAccessService.assertCanRead(userId, motorcycleId)`).
Neobstoječ ali tuj motocikel vrne **404** (ne razkrij obstoja).

## 10. Algoritem za naslednji servis (jedro aplikacije)

Datoteka: `api/src/schedule/next-due.ts`, čista funkcija, brez baze.

Za vsako vrsto posega:
1. **Izhodišče** = zadnji servis, ki ima postavko te vrste (`date`, `km`, `engineHours`). Če ga ni: `purchaseDate` (ali `createdAt`) motocikla ter `initialKm` / `initialHours`.
2. **Trenutno stanje** = zadnji `OdometerReading` (najvišji km / ure) in današnji datum.
3. Za vsak interval, ki je nastavljen **in** ga motocikel spremlja (ure samo, če `hasHourMeter`), izračunaj delež, ki ga še ostane:
   - km: `(base.km + intervalKm - now.km) / intervalKm`
   - ure: `(base.hours + intervalHours - now.hours) / intervalHours`
   - čas: `daysBetween(today, dueDate) / daysBetween(base.date, dueDate)`, `dueDate = addMonths(base.date, intervalMonths)`
4. Odloča **najmanjši** delež (`worst`):
   - `worst < 0` → `OVERDUE`
   - `worst <= 0.3` **ali** do datumskega roka manj kot 30 dni → `SOON`
   - sicer `OK`
5. Vrni tudi, koliko ostane v enotah (npr. `remainingKm`, `remainingHours`, `remainingDays`), da odjemalec izpiše »čez 180 km« ali »2 h čez rok«.
6. Če vrsta posega nima nobenega uporabnega intervala za ta motocikel, jo preskoči.
7. Rezultat razvrsti po `worst` naraščajoče (najnujnejše prvo).

Predlagan tip:

```ts
type DueStatus = 'OK' | 'SOON' | 'OVERDUE';
interface NextDue {
  serviceTypeId: string;
  name: string;
  status: DueStatus;
  worst: number;            // najmanjši delež
  remainingKm?: number;     // negativno = čez rok
  remainingHours?: number;
  remainingDays?: number;
  dueKm?: number;
  dueHours?: number;
  dueDate?: string;         // ISO
}
```

### Obvezni enotski testi (sprejemni primeri)

| # | Primer | Pričakovano |
|---|---|---|
| 1 | KTM, olje 15 h, zadnja menjava pri 95 h, zdaj 112 h | `OVERDUE`, `remainingHours = -2` |
| 2 | MT-07, veriga 600 km, zadnjič 23.060 km, zdaj 23.480 km | `SOON`, `remainingKm = 180`, `worst = 0.3` |
| 3 | MT-07, olje 6000 km / 12 mes., zadnjič 22.960 km dne 12. 9. 2026, zdaj 23.480 km, danes 26. 12. 2026 | `OK` |
| 4 | motocikel brez števca ur, vrsta ima samo `intervalHours` | preskočeno (ni v rezultatu) |
| 5 | brez zgodovine, izhodišče = nakup | izračun od `initialKm` / nakupnega datuma |
| 6 | rok točno dosežen (`remaining = 0`) | `SOON` (ne `OVERDUE`) |
| 7 | datumski rok čez 20 dni, km še daleč | `SOON` zaradi < 30 dni |
| 8 | vsi trije intervali, najkrajši je čas | `worst` iz časovnega intervala |

Testi naj uporabljajo fiksen »danes« (podaj ga kot argument), ne `new Date()` znotraj funkcije.

## 11. Ostalo (Should/Could, šele po Must)

- **Priloge**: Multer, preveri tip in velikost, lokalno v `uploads/` ali S3-združljiva shramba; v bazi samo pot.
- **PDF**: `pdfkit`; podatki motocikla in zgodovina, ob izvozu zapiši `PdfExport` s kodo in SHA-256.
- **Opomniki**: `@nestjs/schedule`, dnevno ob 7.00; potisna obvestila prek Web Push (ključa VAPID), za Android pozneje FCM; isti opomnik največ enkrat na teden.

## 12. CI (GitHub Actions)

`.github/workflows/ci.yml` naj ob vsakem PR in pushu na `main` za `api/` naredi:
`npm ci` → `npx prisma generate` → `npm run lint` → `npm run typecheck` → `npm run build` → `npm run test:cov`
(enotski in e2e testi s PostgreSQL service containerjem, skupna pokritost ≥ 70 %).

## 13. Prvi koraki zate (Claude Code), po vrsti

1. Postavi monorepo strukturo, `docker-compose.yml` (PostgreSQL 16), `.gitignore`, `.env.example`, kratek `README.md` z navodili za zagon.
2. `api/`: NestJS projekt, Prisma shema iz točke 7, prva migracija, seed iz točke 7, Swagger na `/api/docs`, globalni `ValidationPipe`, prefiks `/api/v1`.
3. Modul `auth` (register, login, refresh, JWT guard, roles guard) + testi.
4. Modula `motorcycles` (CRUD + readings) in `catalog` (branje) + preverjanje lastništva + testi.
5. Modul `services` s postavkami (samodejni `OdometerReading`) + testi.
6. `schedule`: čista funkcija iz točke 10 z vsemi testi iz tabele, nato klic `GET /motorcycles/:id/schedule` in polje `nextDue` v `GET /motorcycles`.
7. CI workflow.
8. Šele nato Should: `access`, `attachments`, `export`.

Po vsakem koraku: zaženi teste, predlagaj sporočilo za commit in povej, kaj je naslednje.
Če se zdi, da korak ne bo končan do roka iz plana (točka 3), to povej in predlagaj, kaj izpustiti.
