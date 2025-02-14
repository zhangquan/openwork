/*
  Warnings:

  - You are about to drop the column `embeddingModel` on the `Settings` table. All the data in the column will be lost.
  - You are about to drop the column `embeddingModelProvider` on the `Settings` table. All the data in the column will be lost.
  - You are about to drop the column `embeddingProvider` on the `Settings` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Settings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "initialized" BOOLEAN NOT NULL DEFAULT false,
    "vectorDb" TEXT NOT NULL DEFAULT 'chroma',
    "embeddingModelId" INTEGER,
    "embeddingProviderId" INTEGER,
    "chunkSize" INTEGER NOT NULL DEFAULT 1000,
    "overlap" INTEGER NOT NULL DEFAULT 200,
    "radius" REAL NOT NULL DEFAULT 0.6,
    "ragType" TEXT NOT NULL DEFAULT 'naiverag',
    "speechModel" TEXT NOT NULL DEFAULT 'whisper',
    "transcriptionModel" TEXT NOT NULL DEFAULT 'whisper',
    "username" TEXT,
    "theme" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Settings_embeddingModelId_fkey" FOREIGN KEY ("embeddingModelId") REFERENCES "ProviderModel" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Settings_embeddingProviderId_fkey" FOREIGN KEY ("embeddingProviderId") REFERENCES "ProviderSetting" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Settings" ("chunkSize", "createdAt", "id", "initialized", "overlap", "radius", "ragType", "speechModel", "theme", "transcriptionModel", "updatedAt", "username", "vectorDb") SELECT "chunkSize", "createdAt", "id", "initialized", "overlap", "radius", "ragType", "speechModel", "theme", "transcriptionModel", "updatedAt", "username", "vectorDb" FROM "Settings";
DROP TABLE "Settings";
ALTER TABLE "new_Settings" RENAME TO "Settings";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
