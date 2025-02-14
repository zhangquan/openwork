/*
  Warnings:

  - You are about to drop the column `modelName` on the `ConversationSettings` table. All the data in the column will be lost.
  - You are about to drop the column `provider` on the `ConversationSettings` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ConversationSettings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "modelId" INTEGER NOT NULL DEFAULT 1,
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
INSERT INTO "new_ConversationSettings" ("conversationId", "createdAt", "id", "updatedAt") SELECT "conversationId", "createdAt", "id", "updatedAt" FROM "ConversationSettings";
DROP TABLE "ConversationSettings";
ALTER TABLE "new_ConversationSettings" RENAME TO "ConversationSettings";
CREATE UNIQUE INDEX "ConversationSettings_conversationId_key" ON "ConversationSettings"("conversationId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
