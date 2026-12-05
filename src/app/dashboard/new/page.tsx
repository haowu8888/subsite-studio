import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeSlug } from "@/lib/domain";
import { Navbar } from "@/components/Navbar";
import { NewSiteWizard } from "@/components/dashboard/NewSiteWizard";

interface PageProps {
  searchParams: Promise<{ slug?: string; mode?: string }>;
}

export default async function NewSitePage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  if (!user) {
    const target = sp.slug
      ? `/dashboard/new?slug=${encodeURIComponent(sp.slug)}`
      : "/dashboard/new";
    redirect(`/login?next=${encodeURIComponent(target)}`);
  }

  const hdrs = await headers();
  const currentHost = hdrs.get("host") || "localhost:3001";

  let defaultSlug = sp.slug ? normalizeSlug(sp.slug) : "";
  let slugPreVerified = false;

  if (!defaultSlug) {
    defaultSlug = `site-${randomBytes(2).toString("hex")}`;
    const existing = await prisma.site.findUnique({
      where: { slug: defaultSlug },
      select: { id: true },
    });
    if (existing) {
      defaultSlug = `site-${randomBytes(3).toString("hex")}`;
    }
    slugPreVerified = true;
  }

  const userAi = await prisma.userAiConfig.findUnique({
    where: { userId: user.id },
    select: { providerName: true, model: true, apiKey: true },
  });

  const aiSummary =
    userAi && userAi.apiKey
      ? { providerName: userAi.providerName, model: userAi.model }
      : null;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />
      <NewSiteWizard
        initialSlug={defaultSlug}
        slugPreVerified={slugPreVerified}
        initialTab={
          sp.mode === "ai"
            ? "AI"
            : sp.mode === "html"
            ? "HTML"
            : "TEMPLATE"
        }
        currentHost={currentHost}
        aiSummary={aiSummary}
      />
    </div>
  );
}
