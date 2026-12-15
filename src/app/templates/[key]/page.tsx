import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { getPassUiState } from "@/lib/pass/ui";
import { Navbar } from "@/components/Navbar";
import { SubSiteRenderer } from "@/components/site-renderer/SubSiteRenderer";
import { TEMPLATE_LIST } from "@/lib/templates";
import {
  buildTemplateJsonLd,
  getPlatformBaseUrl,
  isValidTemplateKey,
  serializeJsonLd,
  TEMPLATE_SEO_DETAILS,
} from "@/lib/seo";
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from "lucide-react";

interface PageProps {
  params: Promise<{ key: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { key } = await params;
  if (!isValidTemplateKey(key)) {
    return { title: "模板不存在 | 灵站工坊", robots: { index: false } };
  }
  const tpl = TEMPLATE_LIST.find((t) => t.key === key)!;
  const detail = TEMPLATE_SEO_DETAILS[key];
  const origin = getPlatformBaseUrl((await headers()).get("host"));

  return {
    title: `${detail.headline} | 灵站工坊`,
    description: tpl.summary,
    keywords: detail.keywords,
    alternates: { canonical: `${origin}/templates/${tpl.key}` },
    openGraph: {
      title: detail.headline,
      description: tpl.summary,
      url: `${origin}/templates/${tpl.key}`,
      type: "website",
    },
  };
}

export default async function TemplateDetailPage({ params }: PageProps) {
  const { key } = await params;
  if (!isValidTemplateKey(key)) {
    notFound();
  }
  const tpl = TEMPLATE_LIST.find((t) => t.key === key)!;
  const detail = TEMPLATE_SEO_DETAILS[key];
  const [user, hdrs] = await Promise.all([getCurrentUser(), headers()]);
  const origin = getPlatformBaseUrl(hdrs.get("host"));
  const pass = await getPassUiState(user);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(buildTemplateJsonLd(origin, tpl)),
        }}
      />
      <Navbar user={user} pass={pass} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 w-full space-y-12">
        <div>
          <Link
            href="/templates"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-500 hover:text-indigo-600 mb-5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>返回全部网站模板</span>
          </Link>

          <div className="bg-white border border-slate-200 rounded-3xl p-7 sm:p-10 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700">
                <span>{tpl.defaultIcon}</span>
                <span>{tpl.badge}</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
                {detail.headline}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {tpl.summary}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {detail.targetAudience.map((aud) => (
                  <div
                    key={aud}
                    className="flex items-start gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200/80 rounded-xl p-3"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{aud}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col gap-3">
              <Link
                href={`/dashboard/new?template=${tpl.key}`}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm transition"
              >
                <Sparkles className="w-4 h-4" />
                <span>免费使用此模板建站</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/dashboard/new?mode=ai"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold transition"
              >
                <span>用 AI 一句话定制生成</span>
              </Link>
            </div>
          </div>
        </div>

        {/* 实时交互预览 */}
        <section aria-labelledby="preview-heading">
          <div className="flex items-center justify-between mb-4">
            <h2 id="preview-heading" className="text-xl font-bold text-slate-900">
              在线交互效果预览
            </h2>
            <span className="text-xs text-slate-500">
              以下为真实模板渲染效果，注册后 30 秒即可换成你的内容
            </span>
          </div>
          <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-lg bg-white">
            <SubSiteRenderer
              name={tpl.name}
              favicon={tpl.defaultIcon}
              mode="TEMPLATE"
              templateKey={tpl.key}
              theme={tpl.defaultTheme}
              content={tpl.defaultContent}
              customHtml=""
              isPreview={true}
              platformHomeUrl={origin}
            />
          </div>
        </section>

        {/* 常见问题 FAQ */}
        <section className="bg-white border border-slate-200 rounded-3xl p-7 sm:p-9">
          <h2 className="text-xl font-bold text-slate-900 mb-5">常见问题</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {detail.faqs.map((item) => (
              <div key={item.q} className="space-y-1.5">
                <h3 className="font-semibold text-slate-900 text-sm sm:text-base">
                  {item.q}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
