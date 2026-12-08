"use client";

import {
  getTemplateMeta,
  SiteContentConfig,
  TEMPLATE_LIST,
  TemplateKey,
  ThemeConfig,
} from "@/lib/templates";
import { ContentHeroSection } from "./ContentHeroSection";
import { ContentItemsSection } from "./ContentItemsSection";
import { ContentStatsSection } from "./ContentStatsSection";
import { ContentHighlightsSection } from "./ContentHighlightsSection";
import { ContentContactSection } from "./ContentContactSection";
import type { SetContentFn } from "./types";

interface TemplateContentPanelProps {
  templateKey: TemplateKey;
  setTemplateKey: (key: TemplateKey) => void;
  content: SiteContentConfig;
  setContent: SetContentFn;
  setTheme: (theme: ThemeConfig) => void;
}

// TAB 1: 模板模式下的模块内容编辑
export function TemplateContentPanel({
  templateKey,
  setTemplateKey,
  content,
  setContent,
  setTheme,
}: TemplateContentPanelProps) {
  return (
    <div className="space-y-6">
      {/* 模板骨架切换 */}
      <div className="space-y-2">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
          版式骨架切换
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
        <button
          type="button"
          onClick={() => {
            const meta = getTemplateMeta(templateKey);
            setContent(structuredClone(meta.defaultContent));
            setTheme({ ...meta.defaultTheme });
          }}
          className="text-[11px] text-indigo-600 hover:underline"
        >
          ↻ 填充当前所选模板的官方演示文案与默认配色
        </button>
      </div>

      {/* 首屏头图配置 */}
      <ContentHeroSection
        content={content}
        setContent={setContent}
        templateKey={templateKey}
      />

      {/* 核心内容卡片组（卖点 / 外链 / 案例 / 商品） */}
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
