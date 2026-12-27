# MotoService

Digitalna servisna knjižica za motocikle: lastnik vpisuje servise in stanje števca,
aplikacija pa izračuna, kdaj je na vrsti naslednji poseg. Študentski projekt, UL FRI.

## Struktura

| Mapa | Vsebina |
|---|---|
| `api/` | zaledje (NestJS, Prisma, PostgreSQL) |
| `web/` | spletni odjemalec (React, Vite) |
| `android/` | aplikacija za Android (Kotlin, Jetpack Compose) |

Obseg, podatkovni model, API in konvencije so opisani v [CLAUDE.md](CLAUDE.md).

## Lokalni zagon

Potrebuješ [Node.js 24 LTS](https://nodejs.org/) in [Docker Desktop](https://www.docker.com/products/docker-desktop/) (mora biti zagnan).

1. Zaženi bazo iz korena repozitorija:

   ```
   docker compose up -d --wait
   ```

2. Pripravi konfiguracijo zaledja:

   ```
   cp api/.env.example api/.env
   ```

3. Postavi in zaženi zaledje:

   ```
   cd api
   npm ci
   npm run db:generate
   npm run db:deploy
   npm run db:seed
   npm run start:dev
   ```

API je na <http://localhost:3000/api/v1>, dokumentacija Swagger pa na <http://localhost:3000/api/docs>.

### Spletni odjemalec

```
cd web
cp .env.example .env.local
npm ci
npm run dev
```

Aplikacija je na <http://localhost:5173>. Drugih vrat zaledje ne dovoli (`CORS_ORIGIN`).
Za delo brez lokalnega zaledja v `web/.env.local` nastavi `VITE_API_URL` na nameščeno zaledje (primer je v datoteki).

Aplikacija v `android/` še ni postavljena.

### Testni računi

Seed ustvari tri račune z geslom `motoservice123` (samo za lokalni razvoj):
`lastnik@example.com`, `delavnica@example.com` in `admin@example.com`.

### Ukazi v `api/`

| Ukaz | Kaj naredi |
|---|---|
| `npm run lint` | preveri slog kode |
| `npm test` | enotski testi |
| `npm run test:e2e` | testi e2e (potrebujejo zagnano bazo, tečejo v ločeni bazi `motoservice_test`) |
| `npm run test:cov` | enotski in e2e testi s skupno pokritostjo (vsaj 70 %) |
| `npm run typecheck` | preveri tipe, tudi v testih |
| `npm run db:migrate -- --name <ime>` | ustvari novo migracijo po spremembi sheme |

### Ukazi v `web/`

| Ukaz | Kaj naredi |
|---|---|
| `npm run dev` | razvojni strežnik |
| `npm run lint` | preveri slog kode (oblikovanje popravi `npm run format`) |
| `npm run typecheck` | preveri tipe |
| `npm test` | testi |
| `npm run build` | produkcijska različica v `web/dist/` |

Klici zaledja so v `web/src/api/client.ts`. Nove klice dodaj tja prek `request()`, ki sam doda in osveži žeton.

### Baza

Baza posluša na `localhost:5432` (uporabnik, geslo in ime baze: `motoservice`).
Ustaviš jo z `docker compose down`. Z `docker compose down -v` izbrišeš tudi vse podatke v njej.

## Namestitev (Render)

| Del | Naslov |
|---|---|
| spletni odjemalec | <https://motoservice-web.onrender.com> |
| zaledje | <https://motoservice-api.onrender.com/api/docs> |

Nastavitve so v [render.yaml](render.yaml): zaledje in baza PostgreSQL 16 v Frankfurtu ter spletni odjemalec kot statična stran.

1. V [Render](https://dashboard.render.com/) izberi **New → Blueprint** in poveži ta repozitorij (veja `main`).
2. Vpiši `DEMO_PASSWORD`, geslo za demo račune (vsaj 8 znakov, ne `motoservice123`).
   Če ga pustiš praznega, se demo računi ne ustvarijo.
3. Potrdi. Ključa za JWT in povezavo z bazo nastavi Render sam.
4. Preveri, da delujeta oba naslova zgoraj in prijava.

Če Render kateri od storitev dodeli drugačen naslov, v `render.yaml` popravi `CORS_ORIGIN` (naslov odjemalca)
oziroma `VITE_API_URL` (naslov zaledja).

Vsaka sprememba na `main` se namesti sama, ko CI uspe. Migracije in šifrant se posodobijo ob zagonu.

### Potisna obvestila

Lastnik jih vklopi na seznamu motociklov. Zaledje vsak dan ob 7.00 preveri roke in o vsakem posegu, ki je kmalu na
vrsti ali zamuja, obvesti največ enkrat na teden. Brez ključev so obvestila izklopljena in gumba v aplikaciji ni.

1. V mapi `api/` zaženi `npx web-push generate-vapid-keys`.
2. V Render pri storitvi `motoservice-api` pod **Environment** vpiši `VAPID_PUBLIC_KEY` in `VAPID_PRIVATE_KEY`
   (lokalno v `api/.env`). Zasebnega ključa ne commitaj. Ob menjavi ključev morajo uporabniki obvestila znova vklopiti.

Brezplačno zaledje ponoči spi, zato ga zjutraj zbudi [reminders.yml](.github/workflows/reminders.yml).
Če je bilo ob 7.00 ugasnjeno, preveri roke ob zagonu (med 7.00 in 21.00).

Omejitve brezplačnega paketa:

- Zaledje po 15 minutah mirovanja zaspi, prvi naslednji klic zato traja približno minuto.
- **Baza poteče 30 dni po nastanku.** Brez nadgradnje se 14 dni pozneje izbriše z vsemi podatki. Varnostnih kopij ni.

## Delo z Gitom

Veje `feat/<ime>` in `fix/<ime>`, na `main` samo prek PR z vsaj enim pregledom in zelenim CI.
