-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ConversationSettings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "modelId" TEXT,
    "temperature" REAL NOT NULL DEFAULT 0.7,
    "maxTokens" INTEGER,
    "topP" REAL NOT NULL DEFAULT 1.0,
    "topK" INTEGER,
    "presencePenalty" REAL NOT NULL DEFAULT 0.0,
    "frequencyPenalty" REAL NOT NULL DEFAULT 0.0,
    "systemPrompt" TEXT,
    "stop" TEXT,
    "conversationId" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ConversationSettings_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ConversationSettings" ("conversationId", "createdAt", "frequencyPenalty", "id", "maxTokens", "modelId", "presencePenalty", "stop", "systemPrompt", "temperature", "topK", "topP", "updatedAt") SELECT "conversationId", "createdAt", "frequencyPenalty", "id", "maxTokens", "modelId", "presencePenalty", "stop", "systemPrompt", "temperature", "topK", "topP", "updatedAt" FROM "ConversationSettings";
DROP TABLE "ConversationSettings";
ALTER TABLE "new_ConversationSettings" RENAME TO "ConversationSettings";
CREATE UNIQUE INDEX "ConversationSettings_conversationId_key" ON "ConversationSettings"("conversationId");
CREATE TABLE "new_Settings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "initialized" BOOLEAN NOT NULL DEFAULT false,
    "userId" INTEGER,
    "vectorDb" TEXT NOT NULL DEFAULT 'chroma',
    "embeddingModelId" TEXT,
    "llmModelId" TEXT,
    "chunkSize" INTEGER NOT NULL DEFAULT 1000,
    "overlap" INTEGER NOT NULL DEFAULT 200,
    "radius" REAL NOT NULL DEFAULT 0.6,
    "ragType" TEXT NOT NULL DEFAULT 'naiverag',
    "speechModelId" TEXT,
    "transcriptionModelId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Settings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Settings" ("chunkSize", "createdAt", "embeddingModelId", "id", "initialized", "llmModelId", "overlap", "radius", "ragType", "speechModelId", "transcriptionModelId", "updatedAt", "userId", "vectorDb") SELECT "chunkSize", "createdAt", "embeddingModelId", "id", "initialized", "llmModelId", "overlap", "radius", "ragType", "speechModelId", "transcriptionModelId", "updatedAt", "userId", "vectorDb" FROM "Settings";
DROP TABLE "Settings";
ALTER TABLE "new_Settings" RENAME TO "Settings";
CREATE UNIQUE INDEX "Settings_userId_key" ON "Settings"("userId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
