-- CreateTable
CREATE TABLE "Settings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "aiProvider" TEXT NOT NULL DEFAULT 'ollama',
    "defaultModel" TEXT NOT NULL DEFAULT 'llama2',
    "vectorDb" TEXT NOT NULL DEFAULT 'chroma',
    "embeddingModel" TEXT NOT NULL DEFAULT 'nomic-embed-text',
    "chunkSize" INTEGER NOT NULL DEFAULT 1000,
    "overlap" INTEGER NOT NULL DEFAULT 200,
    "speechModel" TEXT NOT NULL DEFAULT 'whisper',
    "transcriptionModel" TEXT NOT NULL DEFAULT 'whisper',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
