import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { getPassUiState } from "@/lib/pass/ui";
import { prisma } from "@/lib/prisma";
import { TEMPLATE_LIST } from "@/lib/templates";
import { getPlatformBaseUrl, isValidTemplateKey, serializeJsonLd } from "@/lib/seo";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { PublicSiteCard } from "@/components/PublicSiteCard";
import { Compass, Flame, Clock, Plus, RotateCcw, Search } from "lucide-react";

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
  searchParams: Promise<{
    q?: string;
    mode?: string;
    template?: string;
    sort?: string;
    page?: string;
  }>;
}

const EXPLORE_PAGE_SIZE = 12;

function buildExploreHref(params: {
  q?: string;
  mode?: string;
  template?: string;
  sort?: string;
  page?: number;
}) {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.mode && params.mode !== "ALL") sp.set("mode", params.mode);
  if (params.template && params.template !== "ALL") sp.set("template", params.template);
  if (params.sort && params.sort !== "popular") sp.set("sort", params.sort);
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  const qs = sp.toString();
  return qs ? `/explore?${qs}` : "/explore";
}

export default async function ExplorePage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const modeFilter =
    sp.mode === "TEMPLATE" || sp.mode === "CUSTOM_HTML" ? sp.mode : "ALL";
  const templateFilter =
    sp.template && isValidTemplateKey(sp.template) ? sp.template : "ALL";
  const sort = sp.sort === "latest" ? "latest" : "popular";
  const page = Math.max(1, Number.parseInt(sp.page || "1", 10) || 1);

  const hasActiveFilter =
    Boolean(q) || modeFilter !== "ALL" || templateFilter !== "ALL" || sort !== "popular";

  const whereClause = {
    published: true,
    suspended: false,
    accessPasswordHash: "",
    showInExplore: true,
    ...(modeFilter !== "ALL" ? { mode: modeFilter } : {}),
    ...(templateFilter !== "ALL"
      ? { mode: "TEMPLATE", templateKey: templateFilter }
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
  };

  const [user, hdrs, totalCount, sites] = await Promise.all([
    getCurrentUser(),
    headers(),
    prisma.site.count({ where: whereClause }),
    prisma.site.findMany({
      where: whereClause,
      orderBy:
        sort === "latest"
          ? [{ updatedAt: "desc" }]
          : [{ views: "desc" }, { updatedAt: "desc" }],
      skip: (page - 1) * EXPLORE_PAGE_SIZE,
      take: EXPLORE_PAGE_SIZE,
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        favicon: true,
        mode: true,
        templateKey: true,
        themeConfig: true,
        views: true,
        owner: {
          select: { name: true },
        },
      },
    }),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalCount / EXPLORE_PAGE_SIZE));
  const currentHost = hdrs.get("host") || "localhost:3000";
  const origin = getPlatformBaseUrl(currentHost);
  const pass = await getPassUiState(user);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "灵站工坊公开子网站广场",
            url: `${origin}/explore`,
            numberOfItems: totalCount,
          }),
        }}
      />
      <Navbar user={user} pass={pass} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 w-full flex-1">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-700 mb-2.5">
              <Compass className="w-3.5 h-3.5" />
              <span>社区真实上线站点</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              公开子网站广场
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              探索社区用户使用模板、AI 与自定义代码动态生成的精彩独立站点
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <Link
              href="/templates"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 text-sm font-semibold transition"
            >
              <span>浏览模板库</span>
            </Link>
            <Link
              href="/dashboard/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>我也要免费生成一个</span>
            </Link>
          </div>
        </div>

        {/* 搜索与多维筛选栏 */}
        <div className="bg-white border border-slate-200/90 rounded-3xl p-4 mb-8 shadow-sm space-y-3">
          <form
            action="/explore"
            method="GET"
            className="flex flex-col sm:flex-row gap-3"
          >
            {templateFilter !== "ALL" && (
              <input type="hidden" name="template" value={templateFilter} />
            )}
            {sort !== "popular" && <input type="hidden" name="sort" value={sort} />}

            <div className="flex-1 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/70 focus-within:border-indigo-400 focus-within:bg-white transition">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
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
              className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-sm text-slate-700 outline-none"
            >
              <option value="ALL">全部建站类型</option>
              <option value="TEMPLATE">可视化模板站</option>
              <option value="CUSTOM_HTML">自定义 HTML 源码站</option>
            </select>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition shrink-0"
            >
              搜索筛选
            </button>
          </form>

          {/* 快捷胶囊筛选 + 排序 */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href={buildExploreHref({ q, mode: "ALL", template: "ALL", sort })}
                className={`px-3 py-1.5 rounded-full font-semibold transition ${
                  modeFilter === "ALL" && templateFilter === "ALL"
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                全部作品
              </Link>
              {TEMPLATE_LIST.map((tpl) => {
                const active = templateFilter === tpl.key;
                return (
                  <Link
                    key={tpl.key}
                    href={buildExploreHref({
                      q,
                      mode: "TEMPLATE",
                      template: tpl.key,
                      sort,
                    })}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full font-semibold transition ${
                      active
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                    }`}
                  >
                    <span>{tpl.defaultIcon}</span>
                    <span>{tpl.name}</span>
                  </Link>
                );
              })}
              <Link
                href={buildExploreHref({
                  q,
                  mode: "CUSTOM_HTML",
                  template: "ALL",
                  sort,
                })}
                className={`px-3 py-1.5 rounded-full font-semibold transition ${
                  modeFilter === "CUSTOM_HTML" && templateFilter === "ALL"
                    ? "bg-violet-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                💻 自定义 HTML
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex p-0.5 rounded-xl bg-slate-100 border border-slate-200/70">
                <Link
                  href={buildExploreHref({
                    q,
                    mode: modeFilter,
                    template: templateFilter,
                    sort: "popular",
                  })}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition ${
                    sort === "popular"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Flame className="w-3 h-3 text-amber-500" />
                  <span>热门</span>
                </Link>
                <Link
                  href={buildExploreHref({
                    q,
                    mode: modeFilter,
                    template: templateFilter,
                    sort: "latest",
                  })}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition ${
                    sort === "latest"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Clock className="w-3 h-3 text-sky-500" />
                  <span>最新</span>
                </Link>
              </div>

              {hasActiveFilter && (
                <Link
                  href="/explore"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 font-semibold transition"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>重置</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* 结果数量提示 */}
        <div className="flex items-center justify-between text-xs text-slate-500 mb-4 px-1">
          <span>
            共找到 <strong className="text-slate-800">{totalCount}</strong> 个公开子网站
            {totalPages > 1 && ` · 第 ${page} / ${totalPages} 页`}
          </span>
          {q && (
            <span>
              关键词：<strong className="text-indigo-600">「{q}」</strong>
            </span>
          )}
        </div>

        {sites.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-3">
            <p className="text-sm text-slate-500">
              没有找到符合当前筛选条件的公开子网站。
            </p>
            {hasActiveFilter && (
              <Link
                href="/explore"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>查看全部公开子站</span>
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sites.map((site) => (
                <PublicSiteCard
                  key={site.id}
                  site={site}
                  currentHost={currentHost}
                  showSubdomain={true}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3 text-sm">
                {page > 1 ? (
                  <Link
                    href={buildExploreHref({
                      q,
                      mode: modeFilter,
                      template: templateFilter,
                      sort,
                      page: page - 1,
                    })}
                    className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 font-semibold transition"
                  >
                    ← 上一页
                  </Link>
                ) : (
                  <span className="px-4 py-2 rounded-xl bg-slate-100 text-slate-400 font-semibold">
                    ← 上一页
                  </span>
                )}
                <span className="text-xs font-semibold text-slate-500 px-2">
                  第 {page} / {totalPages} 页
                </span>
                {page < totalPages ? (
                  <Link
                    href={buildExploreHref({
                      q,
                      mode: modeFilter,
                      template: templateFilter,
                      sort,
                      page: page + 1,
                    })}
                    className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 font-semibold transition"
                  >
                    下一页 →
                  </Link>
                ) : (
                  <span className="px-4 py-2 rounded-xl bg-slate-100 text-slate-400 font-semibold">
                    下一页 →
                  </span>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
