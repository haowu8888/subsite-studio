import { prisma } from "./prisma";

export const ADMIN_SITES_PAGE_SIZE = 50;

export interface AdminSiteQuery {
  q?: string;
  suspendedOnly?: boolean;
  page?: number;
}

/** 管理员查看全部站点：按站名、slug、站主昵称或邮箱搜索，最近更新的在前 */
export async function listSitesForAdmin({ q = "", suspendedOnly = false, page = 1 }: AdminSiteQuery) {
  const keyword = q.trim().slice(0, 100);
  const where = {
    ...(suspendedOnly ? { suspended: true } : {}),
    ...(keyword
      ? {
          OR: [
            { name: { contains: keyword } },
            { slug: { contains: keyword.toLowerCase() } },
            { owner: { email: { contains: keyword.toLowerCase() } } },
            { owner: { name: { contains: keyword } } },
          ],
        }
      : {}),
  };
  const current = Math.max(1, Math.floor(page) || 1);
  const [total, rows] = await Promise.all([
    prisma.site.count({ where }),
    prisma.site.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (current - 1) * ADMIN_SITES_PAGE_SIZE,
      take: ADMIN_SITES_PAGE_SIZE,
      select: {
        id: true,
        slug: true,
        name: true,
        favicon: true,
        published: true,
        accessPasswordHash: true,
        suspended: true,
        suspendReason: true,
        views: true,
        createdAt: true,
        owner: { select: { name: true, email: true } },
        _count: { select: { reports: { where: { status: "OPEN" } } } },
      },
    }),
  ]);
  return {
    total,
    page: current,
    pageSize: ADMIN_SITES_PAGE_SIZE,
    sites: rows.map((s) => ({
      id: s.id,
      slug: s.slug,
      name: s.name,
      favicon: s.favicon,
      published: s.published,
      hasPassword: Boolean(s.accessPasswordHash),
      suspended: s.suspended,
      suspendReason: s.suspendReason,
      views: s.views,
      createdAt: s.createdAt.toISOString(),
      ownerName: s.owner.name,
      ownerEmail: s.owner.email,
      openReports: s._count.reports,
    })),
  };
}

export type AdminSiteList = Awaited<ReturnType<typeof listSitesForAdmin>>;
export type AdminSiteItem = AdminSiteList["sites"][number];
