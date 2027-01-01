import { prisma } from "./prisma";
import { statDayKey } from "./site-stats";

export async function recordAdminAudit(params: {
  adminId: string;
  adminName: string;
  action: string;
  targetType: string;
  targetId?: string;
  detail?: string;
}) {
  try {
    await prisma.adminAuditLog.create({
      data: {
        adminId: params.adminId,
        adminName: params.adminName,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId || "",
        detail: (params.detail || "").slice(0, 300),
      },
    });
  } catch (err) {
    console.warn("[admin_audit_failed]", err);
  }
}

export async function getAdminOverviewData() {
  const days: string[] = [];
  const now = Date.now();
  for (let i = 13; i >= 0; i--) {
    days.push(statDayKey(new Date(now - i * 86_400_000)));
  }

  const [
    totalUsers,
    totalSites,
    publishedSites,
    suspendedSites,
    totalLeads,
    openReports,
    viewsAgg,
    dailyRows,
    topSites,
    consumedAgg,
    refundedAgg,
    recentLogs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.site.count(),
    prisma.site.count({ where: { published: true, suspended: false } }),
    prisma.site.count({ where: { suspended: true } }),
    prisma.siteLead.count(),
    prisma.siteReport.count({ where: { status: "OPEN" } }),
    prisma.site.aggregate({ _sum: { views: true } }),
    prisma.siteDailyStat.groupBy({
      by: ["day"],
      where: { day: { gte: days[0] } },
      _sum: { views: true, leads: true },
    }),
    prisma.site.findMany({
      orderBy: [{ views: "desc" }, { updatedAt: "desc" }],
      take: 8,
      select: {
        id: true,
        name: true,
        slug: true,
        favicon: true,
        views: true,
        published: true,
        suspended: true,
        owner: { select: { name: true } },
        _count: { select: { leads: true } },
      },
    }),
    prisma.pointLedger.aggregate({
      where: { type: "consume" },
      _sum: { points: true },
      _count: { _all: true },
    }),
    prisma.pointLedger.aggregate({
      where: { type: "refund" },
      _sum: { points: true },
      _count: { _all: true },
    }),
    prisma.adminAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  const dailyMap = new Map(
    dailyRows.map((r) => [
      r.day,
      { views: r._sum.views ?? 0, leads: r._sum.leads ?? 0 },
    ])
  );

  return {
    kpis: {
      totalUsers,
      totalSites,
      publishedSites,
      suspendedSites,
      totalViews: viewsAgg._sum.views ?? 0,
      totalLeads,
      openReports,
      aiCallsCount: consumedAgg._count._all,
      pointsConsumed: Math.abs(consumedAgg._sum.points ?? 0),
      pointsRefunded: Math.abs(refundedAgg._sum.points ?? 0),
    },
    trend14d: days.map((day) => ({
      day,
      views: dailyMap.get(day)?.views ?? 0,
      leads: dailyMap.get(day)?.leads ?? 0,
    })),
    topSites: topSites.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      favicon: s.favicon,
      views: s.views,
      leadsCount: s._count.leads,
      published: s.published,
      suspended: s.suspended,
      ownerName: s.owner.name,
    })),
    auditLogs: recentLogs.map((l) => ({
      id: l.id,
      adminName: l.adminName,
      action: l.action,
      targetType: l.targetType,
      targetId: l.targetId,
      detail: l.detail,
      createdAt: l.createdAt.toISOString(),
    })),
  };
}
