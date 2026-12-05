"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CUSTOM_HTML_STARTERS,
  getTemplateMeta,
  PaletteKey,
  SiteContentConfig,
  SiteMode,
  TEMPLATE_LIST,
  TemplateKey,
  THEME_PALETTES,
  ThemeConfig,
} from "@/lib/templates";
import { getSiteUrls, normalizeSlug } from "@/lib/domain";
import { SubSiteRenderer } from "@/components/site-renderer/SubSiteRenderer";
import { AiGeneratingOverlay } from "@/components/AiGeneratingOverlay";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Code2,
  Copy,
  Cpu,
  ExternalLink,
  Inbox,
  KeyRound,
  LayoutTemplate,
  Loader2,
  Monitor,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Settings,
  Share2,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";

interface LeadEntry {
  id: string;
  visitorName: string;
  visitorContact: string;
  message: string;
  createdAt: string;
}

interface InitialSiteData {
  id: string;
  name: string;
  slug: string;
  description: string;
  favicon: string;
  mode: SiteMode;
  templateKey: TemplateKey;
  themeConfig: ThemeConfig;
  contentConfig: SiteContentConfig;
  customHtml: string;
  aiPrompt: string;
  published: boolean;
  showInExplore: boolean;
  views: number;
  leads: LeadEntry[];
}

interface SiteEditorClientProps {
  initialSite: InitialSiteData;
  currentHost: string;
  aiSummary: {
    providerName: string;
    model: string;
  } | null;
}

export function SiteEditorClient({
  initialSite,
  currentHost,
  aiSummary,
}: SiteEditorClientProps) {
  const [name, setName] = useState(initialSite.name);
  const [slug, setSlug] = useState(initialSite.slug);
  const [description, setDescription] = useState(initialSite.description);
  const [favicon, setFavicon] = useState(initialSite.favicon || "🚀");
  const [mode, setMode] = useState<SiteMode>(initialSite.mode);
  const [templateKey, setTemplateKey] = useState<TemplateKey>(
    initialSite.templateKey
  );
  const [theme, setTheme] = useState<ThemeConfig>(initialSite.themeConfig);
  const [content, setContent] = useState<SiteContentConfig>(
    initialSite.contentConfig
  );
  const [customHtml, setCustomHtml] = useState<string>(initialSite.customHtml);
  const [published, setPublished] = useState<boolean>(initialSite.published);
  const [showInExplore, setShowInExplore] = useState<boolean>(
    initialSite.showInExplore
  );
  const [leads, setLeads] = useState<LeadEntry[]>(initialSite.leads);
  const [previewKey, setPreviewKey] = useState(0);

  // 未保存变更追踪
  const [isDirty, setIsDirty] = useState(false);
  const didMountRef = useRef(false);
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    setIsDirty(true);
  }, [
    name,
    slug,
    description,
    favicon,
    mode,
    templateKey,
    theme,
    content,
    customHtml,
    showInExplore,
  ]);

  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  // 工作台左侧面板 Tab 与预览尺寸
  const [activeTab, setActiveTab] = useState<
    "CONTENT" | "AI" | "THEME" | "LEADS"
  >("CONTENT");
  const [viewport, setViewport] = useState<"DESKTOP" | "MOBILE">("DESKTOP");
  const [mobilePane, setMobilePane] = useState<"EDIT" | "PREVIEW">("EDIT");

  // AI 面板状态
  const [aiPrompt, setAiPrompt] = useState(initialSite.aiPrompt || "");
  const [aiOutputMode, setAiOutputMode] = useState<"TEMPLATE" | "CUSTOM_HTML">(
    initialSite.mode
  );
  const [aiLoading, setAiLoading] = useState(false);
  const aiAbortRef = useRef<AbortController | null>(null);

  function handleCancelAiInEditor() {
    aiAbortRef.current?.abort();
    aiAbortRef.current = null;
    setAiLoading(false);
    notify("ok", "已取消本次 AI 生成");
  }

  // 保存与通知状态
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");

  const urls = getSiteUrls(
    normalizeSlug(slug) || initialSite.slug,
    currentHost
  );

  function notify(type: "ok" | "err", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  }

  async function handleSave(overridePublished?: boolean) {
    setSaving(true);
    const nextPublished =
      typeof overridePublished === "boolean" ? overridePublished : published;

    try {
      const res = await fetch(`/api/sites/${initialSite.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: normalizeSlug(slug),
          description,
          favicon,
          mode,
          templateKey,
          themeConfig: theme,
          contentConfig: content,
          customHtml,
          aiPrompt,
          published: nextPublished,
          showInExplore,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "保存失败");
      } else {
        setPublished(data.site.published);
        setSlug(data.site.slug);
        setIsDirty(false);
        notify("ok", "✅ 已成功保存最新配置！");
      }
    } catch {
      notify("err", "网络异常，保存未成功");
    } finally {
      setSaving(false);
    }
  }

  // 支持 Ctrl+S / Cmd+S 快捷保存
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSave();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  async function handleAiRegenerate() {
    if (!aiSummary) {
      notify("err", "请先前往「AI 模型配置中心」完成配置后再使用 AI 生成");
      return;
    }
    if (!aiPrompt.trim()) {
      notify("err", "请先输入 AI 生成指令");
      return;
    }
    setAiLoading(true);
    const controller = new AbortController();
    aiAbortRef.current = controller;
    const timeoutId = setTimeout(
      () => controller.abort(new DOMException("Timeout", "TimeoutError")),
      65000
    );
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: aiPrompt,
          siteName: name,
          outputMode: aiOutputMode,
        }),
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "AI 生成失败");
        return;
      }
      const r = data.result;
      setFavicon(r.favicon);
      setDescription(r.description);
      setTheme(r.themeConfig);
      if (r.mode === "CUSTOM_HTML" && r.customHtml) {
        setMode("CUSTOM_HTML");
        setCustomHtml(r.customHtml);
      } else if (r.contentConfig) {
        setMode("TEMPLATE");
        setTemplateKey(r.templateKey);
        setContent(r.contentConfig);
      }
      setPreviewKey((k) => k + 1);
      notify(
        "ok",
        `✨ 模型 (${r.modelUsed}) 已生成新方案并更新右侧预览，确认满意请点击保存！`
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      const isTimeout =
        err instanceof DOMException && err.name === "TimeoutError";
      notify(
        "err",
        isTimeout ? "大模型响应超时，请稍后重试" : "AI 请求失败，请重试"
      );
    } finally {
      clearTimeout(timeoutId);
      aiAbortRef.current = null;
      setAiLoading(false);
    }
  }

  function handleHtmlFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCustomHtml(reader.result);
        setMode("CUSTOM_HTML");
        notify("ok", `已导入文件：${file.name}`);
      }
    };
    reader.readAsText(file);
  }

  async function handleDeleteLead(leadId: string) {
    const res = await fetch(
      `/api/sites/${initialSite.id}/leads/${leadId}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setLeads((prev) => prev.filter((l) => l.id !== leadId));
      notify("ok", "已删除该条访客留言");
    }
  }

  function copyLink(key: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  return (
    <div className="h-screen flex flex-col bg-slate-100 overflow-hidden">
      <AiGeneratingOverlay
        open={aiLoading}
        modelName={
          aiSummary
            ? `${aiSummary.providerName} · ${aiSummary.model}`
            : undefined
        }
        outputMode={aiOutputMode}
        prompt={aiPrompt}
        onCancel={handleCancelAiInEditor}
      />
      {/* 顶部工作台工具栏 */}
      <header className="h-15 shrink-0 bg-white border-b border-slate-200 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-3 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/dashboard"
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-600 transition"
            title="返回控制台"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          <input
            type="text"
            value={favicon}
            onChange={(e) => setFavicon(e.target.value)}
            maxLength={4}
            title="站点图标 Emoji"
            className="w-9 h-9 text-center text-lg rounded-xl border border-slate-200 bg-slate-50 focus:border-indigo-500 outline-none"
          />

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="font-bold text-sm sm:text-base text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-500 outline-none truncate max-w-[130px] sm:max-w-[200px]"
              />
              {isDirty && (
                <span className="hidden xl:inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                  ● 未保存
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400 font-mono truncate hidden sm:block">
              {urls.subdomainDisplay}
            </div>
          </div>
        </div>

        {/* 中部：渲染模式切换 & 预览设备切换 */}
        <div className="hidden lg:flex items-center gap-3">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/80 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMode("TEMPLATE")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
                mode === "TEMPLATE"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              <span>可视化模板</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("CUSTOM_HTML")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
                mode === "CUSTOM_HTML"
                  ? "bg-white text-violet-600 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>自定义 HTML</span>
            </button>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-600">
            <button
              type="button"
              onClick={() => setViewport("DESKTOP")}
              title="桌面端预览"
              className={`p-1.5 rounded-lg transition ${
                viewport === "DESKTOP"
                  ? "bg-white text-slate-900 shadow-sm"
                  : ""
              }`}
            >
              <Monitor className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewport("MOBILE")}
              title="手机端预览"
              className={`p-1.5 rounded-lg transition ${
                viewport === "MOBILE" ? "bg-white text-slate-900 shadow-sm" : ""
              }`}
            >
              <Smartphone className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 右侧：上下线状态 + 分享 + 保存 */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleSave(!published)}
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
              published
                ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                : "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100"
            }`}
          >
            <span>{published ? "● 已发布" : "○ 草稿状态"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">访问与分享</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{isDirty ? "保存*" : "保存"}</span>
          </button>
        </div>
      </header>

      {/* 移动端编辑/预览切换条 */}
      <div className="flex lg:hidden bg-white border-b border-slate-200 px-4 py-2 gap-2">
        <button
          type="button"
          onClick={() => setMobilePane("EDIT")}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
            mobilePane === "EDIT"
              ? "bg-indigo-600 text-white"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          编辑配置
        </button>
        <button
          type="button"
          onClick={() => setMobilePane("PREVIEW")}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
            mobilePane === "PREVIEW"
              ? "bg-indigo-600 text-white"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          实时预览效果
        </button>
      </div>

      {/* 全局轻提示 */}
      {toast && (
        <div
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl shadow-xl text-xs sm:text-sm font-semibold ${
            toast.type === "ok"
              ? "bg-slate-900 text-white"
              : "bg-rose-600 text-white"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* 主体分屏工作区 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 左侧配置抽屉栏 */}
        <aside
          className={`w-full lg:w-[460px] xl:w-[500px] shrink-0 bg-white border-r border-slate-200 flex flex-col overflow-hidden ${
            mobilePane === "PREVIEW" ? "hidden lg:flex" : "flex"
          }`}
        >
          {/* 四个功能页签 */}
          <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50/70 px-2 pt-2 gap-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab("CONTENT")}
              className={`py-2.5 rounded-t-xl flex items-center justify-center gap-1.5 border-b-2 transition ${
                activeTab === "CONTENT"
                  ? "bg-white text-indigo-600 border-indigo-600"
                  : "text-slate-500 border-transparent hover:text-slate-800"
              }`}
            >
              {mode === "CUSTOM_HTML" ? (
                <Code2 className="w-3.5 h-3.5" />
              ) : (
                <LayoutTemplate className="w-3.5 h-3.5" />
              )}
              <span>{mode === "CUSTOM_HTML" ? "HTML源码" : "模块内容"}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("AI")}
              className={`py-2.5 rounded-t-xl flex items-center justify-center gap-1.5 border-b-2 transition ${
                activeTab === "AI"
                  ? "bg-white text-violet-600 border-violet-600"
                  : "text-slate-500 border-transparent hover:text-slate-800"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI 生成</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("THEME")}
              className={`py-2.5 rounded-t-xl flex items-center justify-center gap-1.5 border-b-2 transition ${
                activeTab === "THEME"
                  ? "bg-white text-indigo-600 border-indigo-600"
                  : "text-slate-500 border-transparent hover:text-slate-800"
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>主题与域名</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("LEADS")}
              className={`py-2.5 rounded-t-xl flex items-center justify-center gap-1.5 border-b-2 transition ${
                activeTab === "LEADS"
                  ? "bg-white text-indigo-600 border-indigo-600"
                  : "text-slate-500 border-transparent hover:text-slate-800"
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>留言 ({leads.length})</span>
            </button>
          </div>

          {/* 左侧滚动编辑主体 */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {/* 移动端补一个模式切换 */}
            <div className="flex lg:hidden items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <span className="font-semibold text-slate-700">当前建站引擎：</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setMode("TEMPLATE")}
                  className={`px-2.5 py-1 rounded-lg font-semibold ${
                    mode === "TEMPLATE"
                      ? "bg-indigo-600 text-white"
                      : "bg-white border"
                  }`}
                >
                  模板模式
                </button>
                <button
                  type="button"
                  onClick={() => setMode("CUSTOM_HTML")}
                  className={`px-2.5 py-1 rounded-lg font-semibold ${
                    mode === "CUSTOM_HTML"
                      ? "bg-violet-600 text-white"
                      : "bg-white border"
                  }`}
                >
                  自定义 HTML
                </button>
              </div>
            </div>

            {/* TAB 1: 模块内容 / 自定义 HTML 编辑器 */}
            {activeTab === "CONTENT" && mode === "CUSTOM_HTML" && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-violet-50 border border-violet-200/80 text-xs text-violet-900 leading-relaxed">
                  💡 <strong>安全沙盒独立网页模式：</strong>
                  下方代码将在隔离的沙盒环境中全屏渲染，支持内联 CSS 与交互 JavaScript。
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {CUSTOM_HTML_STARTERS.map((st) => (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => setCustomHtml(st.html)}
                        className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 font-medium transition"
                      >
                        模板：{st.name}
                      </button>
                    ))}
                  </div>

                  <label className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer font-medium text-slate-700">
                    <Upload className="w-3.5 h-3.5" />
                    <span>导入 .html</span>
                    <input
                      type="file"
                      accept=".html,.htm"
                      onChange={handleHtmlFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <textarea
                  rows={24}
                  spellCheck={false}
                  value={customHtml}
                  onChange={(e) => setCustomHtml(e.target.value)}
                  placeholder="<!DOCTYPE html>..."
                  className="w-full p-4 rounded-2xl bg-slate-950 text-emerald-300 font-mono text-xs leading-relaxed border border-slate-800 outline-none"
                />
              </div>
            )}

            {activeTab === "CONTENT" && mode === "TEMPLATE" && (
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
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900">
                    首屏主视觉 (Hero)
                  </h3>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      顶部横幅公告（留空自动隐藏）
                    </label>
                    <input
                      type="text"
                      value={content.announcement || ""}
                      onChange={(e) =>
                        setContent({ ...content, announcement: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        上方引导标签徽章
                      </label>
                      <input
                        type="text"
                        value={content.badgeText}
                        onChange={(e) =>
                          setContent({ ...content, badgeText: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    {templateKey === "creator-bio" && (
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          圆形头像文字/Emoji
                        </label>
                        <input
                          type="text"
                          value={content.avatarText || ""}
                          onChange={(e) =>
                            setContent({
                              ...content,
                              avatarText: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      核心主标题
                    </label>
                    <input
                      type="text"
                      value={content.heroTitle}
                      onChange={(e) =>
                        setContent({ ...content, heroTitle: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      副标题详细描述
                    </label>
                    <textarea
                      rows={3}
                      value={content.heroSubtitle}
                      onChange={(e) =>
                        setContent({ ...content, heroSubtitle: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        主按钮文字
                      </label>
                      <input
                        type="text"
                        value={content.primaryCtaText}
                        onChange={(e) =>
                          setContent({
                            ...content,
                            primaryCtaText: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        主按钮跳转链接
                      </label>
                      <input
                        type="text"
                        value={content.primaryCtaUrl}
                        onChange={(e) =>
                          setContent({
                            ...content,
                            primaryCtaUrl: e.target.value,
                          })
                        }
                        placeholder="#contact 或 https://..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        次按钮文字（留空隐藏）
                      </label>
                      <input
                        type="text"
                        value={content.secondaryCtaText}
                        onChange={(e) =>
                          setContent({
                            ...content,
                            secondaryCtaText: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        次按钮跳转链接
                      </label>
                      <input
                        type="text"
                        value={content.secondaryCtaUrl}
                        onChange={(e) =>
                          setContent({
                            ...content,
                            secondaryCtaUrl: e.target.value,
                          })
                        }
                        placeholder="#features"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* 核心内容卡片组（卖点 / 外链 / 案例 / 商品） */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      核心模块卡片 ({content.items.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setContent({
                          ...content,
                          items: [
                            ...content.items,
                            {
                              icon: "✨",
                              title: "新卡片标题",
                              description: "在这里填写详细介绍文案...",
                              tag: "推荐",
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      <Plus className="w-3.5 h-3.5" /> 添加卡片
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={content.sectionTitle}
                      onChange={(e) =>
                        setContent({ ...content, sectionTitle: e.target.value })
                      }
                      placeholder="板块主标题"
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                    <input
                      type="text"
                      value={content.sectionSubtitle}
                      onChange={(e) =>
                        setContent({
                          ...content,
                          sectionSubtitle: e.target.value,
                        })
                      }
                      placeholder="板块副标题"
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>

                  <div className="space-y-3">
                    {content.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={item.icon}
                            onChange={(e) => {
                              const next = [...content.items];
                              next[idx] = { ...item, icon: e.target.value };
                              setContent({ ...content, items: next });
                            }}
                            className="w-10 px-2 py-1.5 text-center rounded-lg border border-slate-200 bg-white text-sm"
                          />
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) => {
                              const next = [...content.items];
                              next[idx] = { ...item, title: e.target.value };
                              setContent({ ...content, items: next });
                            }}
                            placeholder="卡片标题"
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setContent({
                                ...content,
                                items: content.items.filter((_, i) => i !== idx),
                              })
                            }
                            className="p-1.5 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <textarea
                          rows={2}
                          value={item.description}
                          onChange={(e) => {
                            const next = [...content.items];
                            next[idx] = {
                              ...item,
                              description: e.target.value,
                            };
                            setContent({ ...content, items: next });
                          }}
                          placeholder="卡片详细说明"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                        />

                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={item.tag || ""}
                            onChange={(e) => {
                              const next = [...content.items];
                              next[idx] = { ...item, tag: e.target.value };
                              setContent({ ...content, items: next });
                            }}
                            placeholder="角标(如:热门)"
                            className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px]"
                          />
                          <input
                            type="text"
                            value={item.price || ""}
                            onChange={(e) => {
                              const next = [...content.items];
                              next[idx] = { ...item, price: e.target.value };
                              setContent({ ...content, items: next });
                            }}
                            placeholder="价格(如:¥68)"
                            className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px]"
                          />
                          <input
                            type="text"
                            value={item.link || ""}
                            onChange={(e) => {
                              const next = [...content.items];
                              next[idx] = { ...item, link: e.target.value };
                              setContent({ ...content, items: next });
                            }}
                            placeholder="跳转URL"
                            className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-mono"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 数据指标条 */}
                <div className="space-y-2.5 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      数据亮点指标 ({content.stats.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setContent({
                          ...content,
                          stats: [
                            ...content.stats,
                            { value: "100%", label: "客户好评" },
                          ],
                        })
                      }
                      className="text-xs font-semibold text-indigo-600"
                    >
                      + 新增指标
                    </button>
                  </div>

                  {content.stats.map((st, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={st.value}
                        onChange={(e) => {
                          const next = [...content.stats];
                          next[idx] = { ...st, value: e.target.value };
                          setContent({ ...content, stats: next });
                        }}
                        placeholder="数值 (如 99%)"
                        className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold"
                      />
                      <input
                        type="text"
                        value={st.label}
                        onChange={(e) => {
                          const next = [...content.stats];
                          next[idx] = { ...st, label: e.target.value };
                          setContent({ ...content, stats: next });
                        }}
                        placeholder="指标名称"
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setContent({
                            ...content,
                            stats: content.stats.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* 口碑评价 / 服务流程 / 常见问答板块 */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      口碑评价 / 常见问答 ({content.highlights.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setContent({
                          ...content,
                          highlights: [
                            ...content.highlights,
                            {
                              author: "常见问题",
                              title: "新的评价或问题标题",
                              content: "在这里输入详细说明文案...",
                            },
                          ],
                        })
                      }
                      className="text-xs font-semibold text-indigo-600"
                    >
                      + 新增条目
                    </button>
                  </div>

                  {content.highlights.map((hl, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={hl.author || ""}
                          onChange={(e) => {
                            const next = [...content.highlights];
                            next[idx] = { ...hl, author: e.target.value };
                            setContent({ ...content, highlights: next });
                          }}
                          placeholder="小标题/署名"
                          className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                        />
                        <input
                          type="text"
                          value={hl.title}
                          onChange={(e) => {
                            const next = [...content.highlights];
                            next[idx] = { ...hl, title: e.target.value };
                            setContent({ ...content, highlights: next });
                          }}
                          placeholder="标题内容"
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setContent({
                              ...content,
                              highlights: content.highlights.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={hl.content}
                        onChange={(e) => {
                          const next = [...content.highlights];
                          next[idx] = { ...hl, content: e.target.value };
                          setContent({ ...content, highlights: next });
                        }}
                        placeholder="详细正文..."
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                      />
                    </div>
                  ))}
                </div>

                {/* 联系方式与底部版权 */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900">
                    联系方式与页脚
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={content.contactEmail || ""}
                      onChange={(e) =>
                        setContent({ ...content, contactEmail: e.target.value })
                      }
                      placeholder="联系邮箱"
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                    <input
                      type="text"
                      value={content.contactWechat || ""}
                      onChange={(e) =>
                        setContent({
                          ...content,
                          contactWechat: e.target.value,
                        })
                      }
                      placeholder="客服微信号"
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={content.contactLocation || ""}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        contactLocation: e.target.value,
                      })
                    }
                    placeholder="门店地址或服务城市"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <input
                    type="text"
                    value={content.footerText}
                    onChange={(e) =>
                      setContent({ ...content, footerText: e.target.value })
                    }
                    placeholder="页脚版权文字"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>
            )}

            {/* TAB 2: AI 智能助手重塑（强制绑定独立模型配置中心） */}
            {activeTab === "AI" && !aiSummary && (
              <div className="p-6 rounded-2xl bg-amber-50/80 border border-amber-200 text-center space-y-4">
                <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    尚未配置 AI 大语言模型
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    使用 AI 重塑子网站需要先前往独立的「AI 模型配置中心」填写 API Key 与模型名称，配置完成后可随时返回此处一键生成。
                  </p>
                </div>
                <Link
                  href={`/dashboard/settings?returnTo=${encodeURIComponent(
                    `/dashboard/sites/${initialSite.id}`
                  )}`}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>前往 AI 模型配置中心</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            {activeTab === "AI" && aiSummary && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 border border-indigo-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-indigo-950 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-violet-600" />
                      <span>AI 大模型一键重塑</span>
                    </h3>
                    <Link
                      href={`/dashboard/settings?returnTo=${encodeURIComponent(
                        `/dashboard/sites/${initialSite.id}`
                      )}`}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline"
                    >
                      <Cpu className="w-3 h-3" />
                      <span>{aiSummary.model} · 切换模型</span>
                    </Link>
                  </div>
                  <p className="text-xs text-indigo-900/75 leading-relaxed">
                    当前绑定：{aiSummary.providerName}。输入你的行业卖点或风格要求，大模型将重新生成全站并实时投射到右侧预览。
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    你的生成需求描述 *
                  </label>
                  <textarea
                    rows={4}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="例如：帮我改成一家露营装备租赁俱乐部的官网，森林绿自然风格，展示4款热门帐篷套餐与周末活动..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs leading-relaxed outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    生成目标格式
                  </label>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setAiOutputMode("TEMPLATE")}
                      className={`py-2.5 px-3 rounded-xl border font-semibold transition ${
                        aiOutputMode === "TEMPLATE"
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 text-slate-600"
                      }`}
                    >
                      生成可编辑模板配置
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiOutputMode("CUSTOM_HTML")}
                      className={`py-2.5 px-3 rounded-xl border font-semibold transition ${
                        aiOutputMode === "CUSTOM_HTML"
                          ? "border-violet-600 bg-violet-50 text-violet-700"
                          : "border-slate-200 text-slate-600"
                      }`}
                    >
                      生成独立 HTML 源码
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleAiRegenerate}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 text-white font-semibold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {aiLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {aiLoading
                      ? `正在请求 ${aiSummary.model} 生成中...`
                      : "立即调用大模型生成预览"}
                  </span>
                </button>
              </div>
            )}

            {/* TAB 3: 主题配色、域名后缀与站点设置 */}
            {activeTab === "THEME" && (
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
              </div>
            )}

            {/* TAB 4: 访客表单收件箱 */}
            {activeTab === "LEADS" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    收到的访客咨询与预约 ({leads.length})
                  </h3>
                  <span className="text-xs text-slate-400">
                    累计浏览：{initialSite.views} PV
                  </span>
                </div>

                {leads.length === 0 ? (
                  <div className="p-8 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
                    暂无访客留言。把你的子网站链接发给别人，访客在页面底部提交表单后会立即出现在这里！
                  </div>
                ) : (
                  leads.map((lead) => (
                    <div
                      key={lead.id}
                      className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900">
                          {lead.visitorName}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-400">
                            {new Date(lead.createdAt).toLocaleString("zh-CN")}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteLead(lead.id)}
                            title="删除该条留言"
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs font-mono text-indigo-600">
                        <span>联系方式：{lead.visitorContact}</span>
                        <button
                          type="button"
                          onClick={() =>
                            copyLink(`lead-${lead.id}`, lead.visitorContact)
                          }
                          className="text-[11px] px-1.5 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-sans"
                        >
                          {copiedKey === `lead-${lead.id}` ? "已复制" : "复制"}
                        </button>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed pt-1">
                        {lead.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </aside>

        {/* 右侧实时可视化画布 */}
        <section
          className={`flex-1 bg-slate-200/70 overflow-y-auto p-0 sm:p-6 flex justify-center items-start ${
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
                <button
                  type="button"
                  onClick={() => setPreviewKey((k) => k + 1)}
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
                siteId={initialSite.id}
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
      </div>

      {/* 分享与双地址弹窗 */}
      {shareOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-900">
                🎉 把「{name}」发给别人使用
              </h2>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-slate-500 mb-5 leading-relaxed">
              系统已自动为该子网站同时绑定<strong>独立二级子域名</strong>与<strong>子路径</strong>两种访问入口：
            </p>

            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200/80">
                <div className="text-xs font-bold text-indigo-900 mb-1.5">
                  方式一：专属二级子域名（独立品牌感最强）
                </div>
                <div className="flex items-center gap-2">
                  <input
                    readOnly
                    value={urls.subdomainUrl}
                    className="flex-1 px-3 py-2 rounded-xl bg-white border border-indigo-200 font-mono text-xs text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => copyLink("modal-sub", urls.subdomainUrl)}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    {copiedKey === "modal-sub" ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === "modal-sub" ? "已复制" : "复制"}</span>
                  </button>
                  <a
                    href={urls.subdomainUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-bold text-slate-800 mb-1.5">
                  方式二：免 DNS 子路径模式（任何网络环境即开即用）
                </div>
                <div className="flex items-center gap-2">
                  <input
                    readOnly
                    value={urls.subpathUrl}
                    className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 font-mono text-xs text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => copyLink("modal-path", urls.subpathUrl)}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    {copiedKey === "modal-path" ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === "modal-path" ? "已复制" : "复制"}</span>
                  </button>
                  <a
                    href={urls.subpathUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>

            <p className="mt-4 text-[11px] text-slate-400 leading-relaxed">
              💡 本地调试提示：若开启了系统代理工具（如 Clash），请确保 <code className="font-mono">*.localhost</code> 已加入代理绕过列表，或直接点击方式二子路径访问。
            </p>

            {!published && (
              <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-between">
                <span>⚠️ 当前为草稿状态，外部访客暂不可见</span>
                <button
                  type="button"
                  onClick={() => handleSave(true)}
                  className="font-bold underline"
                >
                  立即公开上线
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
