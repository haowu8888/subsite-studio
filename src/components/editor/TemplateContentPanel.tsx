"use client";

import {
  exportSiteToStandaloneHtml,
  getTemplateMeta,
  SiteContentConfig,
  SiteMode,
  TEMPLATE_LIST,
  TemplateKey,
  ThemeConfig,
} from "@/lib/templates";
import { Code2, Download } from "lucide-react";
import { ContentHeroSection } from "./ContentHeroSection";
import { ContentNavSection } from "./ContentNavSection";
import { ContentItemsSection } from "./ContentItemsSection";
import { ContentStatsSection } from "./ContentStatsSection";
import { ContentHighlightsSection } from "./ContentHighlightsSection";
import { ContentContactSection } from "./ContentContactSection";
import type { NotifyFn, SetContentFn } from "./types";

interface TemplateContentPanelProps {
  name: string;
  description: string;
  favicon: string;
  templateKey: TemplateKey;
  setTemplateKey: (key: TemplateKey) => void;
  theme: ThemeConfig;
  content: SiteContentConfig;
  setContent: SetContentFn;
  setTheme: (theme: ThemeConfig) => void;
  onConvertToCustomHtml: (html: string) => void;
  notify: NotifyFn;
  setMode?: (mode: SiteMode) => void;
}

// TAB 1: 模板模式下的模块内容编辑
export function TemplateContentPanel({
  name,
  description,
  favicon,
  templateKey,
  setTemplateKey,
  theme,
  content,
  setContent,
  setTheme,
  onConvertToCustomHtml,
  notify,
}: TemplateContentPanelProps) {
  function handleExportStandaloneHtml() {
    const html = exportSiteToStandaloneHtml({
      name,
      description,
      favicon,
      templateKey,
      theme,
      content,
    });
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name || "subsite"}.html`;
    a.click();
    URL.revokeObjectURL(url);
    notify("ok", "已导出单文件独立 HTML 网页");
  }

  function handleConvert() {
    if (
      !window.confirm(
        "将当前模板渲染为独立 HTML 并切换到「自定义 HTML」模式继续编辑，确定继续吗？"
      )
    ) {
      return;
    }
    const html = exportSiteToStandaloneHtml({
      name,
      description,
      favicon,
      templateKey,
      theme,
      content,
    });
    onConvertToCustomHtml(html);
  }

  return (
    <div className="space-y-6">
      {/* 模板骨架切换 */}
      <div className="space-y-2">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
          版式骨架切换（{TEMPLATE_LIST.length} 套场景模板）
        </label>
        <div className="grid grid-cols-2 gap-2">
          {TEMPLATE_LIST.map((tpl) => (
            <button
              key={tpl.key}
              type="button"
              onClick={() => setTemplateKey(tpl.key)}
              className={`p-2.5 rounded-xl border text-left text-xs transition ${
                templateKey === tpl.key
                  ? "border-indigo-600 bg-indigo-50/60 font-bold text-indigo-900"
                  : "border-slate-200 hover:border-slate-300 text-slate-700"
              }`}
            >
              <span>{tpl.defaultIcon} </span>
              <span>{tpl.name}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              if (!window.confirm("填充官方演示文案将覆盖当前已编辑的文本内容，确定继续吗？")) {
                return;
              }
              const meta = getTemplateMeta(templateKey);
              setContent(structuredClone(meta.defaultContent));
              setTheme({ ...meta.defaultTheme });
            }}
            className="text-[11px] text-indigo-600 hover:underline"
          >
            ↻ 填充当前模板的演示文案与默认配色
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExportStandaloneHtml}
              className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 font-medium"
            >
              <Download className="w-3 h-3" />
              <span>导出 HTML</span>
            </button>
            <button
              type="button"
              onClick={handleConvert}
              className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border border-violet-200 bg-violet-50/70 hover:bg-violet-100/70 text-violet-700 font-medium"
            >
              <Code2 className="w-3 h-3" />
              <span>转代码编辑</span>
            </button>
          </div>
        </div>
      </div>

      {/* 顶部导航栏编辑 */}
      {templateKey !== "creator-bio" && (
        <ContentNavSection content={content} setContent={setContent} />
      )}

      {/* 首屏头图配置 */}
      <ContentHeroSection
        content={content}
        setContent={setContent}
        templateKey={templateKey}
      />

      {/* 核心内容卡片组（卖点 / 外链 / 案例 / 商品 / 套餐 / 导航） */}
      <ContentItemsSection content={content} setContent={setContent} />

      {/* 数据指标条 */}
      <ContentStatsSection content={content} setContent={setContent} />

      {/* 口碑评价 / 服务流程 / 常见问答板块 */}
      <ContentHighlightsSection content={content} setContent={setContent} />

      {/* 联系方式与底部版权 */}
      <ContentContactSection content={content} setContent={setContent} />
    </div>
  );
}
