/*
  Warnings:

  - You are about to drop the column `apiSecret` on the `ProviderSetting` table. All the data in the column will be lost.
  - You are about to drop the column `aiProvider` on the `Settings` table. All the data in the column will be lost.
  - You are about to drop the column `defaultModel` on the `Settings` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ProviderSetting" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "provider" TEXT NOT NULL,
    "apiEndpoint" TEXT,
    "apiKey" TEXT,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_ProviderSetting" ("apiEndpoint", "apiKey", "createdAt", "id", "isEnabled", "provider", "updatedAt") SELECT "apiEndpoint", "apiKey", "createdAt", "id", "isEnabled", "provider", "updatedAt" FROM "ProviderSetting";
DROP TABLE "ProviderSetting";
ALTER TABLE "new_ProviderSetting" RENAME TO "ProviderSetting";
CREATE UNIQUE INDEX "ProviderSetting_provider_key" ON "ProviderSetting"("provider");
CREATE TABLE "new_Settings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "initialized" BOOLEAN NOT NULL DEFAULT false,
    "vectorDb" TEXT NOT NULL DEFAULT 'chroma',
    "embeddingModelProvider" TEXT NOT NULL DEFAULT 'ollama',
    "embeddingModel" TEXT NOT NULL DEFAULT 'nomic-embed-text',
    "chunkSize" INTEGER NOT NULL DEFAULT 1000,
    "overlap" INTEGER NOT NULL DEFAULT 200,
    "radius" REAL NOT NULL DEFAULT 0.6,
    "ragType" TEXT NOT NULL DEFAULT 'naiverag',
    "speechModel" TEXT NOT NULL DEFAULT 'whisper',
    "transcriptionModel" TEXT NOT NULL DEFAULT 'whisper',
    "username" TEXT,
    "theme" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Settings" ("chunkSize", "createdAt", "embeddingModel", "id", "initialized", "overlap", "radius", "ragType", "speechModel", "theme", "transcriptionModel", "updatedAt", "username", "vectorDb") SELECT "chunkSize", "createdAt", "embeddingModel", "id", "initialized", "overlap", "radius", "ragType", "speechModel", "theme", "transcriptionModel", "updatedAt", "username", "vectorDb" FROM "Settings";
DROP TABLE "Settings";
ALTER TABLE "new_Settings" RENAME TO "Settings";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
