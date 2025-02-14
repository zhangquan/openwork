-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ProviderSetting" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "provider" TEXT NOT NULL,
    "apiEndpoint" TEXT,
    "apiKey" TEXT,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "isLocal" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_ProviderSetting" ("apiEndpoint", "apiKey", "createdAt", "id", "isEnabled", "provider", "updatedAt") SELECT "apiEndpoint", "apiKey", "createdAt", "id", "isEnabled", "provider", "updatedAt" FROM "ProviderSetting";
DROP TABLE "ProviderSetting";
ALTER TABLE "new_ProviderSetting" RENAME TO "ProviderSetting";
CREATE UNIQUE INDEX "ProviderSetting_provider_key" ON "ProviderSetting"("provider");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
