import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAiSummary } from "@/lib/ai-config";
import { getPassUiState } from "@/lib/pass/ui";
import { isMailEnabled } from "@/lib/mailer";
import { getRootHostname } from "@/lib/domain";
import { SiteEditorClient } from "@/components/editor/SiteEditorClient";
import {
  parseContentConfig,
  parseThemeConfig,
  SiteMode,
  TemplateKey,
} from "@/lib/templates";

import type { EditorTab } from "@/components/editor/types";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}

const VALID_TABS: EditorTab[] = ["CONTENT", "AI", "THEME", "LEADS"];

export default async function SiteEditorPage({ params, searchParams }: PageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/dashboard");
  }

  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const rawTab = (sp.tab || "").toUpperCase() as EditorTab;
  const initialTab: EditorTab = VALID_TABS.includes(rawTab) ? rawTab : "CONTENT";
  const [site, aiSummary, pass] = await Promise.all([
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
    getPassUiState(user, { refresh: true }),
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
    customDomain: site.customDomain || "",
    notifyEmail: site.notifyEmail,
    notifyWebhookUrl: site.notifyWebhookUrl || "",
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
      rootHostname={getRootHostname()}
      mailEnabled={isMailEnabled()}
      aiSummary={aiSummary}
      initialPass={pass}
      initialTab={initialTab}
    />
  );
}
