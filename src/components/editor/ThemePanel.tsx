"use client";

import { PaletteKey, THEME_PALETTES, ThemeConfig } from "@/lib/templates";
import { AccessPasswordCard } from "./AccessPasswordCard";
import type { NotifyFn, SiteUrls } from "./types";

interface ThemePanelProps {
  siteId: string;
  hasPassword: boolean;
  theme: ThemeConfig;
  setTheme: (theme: ThemeConfig) => void;
  showInExplore: boolean;
  setShowInExplore: (value: boolean) => void;
  slug: string;
  setSlug: (value: string) => void;
  description: string;
  setDescription: (value: string) => void;
  urls: SiteUrls;
  notify: NotifyFn;
}

// TAB 3: 主题配色、域名后缀与站点设置
export function ThemePanel({
  siteId,
  hasPassword,
  theme,
  setTheme,
  showInExplore,
  setShowInExplore,
  slug,
  setSlug,
  description,
  setDescription,
  urls,
  notify,
}: ThemePanelProps) {
  return (
    <div className="space-y-6">
      {/* 配色方案 */}
      <div className="space-y-2.5">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
          主题色盘（模板模式生效）
        </label>
        <div className="grid grid-cols-3 gap-2.5">
          {(Object.keys(THEME_PALETTES) as PaletteKey[]).map((pk) => {
            const pal = THEME_PALETTES[pk];
            const active = theme.palette === pk;
            return (
              <button
                key={pk}
                type="button"
                onClick={() => setTheme({ ...theme, palette: pk })}
                className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs font-medium transition ${
                  active
                    ? "border-indigo-600 bg-indigo-50/50 font-bold"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full shrink-0"
                  style={{ backgroundColor: pal.previewHex }}
                />
                <span className="truncate">{pal.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 圆角与暗黑开关 */}
      <div className="space-y-3 pt-4 border-t border-slate-100 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-700">
            深色背景模式 (Dark Mode)
          </span>
          <input
            type="checkbox"
            checked={theme.darkMode}
            onChange={(e) =>
              setTheme({ ...theme, darkMode: e.target.checked })
            }
            className="w-4 h-4 accent-indigo-600"
          />
        </div>

        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-700">
            开启子站访客留言收集表单
          </span>
          <input
            type="checkbox"
            checked={theme.enableLeadForm}
            onChange={(e) =>
              setTheme({ ...theme, enableLeadForm: e.target.checked })
            }
            className="w-4 h-4 accent-indigo-600"
          />
        </div>

        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-700">
            展示在平台公开「站点广场」
          </span>
          <input
            type="checkbox"
            checked={showInExplore}
            onChange={(e) => setShowInExplore(e.target.checked)}
            className="w-4 h-4 accent-indigo-600"
          />
        </div>

        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-700">
            显示底部「由灵站工坊驱动」角标
          </span>
          <input
            type="checkbox"
            checked={theme.showPoweredBy}
            onChange={(e) =>
              setTheme({ ...theme, showPoweredBy: e.target.checked })
            }
            className="w-4 h-4 accent-indigo-600"
          />
        </div>

        <div className="pt-1">
          <span className="block font-semibold text-slate-700 mb-2">
            组件圆角风格
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["sharp", "硬朗直角"],
                ["rounded", "现代圆角"],
                ["pill", "胶囊柔和"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() =>
                  setTheme({ ...theme, roundedStyle: val })
                }
                className={`py-2 rounded-xl border font-medium ${
                  theme.roundedStyle === val
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 text-slate-600"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 域名后缀与 SEO */}
      <div className="space-y-3 pt-4 border-t border-slate-100">
        <h3 className="text-sm font-bold text-slate-900">
          子站路由后缀与 SEO 信息
        </h3>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            专属二级域名 / 路径标识 (slug)
          </label>
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase())}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-xs"
          />
          <p className="text-[11px] text-slate-400 mt-1 font-mono">
            保存后可通过 {urls.subdomainDisplay} 或{" "}
            {urls.subpathDisplay} 访问
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            搜索引擎摘要描述 (SEO Description)
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
      </div>

      <AccessPasswordCard
        siteId={siteId}
        initialHasPassword={hasPassword}
        notify={notify}
      />
    </div>
  );
}
