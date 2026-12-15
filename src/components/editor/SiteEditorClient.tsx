"use client";

import { useRef, useState } from "react";
import {
  SiteContentConfig,
  SiteMode,
  TemplateKey,
  ThemeConfig,
} from "@/lib/templates";
import { getSiteUrls, normalizeSlug } from "@/lib/domain";
import { AiGeneratingOverlay } from "@/components/AiGeneratingOverlay";
import type { PassUiState } from "@/lib/pass/ui";
import { usePassBalance } from "@/components/pass/usePassBalance";
import { SiteInsightsPanel, type LeadEntry } from "./SiteInsightsPanel";
import { EditorHeader } from "./EditorHeader";
import { EditorTabBar } from "./EditorTabBar";
import {
  EditorToast,
  MobileModeSwitch,
  MobilePaneSwitch,
} from "./EditorSwitches";
import { CustomHtmlPanel } from "./CustomHtmlPanel";
import { TemplateContentPanel } from "./TemplateContentPanel";
import { AiPanel } from "./AiPanel";
import { ThemePanel } from "./ThemePanel";
import { PreviewCanvas } from "./PreviewCanvas";
import { ShareDialog } from "./ShareDialog";
import { useSaveShortcut, useToast, useUnsavedChanges } from "./useEditorState";
import type {
  AiSummary,
  EditorTab,
  InitialSiteData,
  MobilePane,
  PreviewViewport,
} from "./types";

interface SiteEditorClientProps {
  initialSite: InitialSiteData;
  currentHost: string;
  aiSummary: AiSummary | null;
  initialPass?: PassUiState | null;
  initialTab?: EditorTab;
}

export function SiteEditorClient({
  initialSite,
  currentHost,
  aiSummary,
  initialPass,
  initialTab = "CONTENT",
}: SiteEditorClientProps) {
  const {
    passState,
    refreshing: refreshingPass,
    refresh: refreshPass,
    setBalance,
  } = usePassBalance(initialPass);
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
  const { isDirty, setIsDirty } = useUnsavedChanges({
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
  });

  // 工作台左侧面板 Tab 与预览尺寸
  const [activeTab, setActiveTab] = useState<EditorTab>(initialTab);
  const [viewport, setViewport] = useState<PreviewViewport>("DESKTOP");
  const [mobilePane, setMobilePane] = useState<MobilePane>("EDIT");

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
  const { toast, notify } = useToast();
  const [shareOpen, setShareOpen] = useState(false);

  const urls = getSiteUrls(
    normalizeSlug(slug) || initialSite.slug,
    currentHost
  );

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
  useSaveShortcut(() => handleSave());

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
      if (typeof data.balance === "number") {
        setBalance(data.balance);
      } else if (typeof data.billing?.balance === "number") {
        setBalance(data.billing.balance);
      }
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
      <EditorHeader
        favicon={favicon}
        setFavicon={setFavicon}
        name={name}
        setName={setName}
        isDirty={isDirty}
        subdomainDisplay={urls.subdomainDisplay}
        mode={mode}
        setMode={setMode}
        viewport={viewport}
        setViewport={setViewport}
        published={published}
        saving={saving}
        onSave={handleSave}
        onOpenShare={() => setShareOpen(true)}
      />

      {/* 移动端编辑/预览切换条 */}
      <MobilePaneSwitch mobilePane={mobilePane} setMobilePane={setMobilePane} />

      {/* 全局轻提示 */}
      <EditorToast toast={toast} />

      {/* 主体分屏工作区 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 左侧配置抽屉栏 */}
        <aside
          className={`w-full lg:w-[460px] xl:w-[500px] shrink-0 bg-white border-r border-slate-200 flex flex-col overflow-hidden ${
            mobilePane === "PREVIEW" ? "hidden lg:flex" : "flex"
          }`}
        >
          {/* 四个功能页签 */}
          <EditorTabBar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            mode={mode}
            leads={leads}
          />

          {/* 左侧滚动编辑主体 */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {/* 移动端补一个模式切换 */}
            <MobileModeSwitch mode={mode} setMode={setMode} />

            {/* TAB 1: 模块内容 / 自定义 HTML 编辑器 */}
            {activeTab === "CONTENT" && mode === "CUSTOM_HTML" && (
              <CustomHtmlPanel
                customHtml={customHtml}
                setCustomHtml={setCustomHtml}
                setMode={setMode}
                notify={notify}
              />
            )}

            {activeTab === "CONTENT" && mode === "TEMPLATE" && (
              <TemplateContentPanel
                templateKey={templateKey}
                setTemplateKey={setTemplateKey}
                content={content}
                setContent={setContent}
                setTheme={setTheme}
              />
            )}

            {/* TAB 2: AI 智能助手重塑（强制绑定独立模型配置中心） */}
            {activeTab === "AI" && (
              <AiPanel
                siteId={initialSite.id}
                aiSummary={aiSummary}
                passState={passState}
                refreshingPass={refreshingPass}
                onRefreshPass={() => void refreshPass()}
                aiPrompt={aiPrompt}
                setAiPrompt={setAiPrompt}
                aiOutputMode={aiOutputMode}
                setAiOutputMode={setAiOutputMode}
                aiLoading={aiLoading}
                onGenerate={handleAiRegenerate}
              />
            )}

            {/* TAB 3: 主题配色、域名后缀与站点设置 */}
            {activeTab === "THEME" && (
              <ThemePanel
                siteId={initialSite.id}
                hasPassword={initialSite.hasPassword}
                theme={theme}
                setTheme={setTheme}
                showInExplore={showInExplore}
                setShowInExplore={setShowInExplore}
                slug={slug}
                setSlug={setSlug}
                description={description}
                setDescription={setDescription}
                urls={urls}
                notify={notify}
              />
            )}

            {/* TAB 4: 访问数据与访客留言 */}
            {activeTab === "LEADS" && (
              <SiteInsightsPanel
                siteId={initialSite.id}
                leads={leads}
                setLeads={setLeads}
                notify={notify}
              />
            )}
          </div>
        </aside>

        {/* 右侧实时可视化画布 */}
        <PreviewCanvas
          mobilePane={mobilePane}
          viewport={viewport}
          urls={urls}
          previewKey={previewKey}
          onReload={() => setPreviewKey((k) => k + 1)}
          siteId={initialSite.id}
          name={name}
          favicon={favicon}
          mode={mode}
          templateKey={templateKey}
          theme={theme}
          content={content}
          customHtml={customHtml}
        />
      </div>

      {/* 分享与双地址弹窗 */}
      <ShareDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        name={name}
        description={description}
        urls={urls}
        published={published}
        hasPassword={initialSite.hasPassword}
        onPublish={() => handleSave(true)}
      />
    </div>
  );
}
