import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPassUiState } from "@/lib/pass/ui";
import { Navbar } from "@/components/Navbar";
import { GlobalLeadsClient } from "@/components/dashboard/GlobalLeadsClient";

const PAGE_SIZE = 20;

export default async function GlobalLeadsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/dashboard/leads");
  }

  const [pass, sites, total, unreadTotal, leads] = await Promise.all([
    getPassUiState(user),
    prisma.site.findMany({
      where: { ownerId: user.id },
      orderBy: { updatedAt: "desc" },
      select: { id: true, name: true, favicon: true },
    }),
    prisma.siteLead.count({ where: { site: { ownerId: user.id } } }),
    prisma.siteLead.count({
      where: { site: { ownerId: user.id }, read: false },
    }),
    prisma.siteLead.findMany({
      where: { site: { ownerId: user.id } },
      orderBy: { createdAt: "desc" },
      take: PAGE_SIZE,
      include: {
        site: { select: { id: true, name: true, slug: true, favicon: true } },
      },
    }),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} pass={pass} />
      <GlobalLeadsClient
        initialLeads={leads.map((l) => ({
          id: l.id,
          siteId: l.siteId,
          siteName: l.site.name,
          siteSlug: l.site.slug,
          siteFavicon: l.site.favicon,
          visitorName: l.visitorName,
          visitorContact: l.visitorContact,
          message: l.message,
          read: l.read,
          createdAt: l.createdAt.toISOString(),
        }))}
        initialTotal={total}
        initialUnreadTotal={unreadTotal}
        pageSize={PAGE_SIZE}
        sites={sites}
      />
    </div>
  );
}
