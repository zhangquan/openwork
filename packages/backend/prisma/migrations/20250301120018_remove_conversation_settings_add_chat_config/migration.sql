/*
  Warnings:

  - You are about to drop the `ConversationSettings` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN "chatConfig" JSONB;

-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "ConversationSettings";
PRAGMA foreign_keys=on;
