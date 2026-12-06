import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAiSummary } from "@/lib/ai-config";
import { SiteEditorClient } from "@/components/editor/SiteEditorClient";
import {
  parseContentConfig,
  parseThemeConfig,
  SiteMode,
  TemplateKey,
} from "@/lib/templates";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function SiteEditorPage({ params }: PageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/dashboard");
  }

  const { id } = await params;
  const [site, aiSummary] = await Promise.all([
    prisma.site.findUnique({
      where: { id },
      include: {
        leads: {
          orderBy: { createdAt: "desc" },
          take: 100,
        },
      },
    }),
    getAiSummary(user.id),
  ]);

  if (!site || (site.ownerId !== user.id && user.role !== "ADMIN")) {
    notFound();
  }

  const hdrs = await headers();
  const currentHost = hdrs.get("host") || "localhost:3001";

  const initialData = {
    id: site.id,
    name: site.name,
    slug: site.slug,
    description: site.description,
    favicon: site.favicon,
    mode: (site.mode === "CUSTOM_HTML" ? "CUSTOM_HTML" : "TEMPLATE") as SiteMode,
    templateKey: site.templateKey as TemplateKey,
    themeConfig: parseThemeConfig(site.themeConfig, site.templateKey),
    contentConfig: parseContentConfig(site.contentConfig, site.templateKey),
    customHtml: site.customHtml,
    aiPrompt: site.aiPrompt,
    published: site.published,
    showInExplore: site.showInExplore,
    views: site.views,
    hasPassword: Boolean(site.accessPasswordHash),
    leads: site.leads.map((l) => ({
      id: l.id,
      visitorName: l.visitorName,
      visitorContact: l.visitorContact,
      message: l.message,
      read: l.read,
      createdAt: l.createdAt.toISOString(),
    })),
  };

  return (
    <SiteEditorClient
      initialSite={initialData}
      currentHost={currentHost}
      aiSummary={aiSummary}
    />
  );
}
