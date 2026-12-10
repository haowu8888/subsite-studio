import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { getPlatformBaseUrl } from "@/lib/seo";
import { TEMPLATE_LIST } from "@/lib/templates";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = getPlatformBaseUrl();
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${origin}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${origin}/explore`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${origin}/templates`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...TEMPLATE_LIST.map((tpl) => ({
      url: `${origin}/templates/${tpl.key}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
  ];

  try {
    const publicSites = await prisma.site.findMany({
      where: {
        published: true,
        suspended: false,
        accessPasswordHash: "",
        showInExplore: true,
      },
      orderBy: [{ views: "desc" }, { updatedAt: "desc" }],
      take: 5000,
      select: { slug: true, updatedAt: true },
    });

    for (const site of publicSites) {
      entries.push({
        url: `${origin}/s/${site.slug}`,
        lastModified: site.updatedAt,
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }
  } catch {
    // Fallback cleanly if database is unavailable during build-time evaluation
  }

  return entries;
}
