/*
  Warnings:

  - You are about to drop the `Folder` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the column `folderId` on the `Document` table. All the data in the column will be lost.

*/
-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "Folder";
PRAGMA foreign_keys=on;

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
    "hashId" TEXT NOT NULL,
    "processingStatus" TEXT NOT NULL DEFAULT 'NONE',
    "contentSummary" TEXT,
    "contentLength" INTEGER,
    "chunksCount" INTEGER,
    "processingError" TEXT,
    "processingMeta" TEXT,
    "embeddingCreatedAt" DATETIME,
    "embeddingUpdatedAt" DATETIME,
    "isFolder" BOOLEAN NOT NULL DEFAULT false,
    "parentId" INTEGER,
    CONSTRAINT "Document_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Document" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Document" ("chunksCount", "content", "contentLength", "contentSummary", "createdAt", "embeddingCreatedAt", "embeddingUpdatedAt", "fileName", "filePath", "fileSize", "fileType", "hashId", "id", "isDeleted", "processingError", "processingMeta", "processingStatus", "summary", "tags", "title", "updatedAt") SELECT "chunksCount", "content", "contentLength", "contentSummary", "createdAt", "embeddingCreatedAt", "embeddingUpdatedAt", "fileName", "filePath", "fileSize", "fileType", "hashId", "id", "isDeleted", "processingError", "processingMeta", "processingStatus", "summary", "tags", "title", "updatedAt" FROM "Document";
DROP TABLE "Document";
ALTER TABLE "new_Document" RENAME TO "Document";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
