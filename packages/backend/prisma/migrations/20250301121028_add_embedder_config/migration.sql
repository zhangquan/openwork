/*
  Warnings:

  - You are about to drop the column `chunksCount` on the `Document` table. All the data in the column will be lost.
  - You are about to drop the column `contentLength` on the `Document` table. All the data in the column will be lost.
  - You are about to drop the column `contentSummary` on the `Document` table. All the data in the column will be lost.
  - You are about to drop the column `embedderId` on the `Document` table. All the data in the column will be lost.
  - You are about to drop the column `embeddingCreatedAt` on the `Document` table. All the data in the column will be lost.
  - You are about to drop the column `embeddingUpdatedAt` on the `Document` table. All the data in the column will be lost.
  - You are about to drop the column `processingError` on the `Document` table. All the data in the column will be lost.
  - You are about to drop the column `processingMeta` on the `Document` table. All the data in the column will be lost.
  - You are about to drop the column `processingStatus` on the `Document` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Document" (
    "id" TEXT NOT NULL PRIMARY KEY,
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
    "hashId" TEXT NOT NULL,
    "embedderConfig" JSONB,
    "isFolder" BOOLEAN NOT NULL DEFAULT false,
    "parentId" TEXT,
    CONSTRAINT "Document_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Document" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Document" ("content", "createdAt", "fileName", "filePath", "fileSize", "fileType", "hashId", "id", "isDeleted", "isFolder", "parentId", "summary", "tags", "title", "updatedAt") SELECT "content", "createdAt", "fileName", "filePath", "fileSize", "fileType", "hashId", "id", "isDeleted", "isFolder", "parentId", "summary", "tags", "title", "updatedAt" FROM "Document";
DROP TABLE "Document";
ALTER TABLE "new_Document" RENAME TO "Document";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
