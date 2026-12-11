"use client";

import {
  SiteContentConfig,
  SiteMode,
  TemplateKey,
  ThemeConfig,
} from "@/lib/templates";
import { SubSiteRenderer } from "@/components/site-renderer/SubSiteRenderer";
import { ExternalLink, RefreshCw } from "lucide-react";
import type { MobilePane, PreviewViewport, SiteUrls } from "./types";

interface PreviewCanvasProps {
  mobilePane: MobilePane;
  viewport: PreviewViewport;
  urls: SiteUrls;
  previewKey: number;
  onReload: () => void;
  siteId: string;
  name: string;
  favicon: string;
  mode: SiteMode;
  templateKey: TemplateKey;
  theme: ThemeConfig;
  content: SiteContentConfig;
  customHtml: string;
}

// 右侧实时可视化画布
export function PreviewCanvas({
  mobilePane,
  viewport,
  urls,
  previewKey,
  onReload,
  siteId,
  name,
  favicon,
  mode,
  templateKey,
  theme,
  content,
  customHtml,
}: PreviewCanvasProps) {
  return (
    <section
      className={`flex-1 bg-slate-200/70 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:18px_18px] overflow-y-auto p-0 sm:p-6 flex justify-center items-start ${
        mobilePane === "EDIT" ? "hidden lg:flex" : "flex"
      }`}
    >
      <div
        className={`bg-white shadow-2xl overflow-hidden transition-all duration-300 ${
          viewport === "MOBILE"
            ? "w-[390px] rounded-[34px] border-[8px] border-slate-900 my-2"
            : "w-full max-w-6xl rounded-2xl border border-slate-300/80"
        }`}
      >
        {/* 模拟浏览器地址栏 */}
        <div className="bg-slate-100 border-b border-slate-200 px-4 py-2 flex items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          </div>
          <div className="px-3 py-1 rounded-md bg-white border border-slate-200/80 font-mono text-[11px] truncate max-w-md">
            {urls.subdomainUrl}
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden xl:inline-block px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-500">
              {viewport === "MOBILE" ? "390px" : "Desktop"}
            </span>
            <button
              type="button"
              onClick={onReload}
              title="重新加载预览画布"
              className="text-slate-500 hover:text-slate-800"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <a
              href={urls.subpathUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-indigo-600 hover:underline font-medium"
            >
              <span>新窗口</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <div className="max-h-[calc(100vh-145px)] overflow-y-auto">
          <SubSiteRenderer
            key={previewKey}
            siteId={siteId}
            name={name}
            favicon={favicon}
            mode={mode}
            templateKey={templateKey}
            theme={theme}
            content={content}
            customHtml={customHtml}
            isPreview={true}
          />
        </div>
      </div>
    </section>
  );
}
