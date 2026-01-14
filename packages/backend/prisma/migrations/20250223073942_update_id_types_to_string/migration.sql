/*
  Warnings:

  - The primary key for the `Conversation` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `ConversationSettings` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `Document` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `Message` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `ProviderModel` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `ProviderSetting` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `Settings` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `User` table will be changed. If it partially fails, the table could be left without primary key constraint.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Conversation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT,
    "userId" TEXT NOT NULL DEFAULT 'default',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Conversation" ("createdAt", "id", "name", "updatedAt", "userId") SELECT "createdAt", "id", "name", "updatedAt", "userId" FROM "Conversation";
DROP TABLE "Conversation";
ALTER TABLE "new_Conversation" RENAME TO "Conversation";
CREATE TABLE "new_ConversationSettings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "modelId" TEXT NOT NULL,
    "temperature" REAL NOT NULL DEFAULT 0.7,
    "maxTokens" INTEGER,
    "topP" REAL NOT NULL DEFAULT 1.0,
    "topK" INTEGER,
    "presencePenalty" REAL NOT NULL DEFAULT 0.0,
    "frequencyPenalty" REAL NOT NULL DEFAULT 0.0,
    "systemPrompt" TEXT,
    "stop" TEXT,
    "conversationId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ConversationSettings_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ConversationSettings" ("conversationId", "createdAt", "frequencyPenalty", "id", "maxTokens", "modelId", "presencePenalty", "stop", "systemPrompt", "temperature", "topK", "topP", "updatedAt") SELECT "conversationId", "createdAt", "frequencyPenalty", "id", "maxTokens", "modelId", "presencePenalty", "stop", "systemPrompt", "temperature", "topK", "topP", "updatedAt" FROM "ConversationSettings";
DROP TABLE "ConversationSettings";
ALTER TABLE "new_ConversationSettings" RENAME TO "ConversationSettings";
CREATE UNIQUE INDEX "ConversationSettings_conversationId_key" ON "ConversationSettings"("conversationId");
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
    "processingStatus" TEXT NOT NULL DEFAULT 'NONE',
    "contentSummary" TEXT,
    "contentLength" INTEGER,
    "chunksCount" INTEGER,
    "processingError" TEXT,
    "processingMeta" TEXT,
    "embeddingCreatedAt" DATETIME,
    "embeddingUpdatedAt" DATETIME,
    "isFolder" BOOLEAN NOT NULL DEFAULT false,
    "parentId" TEXT,
    CONSTRAINT "Document_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Document" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Document" ("chunksCount", "content", "contentLength", "contentSummary", "createdAt", "embeddingCreatedAt", "embeddingUpdatedAt", "fileName", "filePath", "fileSize", "fileType", "hashId", "id", "isDeleted", "isFolder", "parentId", "processingError", "processingMeta", "processingStatus", "summary", "tags", "title", "updatedAt") SELECT "chunksCount", "content", "contentLength", "contentSummary", "createdAt", "embeddingCreatedAt", "embeddingUpdatedAt", "fileName", "filePath", "fileSize", "fileType", "hashId", "id", "isDeleted", "isFolder", "parentId", "processingError", "processingMeta", "processingStatus", "summary", "tags", "title", "updatedAt" FROM "Document";
DROP TABLE "Document";
ALTER TABLE "new_Document" RENAME TO "Document";
CREATE TABLE "new_Message" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Message" ("content", "conversationId", "createdAt", "id", "role", "updatedAt") SELECT "content", "conversationId", "createdAt", "id", "role", "updatedAt" FROM "Message";
DROP TABLE "Message";
ALTER TABLE "new_Message" RENAME TO "Message";
CREATE TABLE "new_ProviderModel" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "displayName" TEXT,
    "description" TEXT,
    "type" TEXT NOT NULL,
    "contextLength" INTEGER,
    "pricing" JSONB,
    "isInstalled" BOOLEAN DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "isDefault" BOOLEAN DEFAULT false,
    "providerId" TEXT NOT NULL,
    CONSTRAINT "ProviderModel_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "ProviderSetting" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_ProviderModel" ("contextLength", "createdAt", "description", "displayName", "id", "isDefault", "isInstalled", "name", "pricing", "providerId", "type", "updatedAt") SELECT "contextLength", "createdAt", "description", "displayName", "id", "isDefault", "isInstalled", "name", "pricing", "providerId", "type", "updatedAt" FROM "ProviderModel";
DROP TABLE "ProviderModel";
ALTER TABLE "new_ProviderModel" RENAME TO "ProviderModel";
CREATE UNIQUE INDEX "ProviderModel_name_key" ON "ProviderModel"("name");
CREATE TABLE "new_ProviderSetting" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "provider" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "apiEndpoint" TEXT,
    "apiKey" TEXT,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "isLocal" BOOLEAN NOT NULL DEFAULT false,
    "isInstalled" BOOLEAN DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_ProviderSetting" ("apiEndpoint", "apiKey", "createdAt", "id", "isDefault", "isEnabled", "isInstalled", "isLocal", "provider", "updatedAt") SELECT "apiEndpoint", "apiKey", "createdAt", "id", "isDefault", "isEnabled", "isInstalled", "isLocal", "provider", "updatedAt" FROM "ProviderSetting";
DROP TABLE "ProviderSetting";
ALTER TABLE "new_ProviderSetting" RENAME TO "ProviderSetting";
CREATE UNIQUE INDEX "ProviderSetting_provider_key" ON "ProviderSetting"("provider");
CREATE TABLE "new_Settings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "initialized" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT,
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
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "username" TEXT NOT NULL,
    "displayName" TEXT,
    "email" TEXT,
    "avatar" TEXT,
    "theme" TEXT DEFAULT 'light',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_User" ("avatar", "createdAt", "displayName", "email", "id", "theme", "updatedAt", "username") SELECT "avatar", "createdAt", "displayName", "email", "id", "theme", "updatedAt", "username" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
