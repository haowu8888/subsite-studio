import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { cookies, headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  parseContentConfig,
  parseThemeConfig,
  SiteMode,
  TemplateKey,
} from "@/lib/templates";
import { SubSiteRenderer } from "@/components/site-renderer/SubSiteRenderer";
import { SitePasswordGate } from "@/components/site-renderer/SitePasswordGate";
import { ViewTracker } from "@/components/site-renderer/ViewTracker";
import { ReportSiteButton } from "@/components/site-renderer/ReportSiteButton";
import { getPlatformOrigin, normalizeSlug } from "@/lib/domain";
import { isSiteUnlocked, siteAccessCookieName } from "@/lib/site-access";
import {
  appendReferralParams,
  buildSubsiteJsonLd,
  getPlatformBaseUrl,
  serializeJsonLd,
} from "@/lib/seo";
import { Ban, Lock } from "lucide-react";

// generateMetadata 与页面共用同一次查询
const findSite = cache((slug: string) =>
  prisma.site.findUnique({ where: { slug } })
);

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const slug = normalizeSlug(rawSlug);
  const site = await findSite(slug);

  if (!site) {
    return {
      title: `${slug} — 该子网站可免费认领 | 灵站工坊`,
      robots: { index: false },
    };
  }

  const hidden = !site.published || site.suspended || Boolean(site.accessPasswordHash);
  const origin = getPlatformBaseUrl((await headers()).get("host"));
  const title = `${site.favicon ? `${site.favicon} ` : ""}${site.name}`;
  const description = hidden ? undefined : site.description || `${site.name} 官方网站`;

  return {
    title,
    description,
    robots: hidden ? { index: false, follow: false } : undefined,
    alternates: hidden ? undefined : { canonical: `${origin}/s/${site.slug}` },
    openGraph: hidden
      ? undefined
      : {
          title,
          description,
          url: `${origin}/s/${site.slug}`,
          type: "website",
        },
  };
}

export default async function SubSitePage({ params }: PageProps) {
  const { slug: rawSlug } = await params;
  const slug = normalizeSlug(rawSlug);

  const hdrs = await headers();
  const platformHomeUrl = getPlatformOrigin(hdrs.get("host") || "localhost:3000");

  const site = await findSite(slug);

  // 未被注册的子站点后缀 -> 404 + 认领引导页（见 not-found.tsx）
  if (!site) {
    notFound();
  }

  // 角色以数据库为准，不信任会话令牌里可能过期的 role
  const viewer = await getCurrentUser();
  const isOwner =
    Boolean(viewer) && (viewer?.id === site.ownerId || viewer?.role === "ADMIN");
  const isAdmin = viewer?.role === "ADMIN";

  // 被平台下线的站点只有管理员能看内容；站主能看到下线原因
  if (site.suspended && !isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
            <Ban className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold">该网站已被平台下线</h1>
          <p className="text-slate-500 text-sm mt-2">
            {isOwner
              ? `下线原因：${site.suspendReason || "违反平台使用规范"}。如有疑问请联系平台管理员。`
              : "该子网站因违反平台使用规范，已暂停访问。"}
          </p>
          <a
            href={platformHomeUrl}
            className="inline-block mt-6 text-sm font-semibold text-indigo-600 hover:text-indigo-500"
          >
            前往灵站工坊首页 →
          </a>
        </div>
      </div>
    );
  }

  if (!site.published && !isOwner) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold">{site.name} 正在维护升级中</h1>
          <p className="text-slate-500 text-sm mt-2">
            站点主理人已暂时将此子网站设为草稿状态，请稍后再来访问。
          </p>
          <a
            href={platformHomeUrl}
            className="inline-block mt-6 text-sm font-semibold text-indigo-600 hover:text-indigo-500"
          >
            前往灵站工坊首页 →
          </a>
        </div>
      </div>
    );
  }

  if (site.accessPasswordHash && !isOwner) {
    const cookieStore = await cookies();
    const unlocked = isSiteUnlocked(
      site.id,
      site.accessPasswordHash,
      cookieStore.get(siteAccessCookieName(site.id))?.value
    );
    if (!unlocked) {
      return (
        <SitePasswordGate
          siteId={site.id}
          name={site.name}
          favicon={site.favicon}
          platformHomeUrl={platformHomeUrl}
        />
      );
    }
  }

  const theme = parseThemeConfig(site.themeConfig, site.templateKey);
  const content = parseContentConfig(site.contentConfig, site.templateKey);
  const origin = getPlatformBaseUrl(hdrs.get("host"));
  const isIndexable = site.published && !site.suspended && !site.accessPasswordHash;
  const referralHomeUrl = appendReferralParams(platformHomeUrl, site.slug);

  return (
    <>
      {isIndexable && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(buildSubsiteJsonLd(origin, site)),
          }}
        />
      )}
      {!site.published && isOwner && (
        <div className="bg-amber-500 text-slate-950 text-xs sm:text-sm font-semibold py-2 px-4 text-center flex items-center justify-center gap-3">
          <span>📝 草稿预览模式：当前子网站尚未公开上线，仅你本人可见</span>
          <a
            href={`${platformHomeUrl}/dashboard/sites/${site.id}`}
            className="underline font-bold"
          >
            返回编辑器发布
          </a>
        </div>
      )}
      {site.suspended && isAdmin && (
        <div className="bg-rose-600 text-white text-xs sm:text-sm font-semibold py-2 px-4 text-center">
          ⛔ 该站点已被下线（{site.suspendReason || "未填写原因"}），仅管理员可见
        </div>
      )}
      {site.published && !isOwner && <ViewTracker siteId={site.id} />}
      {!isOwner && <ReportSiteButton siteId={site.id} />}
      <SubSiteRenderer
        siteId={site.id}
        name={site.name}
        favicon={site.favicon}
        mode={site.mode as SiteMode}
        templateKey={site.templateKey as TemplateKey}
        theme={theme}
        content={content}
        customHtml={site.customHtml}
        platformHomeUrl={referralHomeUrl}
      />
    </>
  );
}
