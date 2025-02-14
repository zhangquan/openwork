/*
  Warnings:

  - You are about to drop the column `embeddingStatus` on the `Document` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Document" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title" TEXT NOT NULL,
    "content" TEXT,
    "summary" TEXT,
    "filePath" TEXT,
    "fileName" TEXT,
    "fileSize" INTEGER,
    "fileType" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "tags" TEXT,
    "hashId" TEXT,
    "processingStatus" TEXT NOT NULL DEFAULT 'NONE',
    "contentSummary" TEXT,
    "contentLength" INTEGER,
    "chunksCount" INTEGER,
    "processingError" TEXT,
    "processingMeta" TEXT,
    "embeddingCreatedAt" DATETIME,
    "embeddingUpdatedAt" DATETIME
);
INSERT INTO "new_Document" ("content", "createdAt", "fileName", "filePath", "fileSize", "fileType", "hashId", "id", "isDeleted", "summary", "tags", "title", "updatedAt") SELECT "content", "createdAt", "fileName", "filePath", "fileSize", "fileType", "hashId", "id", "isDeleted", "summary", "tags", "title", "updatedAt" FROM "Document";
DROP TABLE "Document";
ALTER TABLE "new_Document" RENAME TO "Document";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
