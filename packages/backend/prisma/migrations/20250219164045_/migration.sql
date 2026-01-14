/*
  Warnings:

  - You are about to drop the column `embeddingProviderId` on the `Settings` table. All the data in the column will be lost.
  - You are about to drop the column `speechModel` on the `Settings` table. All the data in the column will be lost.
  - You are about to drop the column `transcriptionModel` on the `Settings` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "ProviderModel_providerId_name_key";

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Settings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "initialized" BOOLEAN NOT NULL DEFAULT false,
    "userId" INTEGER,
    "vectorDb" TEXT NOT NULL DEFAULT 'chroma',
    "embeddingModelId" INTEGER,
    "llmModelId" INTEGER,
    "chunkSize" INTEGER NOT NULL DEFAULT 1000,
    "overlap" INTEGER NOT NULL DEFAULT 200,
    "radius" REAL NOT NULL DEFAULT 0.6,
    "ragType" TEXT NOT NULL DEFAULT 'naiverag',
    "speechModelId" TEXT DEFAULT 'whisper',
    "transcriptionModelId" TEXT DEFAULT 'whisper',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Settings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Settings" ("chunkSize", "createdAt", "embeddingModelId", "id", "initialized", "overlap", "radius", "ragType", "updatedAt", "userId", "vectorDb") SELECT "chunkSize", "createdAt", "embeddingModelId", "id", "initialized", "overlap", "radius", "ragType", "updatedAt", "userId", "vectorDb" FROM "Settings";
DROP TABLE "Settings";
ALTER TABLE "new_Settings" RENAME TO "Settings";
CREATE UNIQUE INDEX "Settings_userId_key" ON "Settings"("userId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
