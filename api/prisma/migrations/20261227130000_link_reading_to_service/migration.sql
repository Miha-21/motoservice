-- AlterTable
ALTER TABLE "OdometerReading" ADD COLUMN     "serviceId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "OdometerReading_serviceId_key" ON "OdometerReading"("serviceId");

-- AddForeignKey
ALTER TABLE "OdometerReading" ADD CONSTRAINT "OdometerReading_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Obstoječe vpise števca poveže s servisi, s katerimi so nastali.
WITH services AS (
  SELECT *, row_number() OVER (
    PARTITION BY "motorcycleId", "date", "km", "engineHours" ORDER BY "id"
  ) AS n
  FROM "Service"
  WHERE "km" IS NOT NULL OR "engineHours" IS NOT NULL
), readings AS (
  SELECT *, row_number() OVER (
    PARTITION BY "motorcycleId", "date", "km", "engineHours" ORDER BY "id"
  ) AS n
  FROM "OdometerReading"
)
UPDATE "OdometerReading" AS target
SET "serviceId" = services."id"
FROM services
JOIN readings
  ON readings."motorcycleId" = services."motorcycleId"
  AND readings."date" = services."date"
  AND readings."km" IS NOT DISTINCT FROM services."km"
  AND readings."engineHours" IS NOT DISTINCT FROM services."engineHours"
  AND readings.n = services.n
WHERE target."id" = readings."id";
