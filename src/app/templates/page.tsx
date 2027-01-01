import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { getPassUiState } from "@/lib/pass/ui";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { TEMPLATE_LIST, TemplateKey, THEME_PALETTES } from "@/lib/templates";
import { getPlatformBaseUrl, TEMPLATE_SEO_DETAILS } from "@/lib/seo";
import { ArrowRight, Sparkles } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  const origin = getPlatformBaseUrl((await headers()).get("host"));
  return {
    title: "网站模板库与建站场景方案 — 灵站工坊 SubSite Studio",
    description:
      "精选 SaaS 产品官网、Link-in-Bio 个人名片、创意工作室作品集、门店橱窗、活动倒计时、在线简历、套餐定价与工具导航 8 套模板，支持 AI 一键改写与免费二级子域名上线。",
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

/** 为每个模板渲染一张轻量微缩 UI 线框示意图，直观区分版式结构 */
function TemplateWireframe({
  templateKey,
  accentHex,
  darkMode,
}: {
  templateKey: TemplateKey;
  accentHex: string;
  darkMode: boolean;
}) {
  const bg = darkMode ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200/80";
  const card = darkMode ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200/80";
  const lineStrong = darkMode ? "bg-zinc-200" : "bg-slate-800";
  const lineMuted = darkMode ? "bg-zinc-700" : "bg-slate-200";

  if (templateKey === "creator-bio") {
    return (
      <div className={`rounded-2xl border p-4 h-36 flex flex-col items-center justify-center gap-2 ${bg}`}>
        <div
          className="w-8 h-8 rounded-full shadow-sm"
          style={{ backgroundColor: accentHex }}
        />
        <div className={`h-2 w-20 rounded-full ${lineStrong}`} />
        <div className="w-40 space-y-1.5 mt-1">
          <div className={`h-5 rounded-lg border px-2 flex items-center gap-1.5 ${card}`}>
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: accentHex }} />
            <span className={`h-1.5 w-20 rounded-full ${lineMuted}`} />
          </div>
          <div className={`h-5 rounded-lg border px-2 flex items-center gap-1.5 ${card}`}>
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: accentHex }} />
            <span className={`h-1.5 w-16 rounded-full ${lineMuted}`} />
          </div>
        </div>
      </div>
    );
  }

  if (templateKey === "portfolio-showcase") {
    return (
      <div className={`rounded-2xl border p-4 h-36 flex flex-col justify-between ${bg}`}>
        <div className="flex items-center justify-between">
          <div className={`h-2 w-24 rounded-full ${lineStrong}`} />
          <div className="h-4 w-12 rounded-full" style={{ backgroundColor: accentHex }} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {["01", "02"].map((num) => (
            <div key={num} className={`rounded-xl border p-2.5 space-y-1.5 ${card}`}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold" style={{ color: accentHex }}>
                  {num}
                </span>
                <span className={`h-1.5 w-8 rounded-full ${lineMuted}`} />
              </div>
              <div className={`h-2 w-16 rounded-full ${lineStrong}`} />
              <div className={`h-1.5 w-full rounded-full ${lineMuted}`} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (templateKey === "digital-store") {
    return (
      <div className={`rounded-2xl border p-4 h-36 flex flex-col justify-between ${bg}`}>
        <div className="flex items-center justify-between">
          <div className={`h-2.5 w-28 rounded-full ${lineStrong}`} />
          <div className={`h-4 w-14 rounded-lg ${lineMuted}`} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {["¥68", "¥128"].map((price) => (
            <div key={price} className={`rounded-xl border p-2.5 space-y-1.5 ${card}`}>
              <div className="flex items-center justify-between">
                <span className={`h-2 w-12 rounded-full ${lineStrong}`} />
                <span
                  className="text-[9px] font-bold text-white px-1.5 py-0.5 rounded-full"
                  style={{ backgroundColor: accentHex }}
                >
                  {price}
                </span>
              </div>
              <div className={`h-1.5 w-full rounded-full ${lineMuted}`} />
              <div className="h-3.5 w-12 rounded-md opacity-85" style={{ backgroundColor: accentHex }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (templateKey === "event-launch") {
    return (
      <div className={`rounded-2xl border p-4 h-36 flex flex-col justify-between ${bg}`}>
        <div className="flex flex-col items-center gap-1.5">
          <span className="h-2.5 w-28 rounded-full" style={{ backgroundColor: accentHex }} />
          <div className={`h-2 w-40 rounded-full ${lineStrong}`} />
        </div>
        <div className="grid grid-cols-4 gap-2">
          {["07", "14", "38", "59"].map((t) => (
            <div key={t} className={`rounded-lg border py-2 text-center ${card}`}>
              <div className="text-xs font-mono font-bold" style={{ color: accentHex }}>
                {t}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (templateKey === "pricing-plans") {
    return (
      <div className={`rounded-2xl border p-4 h-36 flex flex-col justify-between ${bg}`}>
        <div className={`h-2 w-24 mx-auto rounded-full ${lineStrong}`} />
        <div className="grid grid-cols-3 gap-2 items-end">
          {[false, true, false].map((hot, i) => (
            <div
              key={i}
              className={`rounded-xl border p-2 space-y-1.5 ${card}`}
              style={hot ? { borderColor: accentHex, borderWidth: 2 } : undefined}
            >
              <div
                className={`h-2 w-10 rounded-full ${hot ? "" : lineMuted}`}
                style={hot ? { backgroundColor: accentHex } : undefined}
              />
              <div className={`h-1.5 w-full rounded-full ${lineMuted}`} />
              <div
                className="h-3.5 w-full rounded-md"
                style={{ backgroundColor: accentHex, opacity: hot ? 1 : 0.3 }}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (templateKey === "resource-hub") {
    return (
      <div className={`rounded-2xl border p-4 h-36 flex flex-col justify-between ${bg}`}>
        <div className="flex items-center gap-1.5">
          <div className="h-4 w-10 rounded-full" style={{ backgroundColor: accentHex }} />
          <div className={`h-4 w-12 rounded-full border ${card}`} />
          <div className={`h-4 w-12 rounded-full border ${card}`} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`rounded-xl border p-2 space-y-1.5 ${card}`}>
              <div className="w-3.5 h-3.5 rounded-md" style={{ backgroundColor: accentHex, opacity: 0.85 }} />
              <div className={`h-1.5 w-full rounded-full ${lineStrong}`} />
              <div className={`h-1.5 w-2/3 rounded-full ${lineMuted}`} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (templateKey === "resume-cv") {
    return (
      <div className={`rounded-2xl border p-4 h-36 flex flex-col justify-between ${bg}`}>
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full shrink-0" style={{ backgroundColor: accentHex }} />
          <div className="space-y-1 flex-1">
            <div className={`h-2 w-24 rounded-full ${lineStrong}`} />
            <div className={`h-1.5 w-32 rounded-full ${lineMuted}`} />
          </div>
        </div>
        <div className="space-y-1.5">
          {[0, 1].map((i) => (
            <div key={i} className={`rounded-lg border px-2.5 py-2 flex items-center justify-between ${card}`}>
              <div className={`h-1.5 w-28 rounded-full ${lineStrong}`} />
              <span className="h-2 w-10 rounded-full opacity-40" style={{ backgroundColor: accentHex }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-2xl border p-4 h-36 flex flex-col justify-between ${bg}`}>
      <div className="flex flex-col items-center gap-1.5 pt-1">
        <span
          className="h-2.5 w-14 rounded-full opacity-25"
          style={{ backgroundColor: accentHex }}
        />
        <div className={`h-2.5 w-36 rounded-full ${lineStrong}`} />
        <div className="flex gap-1.5 mt-0.5">
          <span className="h-4 w-14 rounded-md" style={{ backgroundColor: accentHex }} />
          <span className={`h-4 w-12 rounded-md border ${card}`} />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`rounded-lg border p-2 space-y-1 ${card}`}>
            <div className="w-3 h-3 rounded" style={{ backgroundColor: accentHex, opacity: 0.85 }} />
            <div className={`h-1.5 w-full rounded-full ${lineMuted}`} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function TemplatesIndexPage() {
  const user = await getCurrentUser();
  const pass = await getPassUiState(user);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar user={user} pass={pass} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12 w-full flex-1">
        <div className="max-w-3xl mb-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{TEMPLATE_LIST.length} 套行业模板 · 即选即用</span>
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
            const palette = THEME_PALETTES[tpl.defaultTheme.palette];
            return (
              <article
                key={tpl.key}
                className="group bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-7 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <TemplateWireframe
                    templateKey={tpl.key}
                    accentHex={palette.previewHex}
                    darkMode={tpl.defaultTheme.darkMode}
                  />

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 rounded-2xl border flex items-center justify-center text-xl ${palette.accentSoftBg} ${palette.accentBorder}`}
                      >
                        {tpl.defaultIcon}
                      </div>
                      <div>
                        <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                          {tpl.name}
                        </h2>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: palette.previewHex }}
                          />
                          <span>默认配色：{palette.name}</span>
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 shrink-0">
                      {tpl.badge}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {tpl.summary}
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-500">
                    {detail.highlights.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-5 border-t border-slate-100 flex flex-wrap items-center gap-3">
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

      <SiteFooter />
    </div>
  );
}
