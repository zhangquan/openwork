-- CreateTable
CREATE TABLE "Folder" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "parentId" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Folder_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Folder" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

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
    "folderId" INTEGER,
    CONSTRAINT "Document_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "Folder" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Document" ("chunksCount", "content", "contentLength", "contentSummary", "createdAt", "embeddingCreatedAt", "embeddingUpdatedAt", "fileName", "filePath", "fileSize", "fileType", "hashId", "id", "isDeleted", "processingError", "processingMeta", "processingStatus", "summary", "tags", "title", "updatedAt") SELECT "chunksCount", "content", "contentLength", "contentSummary", "createdAt", "embeddingCreatedAt", "embeddingUpdatedAt", "fileName", "filePath", "fileSize", "fileType", "hashId", "id", "isDeleted", "processingError", "processingMeta", "processingStatus", "summary", "tags", "title", "updatedAt" FROM "Document";
DROP TABLE "Document";
ALTER TABLE "new_Document" RENAME TO "Document";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
