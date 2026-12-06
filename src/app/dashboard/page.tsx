import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAiSummary } from "@/lib/ai-config";
import { Navbar } from "@/components/Navbar";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/dashboard");
  }

  const hdrs = await headers();
  const currentHost = hdrs.get("host") || "localhost:3001";

  const [sites, unreadGroups, aiSummary] = await Promise.all([
    prisma.site.findMany({
      where: { ownerId: user.id },
      orderBy: { updatedAt: "desc" },
      include: {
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
  ]);
  const unreadBySite = new Map(unreadGroups.map((g) => [g.siteId, g._count._all]));

  const serializedSites = sites.map((s) => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    description: s.description,
    favicon: s.favicon,
    mode: s.mode,
    templateKey: s.templateKey,
    published: s.published,
    showInExplore: s.showInExplore,
    views: s.views,
    leadsCount: s._count.leads,
    unreadLeads: unreadBySite.get(s.id) ?? 0,
    updatedAt: s.updatedAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />
      <DashboardClient
        user={user}
        initialSites={serializedSites}
        currentHost={currentHost}
        aiSummary={aiSummary}
      />
    </div>
  );
}
