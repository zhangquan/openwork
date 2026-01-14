/*
  Warnings:

  - You are about to drop the column `contextLength` on the `ProviderModel` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ProviderModel" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "displayName" TEXT,
    "description" TEXT,
    "type" TEXT NOT NULL,
    "modelArgs" JSONB,
    "pricing" JSONB,
    "isInstalled" BOOLEAN DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "isDefault" BOOLEAN DEFAULT false,
    "providerId" TEXT NOT NULL,
    CONSTRAINT "ProviderModel_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "ProviderSetting" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_ProviderModel" ("createdAt", "description", "displayName", "id", "isDefault", "isInstalled", "name", "pricing", "providerId", "type", "updatedAt") SELECT "createdAt", "description", "displayName", "id", "isDefault", "isInstalled", "name", "pricing", "providerId", "type", "updatedAt" FROM "ProviderModel";
DROP TABLE "ProviderModel";
ALTER TABLE "new_ProviderModel" RENAME TO "ProviderModel";
CREATE UNIQUE INDEX "ProviderModel_name_key" ON "ProviderModel"("name");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
