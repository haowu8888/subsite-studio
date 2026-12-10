import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { TEMPLATE_LIST } from "@/lib/templates";
import { getPlatformBaseUrl, TEMPLATE_SEO_DETAILS } from "@/lib/seo";
import { ArrowRight, Sparkles } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  const origin = getPlatformBaseUrl((await headers()).get("host"));
  return {
    title: "网站模板库与建站场景方案 — 灵站工坊 SubSite Studio",
    description:
      "精选 SaaS 产品官网、Link-in-Bio 个人名片、创意工作室作品集与门店微商城模板，支持 AI 一键改写与免费二级子域名上线。",
    alternates: { canonical: `${origin}/templates` },
    openGraph: {
      title: "网站模板库与建站场景方案 — 灵站工坊",
      description:
        "30 秒选择行业模板或 AI 生成专属子网站，免费获得独立二级域名与访客留资后台。",
      url: `${origin}/templates`,
      type: "website",
    },
  };
}

export default async function TemplatesIndexPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12 w-full">
        <div className="max-w-3xl mb-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>行业模板 · 即选即用</span>
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
            精选网站模板与场景方案
          </h1>
          <p className="text-slate-600 mt-3 text-sm sm:text-base leading-relaxed">
            每个模板均默认适配手机端与桌面端浏览，内置访客留言收集表单与每日浏览统计，并支持随时切换为 AI 一键生成或自定义 HTML 源码托管。
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {TEMPLATE_LIST.map((tpl) => {
            const detail = TEMPLATE_SEO_DETAILS[tpl.key];
            return (
              <article
                key={tpl.key}
                className="bg-white border border-slate-200 rounded-3xl p-7 shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-2xl">
                      {tpl.defaultIcon}
                    </div>
                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700">
                      {tpl.badge}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">{tpl.name}</h2>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    {tpl.summary}
                  </p>
                  <ul className="mt-4 space-y-1.5 text-xs text-slate-500">
                    {detail.highlights.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-3">
                  <Link
                    href={`/templates/${tpl.key}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition"
                  >
                    <span>查看实时预览与方案</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href={`/dashboard/new?template=${tpl.key}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs sm:text-sm font-semibold transition"
                  >
                    <span>免费使用此模板</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}
