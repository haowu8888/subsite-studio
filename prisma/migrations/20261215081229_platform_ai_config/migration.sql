-- CreateTable
CREATE TABLE "PlatformAiConfig" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'default',
    "providerName" TEXT NOT NULL DEFAULT '平台默认模型',
    "baseUrl" TEXT NOT NULL DEFAULT 'https://api.openai.com/v1',
    "apiKey" TEXT NOT NULL,
    "model" TEXT NOT NULL DEFAULT 'gpt-4o-mini',
    "updatedAt" DATETIME NOT NULL
);
