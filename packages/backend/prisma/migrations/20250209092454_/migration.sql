/*
  Warnings:

  - You are about to drop the column `theme` on the `Settings` table. All the data in the column will be lost.
  - You are about to drop the column `username` on the `Settings` table. All the data in the column will be lost.

*/
-- CreateTable
CREATE TABLE "User" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "username" TEXT NOT NULL,
    "displayName" TEXT,
    "email" TEXT,
    "avatar" TEXT,
    "theme" TEXT DEFAULT 'light',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Settings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "initialized" BOOLEAN NOT NULL DEFAULT false,
    "userId" INTEGER,
    "vectorDb" TEXT NOT NULL DEFAULT 'chroma',
    "embeddingModelId" INTEGER,
    "embeddingProviderId" INTEGER,
    "chunkSize" INTEGER NOT NULL DEFAULT 1000,
    "overlap" INTEGER NOT NULL DEFAULT 200,
    "radius" REAL NOT NULL DEFAULT 0.6,
    "ragType" TEXT NOT NULL DEFAULT 'naiverag',
    "speechModel" TEXT NOT NULL DEFAULT 'whisper',
    "transcriptionModel" TEXT NOT NULL DEFAULT 'whisper',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Settings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Settings_embeddingModelId_fkey" FOREIGN KEY ("embeddingModelId") REFERENCES "ProviderModel" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Settings_embeddingProviderId_fkey" FOREIGN KEY ("embeddingProviderId") REFERENCES "ProviderSetting" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Settings" ("chunkSize", "createdAt", "embeddingModelId", "embeddingProviderId", "id", "initialized", "overlap", "radius", "ragType", "speechModel", "transcriptionModel", "updatedAt", "vectorDb") SELECT "chunkSize", "createdAt", "embeddingModelId", "embeddingProviderId", "id", "initialized", "overlap", "radius", "ragType", "speechModel", "transcriptionModel", "updatedAt", "vectorDb" FROM "Settings";
DROP TABLE "Settings";
ALTER TABLE "new_Settings" RENAME TO "Settings";
CREATE UNIQUE INDEX "Settings_userId_key" ON "Settings"("userId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
