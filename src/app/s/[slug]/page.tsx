import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  parseContentConfig,
  parseThemeConfig,
  SiteMode,
  TemplateKey,
} from "@/lib/templates";
import { SubSiteRenderer } from "@/components/site-renderer/SubSiteRenderer";
import { normalizeSlug } from "@/lib/domain";
import { Sparkles, Lock, ArrowRight } from "lucide-react";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const slug = normalizeSlug(rawSlug);
  const site = await prisma.site.findUnique({
    where: { slug },
    select: { name: true, description: true, favicon: true, published: true },
  });

  if (!site) {
    return {
      title: `${slug} — 该子网站可免费认领 | 灵站工坊`,
    };
  }

  return {
    title: `${site.favicon ? `${site.favicon} ` : ""}${site.name}`,
    description: site.description || `${site.name} 官方网站`,
  };
}

export default async function SubSitePage({ params, searchParams }: PageProps) {
  const { slug: rawSlug } = await params;
  const { preview } = await searchParams;
  const slug = normalizeSlug(rawSlug);

  const hdrs = await headers();
  const rawHost = hdrs.get("host") || "localhost:3000";
  const [hostname, port] = rawHost.split(":");
  let baseHost = hostname;
  if (hostname.endsWith(".localhost")) baseHost = "localhost";
  else if (hostname.endsWith(".lvh.me")) baseHost = "lvh.me";
  const isLocal =
    baseHost === "localhost" ||
    baseHost === "127.0.0.1" ||
    baseHost === "lvh.me";
  const platformHomeUrl = `${isLocal ? "http" : "https"}://${baseHost}${
    port ? `:${port}` : ""
  }`;

  const site = await prisma.site.findUnique({
    where: { slug },
  });

  // 未被注册的子站点后缀 -> 引导一键认领创建！
  if (!site) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 sm:p-10 text-center shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center mx-auto mb-5">
            <Sparkles className="w-7 h-7" />
          </div>
          <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 mb-3">
            🎉 黄金后缀尚未被占用
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            「{slug}」还没有主人
          </h1>
          <p className="text-slate-400 text-sm sm:text-base mt-3 leading-relaxed">
            你可以立即在灵站工坊免费认领该专属地址，支持模板配置、AI 一键生成或自定义 HTML 建站。
          </p>
          <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={`${platformHomeUrl}/dashboard/new?slug=${encodeURIComponent(
                slug
              )}`}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-sm transition"
            >
              <span>立即认领 {slug}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <Link
              href={platformHomeUrl}
              className="inline-flex items-center justify-center px-5 py-3 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 text-sm font-medium transition"
            >
              返回平台首页
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const session = await getSession();
  const isOwner =
    Boolean(session) &&
    (session?.userId === site.ownerId || session?.role === "ADMIN");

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

  // 非预览模式下累加访问量
  if (preview !== "1") {
    prisma.site
      .update({
        where: { id: site.id },
        data: { views: { increment: 1 } },
      })
      .catch(() => {});
  }

  const theme = parseThemeConfig(site.themeConfig, site.templateKey);
  const content = parseContentConfig(site.contentConfig, site.templateKey);

  return (
    <>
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
      <SubSiteRenderer
        siteId={site.id}
        name={site.name}
        favicon={site.favicon}
        mode={site.mode as SiteMode}
        templateKey={site.templateKey as TemplateKey}
        theme={theme}
        content={content}
        customHtml={site.customHtml}
        platformHomeUrl={platformHomeUrl}
      />
    </>
  );
}
