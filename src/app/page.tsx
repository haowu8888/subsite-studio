import Link from "next/link";
import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSiteUrls, resolvePlatformHost } from "@/lib/domain";
import { getTemplateMeta } from "@/lib/templates";
import { buildWebsiteJsonLd, getPlatformBaseUrl, serializeJsonLd } from "@/lib/seo";
import { Navbar } from "@/components/Navbar";
import { QuickClaimBar } from "@/components/home/QuickClaimBar";
import {
  ArrowUpRight,
  Code2,
  Eye,
  Globe2,
  LayoutTemplate,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

export default async function HomePage() {
  const user = await getCurrentUser();
  const hdrs = await headers();
  const currentHost = hdrs.get("host") || "localhost:3000";
  const { baseHost, port } = resolvePlatformHost(currentHost);
  const baseDomain = `${
    baseHost === "127.0.0.1" || baseHost === "host.docker.internal" ? "localhost" : baseHost
  }${port ? `:${port}` : ""}`;

  const showcaseSites = await prisma.site.findMany({
    where: { published: true, suspended: false, showInExplore: true, accessPasswordHash: "" },
    orderBy: [{ views: "desc" }, { updatedAt: "desc" }],
    take: 6,
    include: {
      owner: {
        select: { name: true },
      },
    },
  });

  const [totalSites, totalUsers] = await Promise.all([
    prisma.site.count({ where: { published: true, suspended: false } }),
    prisma.user.count({ where: { status: "APPROVED" } }),
  ]);
  const origin = getPlatformBaseUrl(currentHost);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(buildWebsiteJsonLd(origin)),
        }}
      />
      <Navbar user={user} />

      {/* 首屏 Hero */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28 px-4 sm:px-6">
        <div className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl pointer-events-none">
          <div className="mx-auto aspect-[1155/678] w-[68rem] bg-gradient-to-tr from-indigo-300 via-violet-200 to-sky-200 opacity-45" />
        </div>

        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>多租户动态子网站生成云平台 · 开箱即用</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.13]">
            30 秒动态生成专属子网站
            <span className="block mt-2 bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-600 bg-clip-text text-transparent">
              每个人都能拥有独立二级域名主页
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            无论是给客户快速交付品牌展示站、个人名片与门店菜单，还是开放注册让用户自助建站 —— 支持<strong>模板可视化配置</strong>、<strong>AI 一键生成</strong>与<strong>自定义 HTML 托管</strong>。
          </p>

          <QuickClaimBar baseDomain={baseDomain} />

          <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs sm:text-sm text-slate-500">
            {/* 分隔点只在宽屏显示，避免手机换行后落单 */}
            <span>🔥 已上线精选子站 <strong className="text-slate-900">{totalSites}</strong> 个</span>
            <span className="hidden sm:inline">·</span>
            <span>👥 入驻创作者 <strong className="text-slate-900">{totalUsers}</strong> 位</span>
            <span className="hidden sm:inline">·</span>
            <span>⚡ 实时分屏预览 · 零代码门槛</span>
          </div>
        </div>
      </section>

      {/* 核心能力矩阵 */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
              一套平台，满足从零基础到极客的全部建站需求
            </h2>
            <p className="text-sm sm:text-base text-slate-500 mt-3">
              不仅能自己批量生成子站点发给客户，还能让任何人自助注册账号管理自己的专属站点
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80">
              <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mb-4">
                <LayoutTemplate className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-lg text-slate-900 mb-2">
                多场景行业模板
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                内置 SaaS 落地页、个人 Link-in-Bio 名片、创意作品画廊与微商城菜单，6 大主题色盘随心切换。
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80">
              <div className="w-11 h-11 rounded-2xl bg-violet-600 text-white flex items-center justify-center mb-4">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-lg text-slate-900 mb-2">
                独立大模型驱动建站
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                在独立 AI 模型中心一键绑定 DeepSeek、通义千问、Kimi 或 OpenAI 接口并测试连通性，一句话动态生成整站。
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80">
              <div className="w-11 h-11 rounded-2xl bg-sky-600 text-white flex items-center justify-center mb-4">
                <Globe2 className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-lg text-slate-900 mb-2">
                子域名 + 子路径双引擎
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                每个子站自动同时拥有 <code className="text-xs font-mono">xxx.domain</code> 二级子域名与 <code className="text-xs font-mono">domain/s/xxx</code> 路径，本地开发与泛解析上线无缝衔接。
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80">
              <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mb-4">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-lg text-slate-900 mb-2">
                沙盒隔离与留资收集
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                自定义 HTML 采用独立沙盒渲染保障主站 Cookie 安全；模板站内置访客咨询表单，后台实时收件。
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 公开子站精选广场预览 */}
      <section className="py-16 sm:py-24 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                LIVE SUB-WEBSITES
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                正在运行的真实子网站示例
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                点击任意卡片可直接通过二级子域名或子路径体验由平台动态生成的独立子站
              </p>
            </div>
            <Link
              href="/explore"
              className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              <span>浏览全部站点广场</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          {showcaseSites.length === 0 ? (
            <div className="p-12 rounded-3xl bg-white border border-slate-200 text-center text-sm text-slate-500">
              暂无公开站点，立即注册成为第一位创作者吧！
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {showcaseSites.map((site) => {
                const urls = getSiteUrls(site.slug, currentHost);
                const tpl = getTemplateMeta(site.templateKey);
                return (
                  <div
                    key={site.id}
                    className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between"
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

                      <h3 className="font-bold text-lg text-slate-900">
                        {site.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 min-h-[32px]">
                        {site.description}
                      </p>

                      <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" /> {site.owner.name}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5" /> {site.views} 次浏览
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 gap-2">
                      <a
                        href={urls.subdomainUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="py-2 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold text-center truncate transition"
                      >
                        🌐 子域名访问
                      </a>
                      <a
                        href={urls.subpathUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-semibold text-center truncate transition"
                      >
                        🔗 子路径访问
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 页脚 */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-8 px-4 sm:px-6 text-xs sm:text-sm text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <strong className="text-slate-800">灵站工坊 SubSite Studio</strong> —
            多租户动态子网站生成与托管平台
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/templates" className="hover:text-indigo-600">
              模板方案库
            </Link>
            <Link href="/explore" className="hover:text-indigo-600">
              站点广场
            </Link>
            <Link href="/dashboard" className="hover:text-indigo-600">
              创作者控制台
            </Link>
            <Link href="/login" className="hover:text-indigo-600">
              登录 / 注册
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
