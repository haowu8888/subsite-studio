-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PlatformAiConfig" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'default',
    "providerName" TEXT NOT NULL DEFAULT '平台默认模型',
    "baseUrl" TEXT NOT NULL DEFAULT 'https://api.openai.com/v1',
    "apiKey" TEXT NOT NULL,
    "model" TEXT NOT NULL DEFAULT 'gpt-4o-mini',
    "pointsPerGenerate" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_PlatformAiConfig" ("apiKey", "baseUrl", "id", "model", "providerName", "updatedAt") SELECT "apiKey", "baseUrl", "id", "model", "providerName", "updatedAt" FROM "PlatformAiConfig";
DROP TABLE "PlatformAiConfig";
ALTER TABLE "new_PlatformAiConfig" RENAME TO "PlatformAiConfig";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
