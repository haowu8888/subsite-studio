import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSiteUrls } from "@/lib/domain";
import { getTemplateMeta } from "@/lib/templates";
import { getPlatformBaseUrl, serializeJsonLd } from "@/lib/seo";
import { Navbar } from "@/components/Navbar";
import { Code2, Eye, Plus, Search, Users } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  const origin = getPlatformBaseUrl((await headers()).get("host"));
  return {
    title: "公开子网站广场 — 探索社区精选案例",
    description:
      "浏览灵站工坊社区创作者使用 SaaS 模板、个人名片、AI 建站与自定义 HTML 打造的真实独立网站案例。",
    alternates: { canonical: `${origin}/explore` },
    openGraph: {
      title: "公开子网站广场 — 灵站工坊",
      description: "探索由社区动态生成的独立子站与行业模板作品，30 秒免费创建同款。",
      url: `${origin}/explore`,
      type: "website",
    },
  };
}

interface PageProps {
  searchParams: Promise<{ q?: string; mode?: string }>;
}

export default async function ExplorePage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const modeFilter = sp.mode || "ALL";

  const [user, hdrs, sites] = await Promise.all([
    getCurrentUser(),
    headers(),
    prisma.site.findMany({
      where: {
        published: true,
        suspended: false,
        accessPasswordHash: "",
        showInExplore: true,
        ...(modeFilter === "TEMPLATE" || modeFilter === "CUSTOM_HTML"
          ? { mode: modeFilter }
          : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q } },
                { slug: { contains: q.toLowerCase() } },
                { description: { contains: q } },
              ],
            }
          : {}),
      },
      orderBy: [{ views: "desc" }, { updatedAt: "desc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        favicon: true,
        mode: true,
        templateKey: true,
        views: true,
        owner: {
          select: { name: true },
        },
      },
    }),
  ]);
  const currentHost = hdrs.get("host") || "localhost:3000";
  const origin = getPlatformBaseUrl(currentHost);

  return (
    <div className="min-h-screen bg-slate-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "灵站工坊公开子网站广场",
            url: `${origin}/explore`,
            numberOfItems: sites.length,
          }),
        }}
      />
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              公开子网站广场
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              探索社区用户使用模板、AI 与自定义代码动态生成的精彩独立站点
            </p>
          </div>

          <Link
            href="/dashboard/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>我也要免费生成一个</span>
          </Link>
        </div>

        {/* 搜索与类型筛选栏 */}
        <form
          action="/explore"
          method="GET"
          className="bg-white border border-slate-200 rounded-2xl p-3 mb-8 flex flex-col sm:flex-row gap-3"
        >
          <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="按站点名称、域名后缀或关键词搜索..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>

          <select
            name="mode"
            defaultValue={modeFilter}
            className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-200/70 text-sm text-slate-700 outline-none"
          >
            <option value="ALL">全部建站类型</option>
            <option value="TEMPLATE">可视化模板站</option>
            <option value="CUSTOM_HTML">自定义 HTML 源码站</option>
          </select>

          <button
            type="submit"
            className="px-6 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition"
          >
            筛选
          </button>
        </form>

        {sites.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-sm text-slate-500">
            没有找到符合筛选条件的公开子网站。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sites.map((site) => {
              const urls = getSiteUrls(site.slug, currentHost);
              const tpl = getTemplateMeta(site.templateKey);
              return (
                <div
                  key={site.id}
                  className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-2xl">
                        {site.favicon || "🚀"}
                      </div>
                      <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                        {site.mode === "CUSTOM_HTML" ? (
                          <span className="inline-flex items-center gap-1 text-violet-600">
                            <Code2 className="w-3 h-3" /> 自定义 HTML
                          </span>
                        ) : (
                          tpl.name
                        )}
                      </span>
                    </div>

                    <h2 className="font-bold text-lg text-slate-900">
                      {site.name}
                    </h2>
                    <div className="text-xs font-mono text-indigo-600 mt-0.5 truncate">
                      {urls.subdomainDisplay}
                    </div>
                    <p className="text-xs text-slate-500 mt-2.5 line-clamp-2 min-h-[32px]">
                      {site.description}
                    </p>

                    <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" /> {site.owner.name}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" /> {site.views} PV
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 gap-2">
                    <a
                      href={urls.subdomainUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="py-2 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold text-center transition"
                    >
                      🌐 子域名打开
                    </a>
                    <a
                      href={urls.subpathUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold text-center transition"
                    >
                      🔗 子路径打开
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
