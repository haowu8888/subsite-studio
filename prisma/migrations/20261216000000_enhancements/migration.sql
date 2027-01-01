-- AlterTable
ALTER TABLE "Site" ADD COLUMN "customDomain" TEXT;
ALTER TABLE "Site" ADD COLUMN "notifyEmail" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Site" ADD COLUMN "notifyWebhookUrl" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "SiteRevision" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "label" TEXT NOT NULL DEFAULT '手动保存',
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "favicon" TEXT NOT NULL DEFAULT '🚀',
    "mode" TEXT NOT NULL,
    "templateKey" TEXT NOT NULL,
    "themeConfig" TEXT NOT NULL,
    "contentConfig" TEXT NOT NULL,
    "customHtml" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SiteRevision_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SiteReferrerStat" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "SiteReferrerStat_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SiteClickStat" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "siteId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SiteClickStat_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AdminAuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "adminId" TEXT NOT NULL,
    "adminName" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL DEFAULT '',
    "detail" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "Site_customDomain_key" ON "Site"("customDomain");

-- CreateIndex
CREATE INDEX "SiteRevision_siteId_createdAt_idx" ON "SiteRevision"("siteId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SiteReferrerStat_siteId_day_source_key" ON "SiteReferrerStat"("siteId", "day", "source");

-- CreateIndex
CREATE INDEX "SiteReferrerStat_siteId_day_idx" ON "SiteReferrerStat"("siteId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "SiteClickStat_siteId_label_url_key" ON "SiteClickStat"("siteId", "label", "url");

-- CreateIndex
CREATE INDEX "SiteClickStat_siteId_clicks_idx" ON "SiteClickStat"("siteId", "clicks");

-- CreateIndex
CREATE INDEX "AdminAuditLog_createdAt_idx" ON "AdminAuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "AdminAuditLog_adminId_createdAt_idx" ON "AdminAuditLog"("adminId", "createdAt");
