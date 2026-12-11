"use client";

import { useEffect, useState } from "react";
import { normalizeSlug } from "@/lib/domain";
import { PaletteKey, THEME_PALETTES, ThemeConfig } from "@/lib/templates";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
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

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="font-semibold text-slate-700">{label}</div>
        {hint && <div className="text-[11px] text-slate-400">{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
          checked ? "bg-indigo-600" : "bg-slate-200"
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ${
            checked ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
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
  const [slugCheck, setSlugCheck] = useState<{
    checking: boolean;
    available: boolean;
    reason: string | null;
  }>({ checking: false, available: true, reason: null });

  useEffect(() => {
    const clean = normalizeSlug(slug);
    if (!clean || clean.length < 2) {
      setSlugCheck({
        checking: false,
        available: false,
        reason: "子网站标识至少需要 2 个字母或数字",
      });
      return;
    }

    const controller = new AbortController();
    setSlugCheck((prev) => ({ ...prev, checking: true }));

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/sites/check-slug?slug=${encodeURIComponent(clean)}&excludeId=${encodeURIComponent(siteId)}`,
          { signal: controller.signal }
        );
        const data = await res.json();
        setSlugCheck({
          checking: false,
          available: Boolean(data.available),
          reason: data.reason || null,
        });
      } catch {
        setSlugCheck({ checking: false, available: true, reason: null });
      }
    }, 240);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [slug, siteId]);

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
      <div className="space-y-3.5 pt-4 border-t border-slate-100 text-xs">
        <ToggleRow
          label="深色背景模式 (Dark Mode)"
          checked={theme.darkMode}
          onChange={(checked) => setTheme({ ...theme, darkMode: checked })}
        />

        <ToggleRow
          label="开启子站访客留言收集表单"
          checked={theme.enableLeadForm}
          onChange={(checked) => setTheme({ ...theme, enableLeadForm: checked })}
        />

        <ToggleRow
          label="展示在平台公开「站点广场」"
          checked={showInExplore}
          onChange={setShowInExplore}
        />

        <ToggleRow
          label="显示底部「由灵站工坊驱动」角标"
          checked={theme.showPoweredBy}
          onChange={(checked) => setTheme({ ...theme, showPoweredBy: checked })}
        />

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
                className={`py-2 rounded-xl border font-medium transition ${
                  theme.roundedStyle === val
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 text-slate-600 hover:border-slate-300"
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
          <div className="relative">
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase())}
              className="w-full px-3 py-2 pr-9 rounded-xl border border-slate-300 font-mono text-xs focus:border-indigo-500 outline-none"
            />
            <div className="absolute right-2.5 top-2">
              {slugCheck.checking ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
              ) : slugCheck.available ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-500" />
              )}
            </div>
          </div>
          {slugCheck.reason ? (
            <p className="text-[11px] text-rose-600 mt-1">{slugCheck.reason}</p>
          ) : (
            <p className="text-[11px] text-slate-400 mt-1 font-mono">
              保存后可通过 {urls.subdomainDisplay} 或{" "}
              {urls.subpathDisplay} 访问
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            搜索引擎摘要描述 (SEO Description)
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:border-indigo-500 outline-none"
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
