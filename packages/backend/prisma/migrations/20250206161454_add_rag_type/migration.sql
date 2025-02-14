-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Settings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "initialized" BOOLEAN NOT NULL DEFAULT false,
    "aiProvider" TEXT NOT NULL DEFAULT 'ollama',
    "defaultModel" TEXT NOT NULL DEFAULT 'llama2',
    "vectorDb" TEXT NOT NULL DEFAULT 'chroma',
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
INSERT INTO "new_Settings" ("aiProvider", "chunkSize", "createdAt", "defaultModel", "embeddingModel", "id", "initialized", "overlap", "radius", "speechModel", "theme", "transcriptionModel", "updatedAt", "username", "vectorDb") SELECT "aiProvider", "chunkSize", "createdAt", "defaultModel", "embeddingModel", "id", "initialized", "overlap", "radius", "speechModel", "theme", "transcriptionModel", "updatedAt", "username", "vectorDb" FROM "Settings";
DROP TABLE "Settings";
ALTER TABLE "new_Settings" RENAME TO "Settings";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
