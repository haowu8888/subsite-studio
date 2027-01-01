"use client";

import { useRef, useState } from "react";
import {
  SiteContentConfig,
  SiteMode,
  TemplateKey,
  ThemeConfig,
} from "@/lib/templates";
import { getSiteUrls, normalizeSlug } from "@/lib/domain";
import { requestAiGenerateStream } from "@/lib/ai-stream-client";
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
import {
  RevisionsDialog,
  type RestoredSitePayload,
} from "./RevisionsDialog";
import {
  useDebouncedValue,
  useSaveShortcut,
  useToast,
  useUnsavedChanges,
} from "./useEditorState";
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
  rootHostname?: string;
  mailEnabled?: boolean;
  aiSummary: AiSummary | null;
  initialPass?: PassUiState | null;
  initialTab?: EditorTab;
}

interface PreAiSnapshot {
  favicon: string;
  description: string;
  mode: SiteMode;
  templateKey: TemplateKey;
  theme: ThemeConfig;
  content: SiteContentConfig;
  customHtml: string;
}

export function SiteEditorClient({
  initialSite,
  currentHost,
  rootHostname = "",
  mailEnabled = false,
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
  const [hasPassword, setHasPassword] = useState<boolean>(
    initialSite.hasPassword
  );
  const [customDomain, setCustomDomain] = useState<string>(
    initialSite.customDomain
  );
  const [notifyEmail, setNotifyEmail] = useState<boolean>(
    initialSite.notifyEmail
  );
  const [notifyWebhookUrl, setNotifyWebhookUrl] = useState<string>(
    initialSite.notifyWebhookUrl
  );
  const [leads, setLeads] = useState<LeadEntry[]>(initialSite.leads);
  const [previewKey, setPreviewKey] = useState(0);

  // 工作台左侧面板 Tab 与预览尺寸
  const [activeTab, setActiveTab] = useState<EditorTab>(initialTab);
  const [viewport, setViewport] = useState<PreviewViewport>("DESKTOP");
  const [mobilePane, setMobilePane] = useState<MobilePane>("EDIT");

  // AI 面板状态（含流式进度与生成前快照）
  const [aiPrompt, setAiPrompt] = useState(initialSite.aiPrompt || "");
  const [aiOutputMode, setAiOutputMode] = useState<"TEMPLATE" | "CUSTOM_HTML">(
    initialSite.mode
  );
  const [aiEditMode, setAiEditMode] = useState<"REFINE" | "CREATE">("REFINE");
  const [aiLoading, setAiLoading] = useState(false);
  const [streamChars, setStreamChars] = useState(0);
  const [streamPreview, setStreamPreview] = useState("");
  const [preAiSnapshot, setPreAiSnapshot] = useState<PreAiSnapshot | null>(null);
  const aiAbortRef = useRef<AbortController | null>(null);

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
    aiPrompt,
    showInExplore,
    customDomain,
    notifyEmail,
    notifyWebhookUrl,
  });

  // 自定义 HTML 防抖后传给右侧 iframe，避免每次按键导致闪烁卡顿
  const debouncedCustomHtml = useDebouncedValue(customHtml, 350);

  // 保存与弹窗状态
  const [saving, setSaving] = useState(false);
  const { toast, notify } = useToast();
  const [shareOpen, setShareOpen] = useState(false);
  const [revisionsOpen, setRevisionsOpen] = useState(false);

  const urls = getSiteUrls(
    normalizeSlug(slug) || initialSite.slug,
    currentHost
  );

  function handleCancelAiInEditor() {
    aiAbortRef.current?.abort();
    aiAbortRef.current = null;
    setAiLoading(false);
    setStreamChars(0);
    setStreamPreview("");
    notify("ok", "已取消本次 AI 生成");
  }

  async function handleSave(overridePublished?: boolean) {
    if (saving) return;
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
          customDomain,
          notifyEmail,
          notifyWebhookUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "保存失败");
      } else {
        setPublished(data.site.published);
        setSlug(data.site.slug);
        setCustomDomain(data.site.customDomain || "");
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
  useSaveShortcut(() => handleSave(), saving || aiLoading);

  async function handleAiRegenerate() {
    if (!aiSummary) {
      notify("err", "请先前往「AI 模型配置中心」完成配置后再使用 AI 生成");
      return;
    }
    if (!aiPrompt.trim()) {
      notify("err", "请先输入 AI 生成指令");
      return;
    }

    const snapshotBeforeAi: PreAiSnapshot = {
      favicon,
      description,
      mode,
      templateKey,
      theme: structuredClone(theme),
      content: structuredClone(content),
      customHtml,
    };

    setAiLoading(true);
    setStreamChars(0);
    setStreamPreview("");
    const controller = new AbortController();
    aiAbortRef.current = controller;
    const timeoutId = setTimeout(
      () => controller.abort(new DOMException("Timeout", "TimeoutError")),
      125000
    );
    try {
      const outcome = await requestAiGenerateStream(
        {
          prompt: aiPrompt,
          siteName: name,
          outputMode: aiOutputMode,
          editMode: aiEditMode,
          currentSite:
            aiEditMode === "REFINE"
              ? {
                  mode,
                  templateKey,
                  themeConfig: theme,
                  contentConfig: content,
                  customHtml,
                }
              : undefined,
        },
        {
          signal: controller.signal,
          onProgress: (chars, preview) => {
            setStreamChars(chars);
            setStreamPreview(preview);
          },
          onBalance: (b) => setBalance(b),
        }
      );

      if (!outcome.ok || !outcome.result) {
        notify("err", outcome.error || "AI 生成失败");
        return;
      }
      const r = outcome.result;
      setPreAiSnapshot(snapshotBeforeAi);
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
        `✨ 模型 (${r.modelUsed}) 已更新右侧预览，满意请保存，不满意可一键撤销！`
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

  function handleUndoAi() {
    if (!preAiSnapshot) return;
    setFavicon(preAiSnapshot.favicon);
    setDescription(preAiSnapshot.description);
    setMode(preAiSnapshot.mode);
    setTemplateKey(preAiSnapshot.templateKey);
    setTheme(preAiSnapshot.theme);
    setContent(preAiSnapshot.content);
    setCustomHtml(preAiSnapshot.customHtml);
    setPreAiSnapshot(null);
    setPreviewKey((k) => k + 1);
    notify("ok", "已撤销上次 AI 生成，恢复为生成前的内容");
  }

  function handleRestoredFromRevision(restored: RestoredSitePayload) {
    setName(restored.name);
    setDescription(restored.description);
    setFavicon(restored.favicon || "🚀");
    setMode(restored.mode);
    setTemplateKey(restored.templateKey);
    setTheme(restored.themeConfig);
    setContent(restored.contentConfig);
    setCustomHtml(restored.customHtml);
    setIsDirty(false);
    setPreviewKey((k) => k + 1);
  }

  function handleConvertTemplateToHtml(html: string) {
    setCustomHtml(html);
    setMode("CUSTOM_HTML");
    setPreviewKey((k) => k + 1);
    notify("ok", "已将模板转为独立 HTML，现可在自定义代码编辑器中自由修改");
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
        streamChars={streamChars}
        streamPreview={streamPreview}
        onCancel={handleCancelAiInEditor}
      />
      {/* 顶部工作台工具栏 */}
      <EditorHeader
        favicon={favicon}
        setFavicon={setFavicon}
        name={name}
        setName={setName}
        isDirty={isDirty}
        subdomainDisplay={customDomain || urls.subdomainDisplay}
        mode={mode}
        setMode={setMode}
        viewport={viewport}
        setViewport={setViewport}
        published={published}
        saving={saving}
        onSave={handleSave}
        onOpenShare={() => setShareOpen(true)}
        onOpenRevisions={() => setRevisionsOpen(true)}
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
                name={name}
                description={description}
                favicon={favicon}
                templateKey={templateKey}
                setTemplateKey={setTemplateKey}
                theme={theme}
                content={content}
                setContent={setContent}
                setTheme={setTheme}
                onConvertToCustomHtml={handleConvertTemplateToHtml}
                notify={notify}
              />
            )}

            {/* TAB 2: AI 智能助手（支持增量微调与撤销） */}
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
                aiEditMode={aiEditMode}
                setAiEditMode={setAiEditMode}
                canUndoAi={Boolean(preAiSnapshot)}
                onUndoAi={handleUndoAi}
                aiLoading={aiLoading}
                onGenerate={handleAiRegenerate}
              />
            )}

            {/* TAB 3: 主题配色、域名绑定、留言通知与站点设置 */}
            {activeTab === "THEME" && (
              <ThemePanel
                siteId={initialSite.id}
                hasPassword={hasPassword}
                onHasPasswordChange={setHasPassword}
                theme={theme}
                setTheme={setTheme}
                showInExplore={showInExplore}
                setShowInExplore={setShowInExplore}
                slug={slug}
                setSlug={setSlug}
                description={description}
                setDescription={setDescription}
                customDomain={customDomain}
                setCustomDomain={setCustomDomain}
                rootHostname={rootHostname}
                notifyEmail={notifyEmail}
                setNotifyEmail={setNotifyEmail}
                notifyWebhookUrl={notifyWebhookUrl}
                setNotifyWebhookUrl={setNotifyWebhookUrl}
                mailEnabled={mailEnabled}
                urls={urls}
                notify={notify}
              />
            )}

            {/* TAB 4: 访问数据、来源与访客留言 */}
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
          customHtml={debouncedCustomHtml}
        />
      </div>

      {/* 分享、双地址与二维码弹窗 */}
      <ShareDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        name={name}
        description={description}
        urls={urls}
        customDomain={customDomain}
        published={published}
        hasPassword={hasPassword}
        onPublish={() => handleSave(true)}
      />

      {/* 历史版本与一键回滚弹窗 */}
      <RevisionsDialog
        open={revisionsOpen}
        onClose={() => setRevisionsOpen(false)}
        siteId={initialSite.id}
        onRestored={handleRestoredFromRevision}
        notify={notify}
      />
    </div>
  );
}
