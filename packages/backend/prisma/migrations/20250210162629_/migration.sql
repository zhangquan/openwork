-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ProviderModel" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "displayName" TEXT,
    "description" TEXT,
    "type" TEXT NOT NULL,
    "contextLength" INTEGER,
    "pricing" JSONB,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "isInstalled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "providerId" INTEGER NOT NULL,
    CONSTRAINT "ProviderModel_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "ProviderSetting" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_ProviderModel" ("contextLength", "createdAt", "description", "displayName", "id", "isEnabled", "isInstalled", "name", "pricing", "providerId", "type", "updatedAt") SELECT "contextLength", "createdAt", "description", "displayName", "id", "isEnabled", "isInstalled", "name", "pricing", "providerId", "type", "updatedAt" FROM "ProviderModel";
DROP TABLE "ProviderModel";
ALTER TABLE "new_ProviderModel" RENAME TO "ProviderModel";
CREATE UNIQUE INDEX "ProviderModel_providerId_name_key" ON "ProviderModel"("providerId", "name");
CREATE TABLE "new_ProviderSetting" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "provider" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "apiEndpoint" TEXT,
    "apiKey" TEXT,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "isLocal" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_ProviderSetting" ("apiEndpoint", "apiKey", "createdAt", "id", "isEnabled", "isLocal", "provider", "updatedAt") SELECT "apiEndpoint", "apiKey", "createdAt", "id", "isEnabled", "isLocal", "provider", "updatedAt" FROM "ProviderSetting";
DROP TABLE "ProviderSetting";
ALTER TABLE "new_ProviderSetting" RENAME TO "ProviderSetting";
CREATE UNIQUE INDEX "ProviderSetting_provider_key" ON "ProviderSetting"("provider");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
