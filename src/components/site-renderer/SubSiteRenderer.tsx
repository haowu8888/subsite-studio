"use client";

import React, { useState } from "react";
import {
  SiteContentConfig,
  SiteMode,
  TemplateKey,
  THEME_PALETTES,
  ThemeConfig,
} from "@/lib/templates";
import { LeadForm } from "./LeadForm";
import { CustomHtmlFrame } from "./CustomHtmlFrame";
import { ArrowUpRight, Mail, MapPin, MessageCircle, Sparkles } from "lucide-react";

export interface SubSiteRendererProps {
  siteId?: string;
  name: string;
  favicon: string;
  mode: SiteMode;
  templateKey: TemplateKey;
  theme: ThemeConfig;
  content: SiteContentConfig;
  customHtml: string;
  isPreview?: boolean;
  platformHomeUrl?: string;
}

export function SubSiteRenderer({
  siteId,
  name,
  favicon,
  mode,
  templateKey,
  theme,
  content,
  customHtml,
  isPreview = false,
  platformHomeUrl = "/",
}: SubSiteRendererProps) {
  const [selectedItem, setSelectedItem] = useState<string>("");
  const palette = THEME_PALETTES[theme.palette] || THEME_PALETTES.indigo;

  // 自定义 HTML 独立沙盒渲染（禁止 allow-same-origin 确保主站多租户安全隔离）
  if (mode === "CUSTOM_HTML") {
    return (
      <div className="relative w-full min-h-screen bg-zinc-950">
        <CustomHtmlFrame
          siteId={siteId}
          title={name}
          html={customHtml}
          isPreview={isPreview}
          className={`w-full border-0 block ${
            isPreview ? "min-h-[720px] h-full" : "min-h-screen h-screen"
          }`}
        />
        {theme.showPoweredBy && (
          <a
            href={platformHomeUrl}
            target="_blank"
            rel="noreferrer"
            className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 rounded-full bg-slate-900/85 px-3.5 py-1.5 text-xs font-medium text-white shadow-lg backdrop-blur hover:bg-slate-900 transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>由 灵站工坊 生成</span>
          </a>
        )}
      </div>
    );
  }

  const roundedCard =
    theme.roundedStyle === "sharp"
      ? "rounded-lg"
      : theme.roundedStyle === "pill"
      ? "rounded-3xl"
      : "rounded-2xl";

  const roundedBtn =
    theme.roundedStyle === "sharp"
      ? "rounded-md"
      : theme.roundedStyle === "pill"
      ? "rounded-full"
      : "rounded-xl";

  const pageBg = theme.darkMode
    ? "bg-zinc-950 text-zinc-100"
    : "bg-slate-50 text-slate-900";
  const surfaceBg = theme.darkMode
    ? "bg-zinc-900/90 border-zinc-800"
    : "bg-white border-slate-200/80";
  const mutedText = theme.darkMode ? "text-zinc-400" : "text-slate-600";

  // 针对个人名片 Link-in-Bio 模板采用专属居中竖向卡片视觉布局
  if (templateKey === "creator-bio") {
    return (
      <div className={`relative overflow-hidden min-h-screen ${pageBg} py-10 px-4 sm:px-6`}>
        <div className="absolute inset-x-0 -top-32 pointer-events-none flex justify-center">
          <div
            className={`w-[36rem] h-64 rounded-full blur-3xl bg-gradient-to-r ${palette.gradientFrom} ${palette.gradientTo} ${
              theme.darkMode ? "opacity-15" : "opacity-20"
            }`}
          />
        </div>
        <div className="relative max-w-xl mx-auto space-y-6">
          {content.announcement && (
            <div
              className={`text-center text-xs font-medium px-4 py-2 border ${surfaceBg} ${roundedBtn}`}
            >
              {content.announcement}
            </div>
          )}

          {/* 个人主名片头卡 */}
          <div
            className={`p-8 text-center border shadow-sm ${surfaceBg} ${roundedCard}`}
          >
            <div
              className={`w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br ${palette.gradientFrom} ${palette.gradientTo} text-white flex items-center justify-center text-3xl font-bold shadow-lg`}
            >
              {content.avatarText || favicon || name.slice(0, 1)}
            </div>
            {content.badgeText && (
              <span
                className={`inline-block text-xs font-semibold px-3 py-1 mb-3 ${
                  theme.darkMode
                    ? "bg-zinc-800 text-zinc-200"
                    : `${palette.accentSoftBg} ${palette.accentText}`
                } ${roundedBtn}`}
              >
                {content.badgeText}
              </span>
            )}
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {content.heroTitle || name}
            </h1>
            <p className={`mt-3 text-sm sm:text-base leading-relaxed ${mutedText}`}>
              {content.heroSubtitle}
            </p>

            {content.stats.length > 0 && (
              <div className="grid grid-cols-3 gap-2 mt-6 pt-6 border-t border-current/10">
                {content.stats.slice(0, 3).map((st, idx) => (
                  <div key={idx}>
                    <div className="text-lg sm:text-xl font-bold">{st.value}</div>
                    <div className={`text-xs ${mutedText}`}>{st.label}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <a
                href={content.primaryCtaUrl || "#contact"}
                className={`px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition ${palette.accentBg} ${palette.accentHoverBg} ${roundedBtn}`}
              >
                {content.primaryCtaText}
              </a>
              {content.secondaryCtaText && (
                <a
                  href={content.secondaryCtaUrl || "#features"}
                  className={`px-5 py-2.5 text-sm font-medium border transition ${surfaceBg} hover:opacity-80 ${roundedBtn}`}
                >
                  {content.secondaryCtaText}
                </a>
              )}
            </div>
          </div>

          {/* 链接矩阵 */}
          <div id="features" className="space-y-3">
            {content.items.map((item, idx) => (
              <a
                key={idx}
                href={item.link || "#contact"}
                target={item.link?.startsWith("http") ? "_blank" : undefined}
                rel={item.link?.startsWith("http") ? "noreferrer" : undefined}
                className={`group block p-4 sm:p-5 border transition hover:-translate-y-0.5 hover:shadow-md ${surfaceBg} ${roundedCard}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5">
                    <span className="text-2xl leading-none pt-0.5">
                      {item.icon || "🔗"}
                    </span>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-base">{item.title}</h3>
                        {item.tag && (
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 ${
                              theme.darkMode
                                ? "bg-zinc-800 text-zinc-300"
                                : `${palette.accentSoftBg} ${palette.accentText}`
                            } rounded-full`}
                          >
                            {item.tag}
                          </span>
                        )}
                      </div>
                      <p className={`text-xs sm:text-sm mt-1 ${mutedText}`}>
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 shrink-0 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition" />
                </div>
              </a>
            ))}
          </div>

          {/* 动态卡片 */}
          {content.highlights.length > 0 && (
            <div id="highlights" className="space-y-3">
              {content.highlights.map((h, i) => (
                <div
                  key={i}
                  className={`p-5 border ${surfaceBg} ${roundedCard}`}
                >
                  <div className="text-xs font-semibold opacity-60 mb-1">
                    {h.author || "精选动态"}
                  </div>
                  <div className="font-bold text-sm sm:text-base">{h.title}</div>
                  <p className={`text-sm mt-1.5 leading-relaxed ${mutedText}`}>
                    {h.content}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* 联系与留言 */}
          <div id="contact" className={`p-6 border ${surfaceBg} ${roundedCard}`}>
            <h2 className="text-lg font-bold mb-1">与我取得联系</h2>
            <p className={`text-xs mb-4 ${mutedText}`}>
              填写下方表单或通过社交账号直接私信
            </p>
            <div className={`flex flex-wrap gap-3 text-xs mb-5 ${mutedText}`}>
              {content.contactEmail && (
                <a
                  href={`mailto:${content.contactEmail}`}
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  <Mail className="w-3.5 h-3.5" /> {content.contactEmail}
                </a>
              )}
              {content.contactWechat && (
                <span className="inline-flex items-center gap-1">
                  <MessageCircle className="w-3.5 h-3.5" /> 微信：{content.contactWechat}
                </span>
              )}
            </div>
            {theme.enableLeadForm && (
              <LeadForm
                siteId={siteId}
                siteName={name}
                darkMode={theme.darkMode}
                palette={palette}
                roundedClass={roundedBtn}
                isPreview={isPreview}
              />
            )}
          </div>

          <footer className={`text-center text-xs pt-2 pb-6 ${mutedText}`}>
            <p>{content.footerText}</p>
            {theme.showPoweredBy && (
              <a
                href={platformHomeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 mt-2 opacity-75 hover:opacity-100 underline underline-offset-4"
              >
                <Sparkles className="w-3 h-3" /> 使用 灵站工坊 免费创建你的专属子站
              </a>
            )}
          </footer>
        </div>
      </div>
    );
  }

  // 标准宽屏响应式布局（针对 saas-landing / portfolio-showcase / digital-store 差异化呈现）
  return (
    <div className={`min-h-screen flex flex-col ${pageBg}`}>
      {/* 顶部公告条 */}
      {content.announcement && (
        <div
          className={`bg-gradient-to-r ${palette.gradientFrom} ${palette.gradientTo} text-white text-xs sm:text-sm font-medium py-2.5 px-4 text-center`}
        >
          {content.announcement}
        </div>
      )}

      {/* 导航栏 */}
      <header
        className={`sticky top-0 z-30 backdrop-blur-md border-b ${
          theme.darkMode
            ? "bg-zinc-950/80 border-zinc-800/80"
            : "bg-white/80 border-slate-200/80"
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#" className="flex items-center gap-2.5 font-extrabold text-lg">
            <span className="text-2xl">{favicon || "🚀"}</span>
            <span className="truncate max-w-[200px] sm:max-w-xs">{name}</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium opacity-85">
            {content.navLinks.map((nav, idx) => (
              <a
                key={idx}
                href={nav.href}
                className="hover:opacity-100 transition"
              >
                {nav.label}
              </a>
            ))}
          </nav>

          <a
            href={content.primaryCtaUrl || "#contact"}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition ${palette.accentBg} ${palette.accentHoverBg} ${roundedBtn}`}
          >
            {content.primaryCtaText}
          </a>
        </div>
        {content.navLinks.length > 0 && (
          <nav
            className={`md:hidden flex items-center gap-4 px-4 py-2 text-xs font-medium overflow-x-auto border-t ${
              theme.darkMode ? "border-zinc-800/80 text-zinc-400" : "border-slate-200/70 text-slate-600"
            }`}
          >
            {content.navLinks.map((nav, idx) => (
              <a
                key={idx}
                href={nav.href}
                className="whitespace-nowrap hover:opacity-100 transition"
              >
                {nav.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      {/* Hero 头图区 */}
      <section className="relative overflow-hidden py-16 sm:py-24 px-4 sm:px-6">
        <div className="absolute inset-x-0 -top-28 -z-0 pointer-events-none flex justify-center">
          <div
            className={`w-[54rem] h-72 rounded-full blur-3xl bg-gradient-to-tr ${palette.gradientFrom} ${palette.gradientTo} ${
              theme.darkMode ? "opacity-15" : "opacity-20"
            }`}
          />
        </div>
        <div className="relative z-10 max-w-5xl mx-auto text-center">
          {content.badgeText && (
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 mb-6 border ${
                theme.darkMode
                  ? "bg-zinc-900 border-zinc-700 text-zinc-200"
                  : `${palette.accentSoftBg} ${palette.accentBorder} ${palette.accentText}`
              } ${roundedBtn}`}
            >
              <span>{favicon}</span>
              <span>{content.badgeText}</span>
            </span>
          )}

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.15] max-w-4xl mx-auto">
            {content.heroTitle}
          </h1>

          <p
            className={`mt-6 text-base sm:text-xl max-w-2xl mx-auto leading-relaxed ${mutedText}`}
          >
            {content.heroSubtitle}
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <a
              href={content.primaryCtaUrl || "#contact"}
              className={`px-7 py-3.5 text-sm sm:text-base font-semibold text-white shadow-md transition hover:-translate-y-0.5 ${palette.accentBg} ${palette.accentHoverBg} ${roundedBtn}`}
            >
              {content.primaryCtaText}
            </a>
            {content.secondaryCtaText && (
              <a
                href={content.secondaryCtaUrl || "#features"}
                className={`px-7 py-3.5 text-sm sm:text-base font-semibold border transition hover:opacity-85 ${surfaceBg} ${roundedBtn}`}
              >
                {content.secondaryCtaText}
              </a>
            )}
          </div>
        </div>
      </section>

      {/* 数据指标带 */}
      {content.stats.length > 0 && (
        <section className="px-4 sm:px-6 pb-12">
          <div
            className={`max-w-5xl mx-auto grid grid-cols-2 ${
              content.stats.length >= 4
                ? "sm:grid-cols-4"
                : content.stats.length === 3
                ? "sm:grid-cols-3"
                : "sm:grid-cols-2"
            } gap-6 p-6 sm:p-8 border shadow-sm ${surfaceBg} ${roundedCard}`}
          >
            {content.stats.map((st, idx) => (
              <div key={idx} className="text-center">
                <div
                  className={`text-2xl sm:text-3xl font-extrabold bg-gradient-to-r ${palette.gradientFrom} ${palette.gradientTo} bg-clip-text text-transparent`}
                >
                  {st.value}
                </div>
                <div className={`text-xs sm:text-sm mt-1 font-medium ${mutedText}`}>
                  {st.label}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 核心内容卡片区（作品集画廊 / 小店商品橱窗 / SaaS 卖点矩阵） */}
      <section id="features" className="py-14 sm:py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mx-auto text-center mb-12">
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
              {content.sectionTitle}
            </h2>
            <p className={`mt-3 text-sm sm:text-base ${mutedText}`}>
              {content.sectionSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {content.items.map((item, idx) => (
              <div
                key={idx}
                className={`p-6 sm:p-8 border shadow-sm transition hover:-translate-y-1 hover:shadow-md flex flex-col justify-between ${surfaceBg} ${roundedCard}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <div
                      className={`w-12 h-12 flex items-center justify-center text-2xl ${
                        theme.darkMode ? "bg-zinc-800" : palette.accentSoftBg
                      } ${roundedBtn}`}
                    >
                      {templateKey === "portfolio-showcase" ? (
                        <span className="text-sm font-mono font-bold">
                          0{idx + 1}
                        </span>
                      ) : (
                        item.icon || "✨"
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {item.tag && (
                        <span
                          className={`text-xs font-semibold px-2.5 py-1 ${
                            theme.darkMode
                              ? "bg-zinc-800 text-zinc-300"
                              : `${palette.accentSoftBg} ${palette.accentText}`
                          } rounded-full`}
                        >
                          {item.tag}
                        </span>
                      )}
                      {item.price && (
                        <span
                          className={`text-sm font-extrabold px-3 py-1 text-white ${palette.accentBg} rounded-full`}
                        >
                          {item.price}
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="text-xl font-bold mb-2.5 flex items-center gap-2">
                    {templateKey === "portfolio-showcase" && (
                      <span>{item.icon}</span>
                    )}
                    <span>{item.title}</span>
                  </h3>
                  <p className={`text-sm sm:text-base leading-relaxed ${mutedText}`}>
                    {item.description}
                  </p>
                </div>

                {(templateKey === "digital-store" || item.price) && (
                  <div className="mt-6 pt-4 border-t border-current/10 flex items-center justify-between">
                    <span className={`text-xs ${mutedText}`}>
                      点击右侧快速预订或咨询详情
                    </span>
                    <a
                      href="#contact"
                      onClick={() => setSelectedItem(item.title)}
                      className={`px-4 py-2 text-xs font-semibold text-white transition ${palette.accentBg} ${palette.accentHoverBg} ${roundedBtn}`}
                    >
                      立即预订 →
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 口碑评价 / 服务流程 / 常见问题区 */}
      {content.highlights.length > 0 && (
        <section id="highlights" className="py-12 sm:py-16 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div
              className={`grid grid-cols-1 ${
                content.highlights.length >= 3
                  ? "md:grid-cols-3"
                  : content.highlights.length === 2
                  ? "md:grid-cols-2"
                  : "md:grid-cols-1"
              } gap-6`}
            >
              {content.highlights.map((item, idx) => (
                <div
                  key={idx}
                  className={`p-6 sm:p-7 border ${surfaceBg} ${roundedCard}`}
                >
                  {item.author && (
                    <div
                      className={`text-xs font-bold uppercase tracking-wider mb-2 ${
                        theme.darkMode ? "text-zinc-400" : palette.accentText
                      }`}
                    >
                      {item.author}
                    </div>
                  )}
                  <h3 className="text-base sm:text-lg font-bold mb-2">
                    {item.title}
                  </h3>
                  <p className={`text-sm leading-relaxed ${mutedText}`}>
                    {item.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 联系与在线留资表单区 */}
      <section id="contact" className="py-14 sm:py-20 px-4 sm:px-6 mt-auto">
        <div className="max-w-4xl mx-auto">
          <div
            className={`p-7 sm:p-12 border shadow-sm ${surfaceBg} ${roundedCard}`}
          >
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
              <div className="lg:col-span-2 space-y-4">
                <span
                  className={`inline-block text-xs font-bold px-3 py-1 ${
                    theme.darkMode
                      ? "bg-zinc-800 text-zinc-200"
                      : `${palette.accentSoftBg} ${palette.accentText}`
                  } rounded-full`}
                >
                  CONNECT WITH US
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold">
                  联系 {name}
                </h2>
                <p className={`text-sm leading-relaxed ${mutedText}`}>
                  有任何合作意向、预约需求或疑问，欢迎随时留言或通过以下方式直接联系我们。
                </p>

                <div className={`space-y-2.5 pt-2 text-sm ${mutedText}`}>
                  {content.contactEmail && (
                    <a
                      href={`mailto:${content.contactEmail}`}
                      className="flex items-center gap-2.5 hover:underline"
                    >
                      <Mail className="w-4 h-4 shrink-0" />
                      <span>{content.contactEmail}</span>
                    </a>
                  )}
                  {content.contactWechat && (
                    <div className="flex items-center gap-2.5">
                      <MessageCircle className="w-4 h-4 shrink-0" />
                      <span>微信：{content.contactWechat}</span>
                    </div>
                  )}
                  {content.contactLocation && (
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{content.contactLocation}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:col-span-3">
                {theme.enableLeadForm ? (
                  <LeadForm
                    siteId={siteId}
                    siteName={name}
                    darkMode={theme.darkMode}
                    palette={palette}
                    roundedClass={roundedBtn}
                    prefillItem={selectedItem}
                    isPreview={isPreview}
                  />
                ) : (
                  <div
                    className={`p-6 border text-sm ${mutedText} ${roundedBtn}`}
                  >
                    当前站点已关闭在线表单，请通过左侧邮箱或微信号直接联系主理人。
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 页脚 */}
      <footer
        className={`border-t py-8 px-4 sm:px-6 text-xs sm:text-sm ${
          theme.darkMode
            ? "border-zinc-800 text-zinc-500"
            : "border-slate-200 text-slate-500"
        }`}
      >
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>{content.footerText}</p>
          {theme.showPoweredBy && (
            <a
              href={platformHomeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-medium hover:text-indigo-500 transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span>由 灵站工坊 (SubSite Studio) 驱动 · 我也要免费建站</span>
            </a>
          )}
        </div>
      </footer>
    </div>
  );
}
