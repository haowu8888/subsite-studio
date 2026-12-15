import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAiSummary } from "@/lib/ai-config";
import { normalizeSlug } from "@/lib/domain";
import { getPassUiState } from "@/lib/pass/ui";
import { isValidTemplateKey } from "@/lib/seo";
import { Navbar } from "@/components/Navbar";
import { NewSiteWizard } from "@/components/dashboard/NewSiteWizard";

interface PageProps {
  searchParams: Promise<{ slug?: string; mode?: string; template?: string }>;
}

export default async function NewSitePage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  if (!user) {
    const query = new URLSearchParams();
    if (sp.slug) query.set("slug", sp.slug);
    if (sp.mode) query.set("mode", sp.mode);
    if (sp.template) query.set("template", sp.template);
    const qs = query.toString();
    const target = qs ? `/dashboard/new?${qs}` : "/dashboard/new";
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

  const [aiSummary, pass] = await Promise.all([
    getAiSummary(user.id),
    getPassUiState(user, { refresh: true }),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} pass={pass} />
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
        initialTemplate={
          isValidTemplateKey(sp.template) ? sp.template : undefined
        }
        currentHost={currentHost}
        aiSummary={aiSummary}
        initialPass={pass}
      />
    </div>
  );
}
