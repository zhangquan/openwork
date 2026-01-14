/*
  Warnings:

  - A unique constraint covering the columns `[name]` on the table `ProviderModel` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "ProviderModel_name_key" ON "ProviderModel"("name");
