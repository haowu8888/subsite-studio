import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getCurrentUser, USER_STATUS } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAiSummary, getPlatformAiAdminState } from "@/lib/ai-config";
import { isPassEnabled } from "@/lib/pass";
import { getPassUiState } from "@/lib/pass/ui";
import { REPORT_STATUS } from "@/lib/site-reports";
import { Navbar } from "@/components/Navbar";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export default async function DashboardPage() {
  const [user, hdrs] = await Promise.all([getCurrentUser(), headers()]);
  if (!user) {
    redirect("/login?next=/dashboard");
  }

  const currentHost = hdrs.get("host") || "localhost:3001";
  const passEnabled = isPassEnabled();

  const [
    sites,
    unreadGroups,
    aiSummary,
    pendingApprovalCount,
    openReportCount,
    pass,
    platformAiState,
  ] = await Promise.all([
      prisma.site.findMany({
        where: { ownerId: user.id },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          favicon: true,
          mode: true,
          templateKey: true,
          themeConfig: true,
          published: true,
          suspended: true,
          showInExplore: true,
          accessPasswordHash: true,
          views: true,
          updatedAt: true,
          _count: {
            select: { leads: true },
          },
        },
      }),
      prisma.siteLead.groupBy({
        by: ["siteId"],
        where: { read: false, site: { ownerId: user.id } },
        _count: { _all: true },
      }),
      getAiSummary(user.id),
      user.role === "ADMIN" && !passEnabled
        ? prisma.user.count({ where: { status: USER_STATUS.PENDING } })
        : Promise.resolve(0),
      user.role === "ADMIN"
        ? prisma.siteReport.count({ where: { status: REPORT_STATUS.OPEN } })
        : Promise.resolve(0),
      getPassUiState(user, { refresh: true }),
      user.role === "ADMIN" ? getPlatformAiAdminState() : Promise.resolve(null),
    ]);
  const platformAiModel =
    platformAiState?.savedConfig?.model ||
    platformAiState?.envFallback?.model ||
    null;
  const unreadBySite = new Map(unreadGroups.map((g) => [g.siteId, g._count._all]));

  const serializedSites = sites.map((s) => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    description: s.description,
    favicon: s.favicon,
    mode: s.mode,
    templateKey: s.templateKey,
    themeConfig: s.themeConfig,
    published: s.published,
    suspended: s.suspended,
    showInExplore: s.showInExplore,
    hasPassword: Boolean(s.accessPasswordHash),
    views: s.views,
    leadsCount: s._count.leads,
    unreadLeads: unreadBySite.get(s.id) ?? 0,
    updatedAt: s.updatedAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} pass={pass} />
      <DashboardClient
        user={user}
        initialSites={serializedSites}
        currentHost={currentHost}
        aiSummary={aiSummary}
        platformAiModel={platformAiModel}
        initialPass={pass}
        pendingApprovalCount={pendingApprovalCount}
        openReportCount={openReportCount}
      />
    </div>
  );
}
