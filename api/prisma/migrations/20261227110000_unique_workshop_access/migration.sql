-- DropIndex
DROP INDEX "WorkshopAccess_motorcycleId_idx";

-- CreateIndex
CREATE UNIQUE INDEX "WorkshopAccess_motorcycleId_workshopId_key" ON "WorkshopAccess"("motorcycleId", "workshopId");

