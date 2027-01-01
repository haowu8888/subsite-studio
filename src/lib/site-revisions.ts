import { prisma } from "./prisma";

const MAX_REVISIONS_PER_SITE = 15;

export interface SnapshotSource {
  id: string;
  name: string;
  description: string;
  favicon: string;
  mode: string;
  templateKey: string;
  themeConfig: string;
  contentConfig: string;
  customHtml: string;
}

/** 为站点创建一条历史快照，并自动裁剪超出上限的旧快照 */
export async function createSiteRevision(
  site: SnapshotSource,
  label = "手动保存"
) {
  const created = await prisma.siteRevision.create({
    data: {
      siteId: site.id,
      label: label.slice(0, 60),
      name: site.name,
      description: site.description,
      favicon: site.favicon,
      mode: site.mode,
      templateKey: site.templateKey,
      themeConfig: site.themeConfig,
      contentConfig: site.contentConfig,
      customHtml: site.customHtml,
    },
  });

  const stale = await prisma.siteRevision.findMany({
    where: { siteId: site.id },
    orderBy: { createdAt: "desc" },
    skip: MAX_REVISIONS_PER_SITE,
    select: { id: true },
  });
  if (stale.length > 0) {
    await prisma.siteRevision
      .deleteMany({ where: { id: { in: stale.map((r) => r.id) } } })
      .catch(() => {});
  }

  return created;
}
