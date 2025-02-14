/*
  Warnings:

  - You are about to drop the column `embeddingModelProvider` on the `Settings` table. All the data in the column will be lost.

*/
-- CreateTable
CREATE TABLE "ProviderModel" (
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
    "providerId" INTEGER NOT NULL,
    CONSTRAINT "ProviderModel_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "ProviderSetting" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Settings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "initialized" BOOLEAN NOT NULL DEFAULT false,
    "vectorDb" TEXT NOT NULL DEFAULT 'chroma',
    "embeddingModel" TEXT,
    "embeddingProvider" TEXT,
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

-- CreateIndex
CREATE UNIQUE INDEX "ProviderModel_providerId_name_key" ON "ProviderModel"("providerId", "name");
