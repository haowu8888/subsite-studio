"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getSiteUrls, normalizeSlug } from "@/lib/domain";
import { requestAiGenerateStream } from "@/lib/ai-stream-client";
import { AiGeneratingOverlay } from "@/components/AiGeneratingOverlay";
import type { PassUiState } from "@/lib/pass/ui";
import { usePassBalance } from "@/components/pass/usePassBalance";
import { PassBillingHint } from "@/components/pass/PassBillingHint";
import {
  CUSTOM_HTML_STARTERS,
  TEMPLATE_LIST,
  TemplateKey,
  THEME_PALETTES,
} from "@/lib/templates";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Code2,
  Cpu,
  KeyRound,
  LayoutTemplate,
  Loader2,
  Settings,
  Sparkles,
  XCircle,
} from "lucide-react";

interface NewSiteWizardProps {
  initialSlug: string;
  slugPreVerified?: boolean;
  initialTab: "TEMPLATE" | "AI" | "HTML";
  initialTemplate?: TemplateKey;
  currentHost: string;
  aiSummary: {
    providerName: string;
    model: string;
    source: "user" | "platform";
  } | null;
  initialPass?: PassUiState | null;
}

const AI_EXAMPLE_PROMPTS = [
  "做一个「星屿猫咖与宠物寄养馆」的温馨小店页，含寄养房型价格与预约体验",
  "做一个独立全栈开发者「林舟」的暗黑极简个人名片站，聚合开源项目和专栏链接",
  "做一个 AI 视频剪辑 SaaS 工具「ClipFlow」的高转化产品落地页，极光紫科技感",
  "做一个新中式茶空间与器物设计工作室的品牌案例展示官网，森系清雅风",
];

export function NewSiteWizard({
  initialSlug,
  slugPreVerified = false,
  initialTab,
  initialTemplate,
  currentHost,
  aiSummary,
  initialPass,
}: NewSiteWizardProps) {
  const {
    passState,
    refreshing: refreshingPass,
    refresh: refreshPass,
    setBalance,
  } = usePassBalance(initialPass);
  const [tab, setTab] = useState<"TEMPLATE" | "AI" | "HTML">(initialTab);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState(initialSlug);
  const [slugState, setSlugState] = useState<{
    checking: boolean;
    available: boolean;
    reason: string | null;
  }>({ checking: false, available: true, reason: null });

  const isFirstRender = useRef(true);

  // 模板模式状态
  const [templateKey, setTemplateKey] = useState<TemplateKey>(
    initialTemplate || "saas-landing"
  );

  // AI 模式状态
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiOutputMode, setAiOutputMode] = useState<"TEMPLATE" | "CUSTOM_HTML">(
    "TEMPLATE"
  );

  // HTML 模式状态
  const [customHtml, setCustomHtml] = useState(CUSTOM_HTML_STARTERS[0].html);

  const [submitting, setSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState("");
  const [finalizingStage, setFinalizingStage] = useState("");
  const [streamChars, setStreamChars] = useState(0);
  const [streamPreview, setStreamPreview] = useState("");
  const [error, setError] = useState("");
  const aiAbortRef = useRef<AbortController | null>(null);

  function handleCancelAi() {
    aiAbortRef.current?.abort();
    aiAbortRef.current = null;
    setSubmitting(false);
    setSubmitStage("");
    setFinalizingStage("");
    setStreamChars(0);
    setStreamPreview("");
  }

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (slugPreVerified && slug === initialSlug) {
        return;
      }
    }

    const clean = normalizeSlug(slug);
    if (!clean || clean.length < 2) {
      setSlugState({
        checking: false,
        available: false,
        reason: "子网站标识至少需要 2 个字母或数字",
      });
      return;
    }

    const controller = new AbortController();
    setSlugState((prev) => ({ ...prev, checking: true }));

    const timer = setTimeout(async () => {
      const abortTimeout = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch(
          `/api/sites/check-slug?slug=${encodeURIComponent(clean)}`,
          { signal: controller.signal }
        );
        const data = await res.json();
        setSlugState({
          checking: false,
          available: Boolean(data.available),
          reason: data.reason || null,
        });
      } catch {
        setSlugState({ checking: false, available: true, reason: null });
      } finally {
        clearTimeout(abortTimeout);
      }
    }, 220);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [slug, initialSlug, slugPreVerified]);

  const previewUrls = getSiteUrls(
    normalizeSlug(slug) || "your-site",
    currentHost
  );

  const aiBlocked = tab === "AI" && !aiSummary;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError("");

    if (aiBlocked) {
      setError("使用 AI 一键建站前，请先完成 AI 模型配置");
      return;
    }

    const cleanSlug = normalizeSlug(slug);
    if (!cleanSlug || !slugState.available) {
      setError(slugState.reason || "请先填写可用的子网站标识后缀");
      return;
    }

    setSubmitting(true);
    try {
      let createPayload: Record<string, unknown> = {
        name: name.trim() || "我的新子站",
        slug: cleanSlug,
      };

      if (tab === "AI") {
        if (!aiPrompt.trim()) {
          setError("请先输入你想让 AI 生成的网站描述");
          setSubmitting(false);
          return;
        }
        setSubmitStage(`正在请求大模型 (${aiSummary?.model}) 生成站点...`);
        setStreamChars(0);
        setStreamPreview("");
        const aiController = new AbortController();
        aiAbortRef.current = aiController;
        const aiTimeout = setTimeout(
          () => aiController.abort(new DOMException("Timeout", "TimeoutError")),
          125000
        );
        let outcome;
        try {
          outcome = await requestAiGenerateStream(
            {
              prompt: aiPrompt,
              siteName: name.trim() || undefined,
              outputMode: aiOutputMode,
              editMode: "CREATE",
            },
            {
              signal: aiController.signal,
              onProgress: (chars, preview) => {
                setStreamChars(chars);
                setStreamPreview(preview);
              },
              onBalance: (b) => setBalance(b),
            }
          );
        } finally {
          clearTimeout(aiTimeout);
          aiAbortRef.current = null;
        }
        if (!outcome.ok || !outcome.result) {
          setError(outcome.error || "AI 生成失败");
          setSubmitting(false);
          setSubmitStage("");
          return;
        }
        const r = outcome.result;
        createPayload = {
          name: name.trim() || r.name,
          slug: cleanSlug,
          description: r.description,
          favicon: r.favicon,
          mode: r.mode,
          templateKey: r.templateKey,
          themeConfig: r.themeConfig,
          contentConfig: r.contentConfig,
          customHtml: r.customHtml || "",
          aiPrompt,
        };
      } else if (tab === "HTML") {
        createPayload = {
          name: name.trim() || "自定义网页站点",
          slug: cleanSlug,
          favicon: "💻",
          mode: "CUSTOM_HTML",
          customHtml,
        };
      } else {
        const meta = TEMPLATE_LIST.find((t) => t.key === templateKey)!;
        createPayload = {
          name: name.trim() || meta.name.split(" ")[0],
          slug: cleanSlug,
          favicon: meta.defaultIcon,
          mode: "TEMPLATE",
          templateKey,
        };
      }

      setSubmitStage("正在开通子域名并写入站点...");
      if (tab === "AI") {
        setFinalizingStage("✨ AI 生成完成！正在开通专属子域名并跳转编辑器...");
      }
      const res = await fetch("/api/sites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createPayload),
        signal: AbortSignal.timeout(12000),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "创建子网站失败");
        setSubmitting(false);
        setSubmitStage("");
        return;
      }

      setSubmitStage("创建成功！正在进入编辑器...");
      window.location.href = `/dashboard/sites/${data.site.id}`;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setSubmitting(false);
        setSubmitStage("");
        setFinalizingStage("");
        return;
      }
      const isTimeout =
        err instanceof DOMException && err.name === "TimeoutError";
      setError(
        isTimeout
          ? "请求超时，请检查大模型接口响应速度或网络代理设置"
          : "请求异常，请稍后重试"
      );
      setSubmitting(false);
      setSubmitStage("");
      setFinalizingStage("");
    }
  }

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <AiGeneratingOverlay
        open={submitting && tab === "AI"}
        modelName={
          aiSummary
            ? `${aiSummary.providerName} · ${aiSummary.model}`
            : undefined
        }
        outputMode={aiOutputMode}
        prompt={aiPrompt}
        finalizingText={finalizingStage}
        streamChars={streamChars}
        streamPreview={streamPreview}
        onCancel={handleCancelAi}
      />
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>返回我的控制台</span>
      </Link>

      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          创建全新的专属子网站
        </h1>
        <p className="text-sm text-slate-500 mt-1.5">
          创建完成后将立即开通二级子域名与子路径双通道，并可随时在可视化工作台中二次编辑
        </p>

        <form onSubmit={handleCreate} className="mt-8 space-y-8">
          {/* 第一步：基础信息与路由后缀 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                1. 子网站名称{" "}
                <span className="text-xs font-normal text-slate-400">
                  （选填，留空将自动命名）
                </span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：南风咖啡馆 / 苏牧言个人主页"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                2. 专属访问标识（子域名 / 路径后缀）*
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase())}
                  placeholder="my-awesome-site"
                  className="w-full px-4 py-3 pr-10 rounded-xl border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-sm font-mono"
                />
                <div className="absolute right-3 top-3.5">
                  {slugState.checking ? (
                    <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                  ) : slugState.available ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-500" />
                  )}
                </div>
              </div>
              {slugState.reason ? (
                <p className="text-xs text-rose-600 mt-1.5">{slugState.reason}</p>
              ) : (
                <div className="mt-2 text-[11px] text-slate-500 space-y-0.5 font-mono">
                  <div>🌐 子域名：{previewUrls.subdomainUrl}</div>
                  <div>🔗 子路径：{previewUrls.subpathUrl}</div>
                </div>
              )}
            </div>
          </div>

          {/* 第二步：三种混合生成模式切换 */}
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-3">
              3. 选择建站方式（创建后仍可自由切换与混用）
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setTab("TEMPLATE")}
                className={`p-4 rounded-2xl border text-left transition ${
                  tab === "TEMPLATE"
                    ? "border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/15"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <LayoutTemplate className="w-5 h-5 text-indigo-600 mb-2" />
                <div className="font-bold text-sm text-slate-900">
                  精选模板配置
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {TEMPLATE_LIST.length} 套高颜值行业模板，表单改字即成
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTab("AI")}
                className={`p-4 rounded-2xl border text-left transition ${
                  tab === "AI"
                    ? "border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/15"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Sparkles className="w-5 h-5 text-violet-600" />
                  {!aiSummary && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                      需先配置模型
                    </span>
                  )}
                </div>
                <div className="font-bold text-sm text-slate-900">
                  AI 一键智能生成
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  调用你配置的大模型动态创作整站
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTab("HTML")}
                className={`p-4 rounded-2xl border text-left transition ${
                  tab === "HTML"
                    ? "border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/15"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <Code2 className="w-5 h-5 text-emerald-600 mb-2" />
                <div className="font-bold text-sm text-slate-900">
                  自定义 HTML 托管
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  粘贴任意 HTML/CSS/JS，独立沙盒运行
                </div>
              </button>
            </div>
          </div>

          {/* 模式详情面板 */}
          {tab === "TEMPLATE" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {TEMPLATE_LIST.map((tpl) => {
                const selected = templateKey === tpl.key;
                const pal = THEME_PALETTES[tpl.defaultTheme.palette];
                return (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() => setTemplateKey(tpl.key)}
                    className={`p-5 rounded-2xl border text-left transition flex flex-col justify-between ${
                      selected
                        ? "border-indigo-600 bg-indigo-50/40 ring-2 ring-indigo-600/15"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="text-2xl">{tpl.defaultIcon}</span>
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {tpl.badge}
                        </span>
                      </div>
                      <h3 className="font-bold text-base text-slate-900">
                        {tpl.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                        {tpl.summary}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: pal.previewHex }}
                      />
                      <span>默认主题：{pal.name}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === "AI" && !aiSummary && (
            <div className="p-6 sm:p-8 rounded-2xl bg-amber-50/80 border border-amber-200 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                <KeyRound className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  使用 AI 生成前，请先配置大模型接口
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto mt-1.5 leading-relaxed">
                  AI 建站必须绑定真实大语言模型（支持 DeepSeek、阿里云通义千问、硅基流动、Kimi、智谱 GLM、OpenAI 等）。配置一次后全局自动复用。
                </p>
              </div>
              <div>
                <Link
                  href={`/dashboard/settings?returnTo=${encodeURIComponent(
                    `/dashboard/new?slug=${encodeURIComponent(slug)}&mode=ai`
                  )}`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition"
                >
                  <Settings className="w-4 h-4" />
                  <span>前往 AI 模型配置中心</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          )}

          {tab === "AI" && aiSummary && (
            <div className="space-y-4 bg-violet-50/50 border border-violet-200/80 rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-violet-200/60 text-xs">
                <div className="inline-flex items-center gap-2 font-semibold text-violet-900">
                  <Cpu className="w-4 h-4 text-violet-600" />
                  <span>
                    当前模型：{aiSummary.providerName}（
                    <code className="font-mono">{aiSummary.model}</code>）
                  </span>
                </div>
                <Link
                  href={`/dashboard/settings?returnTo=${encodeURIComponent(
                    `/dashboard/new?slug=${encodeURIComponent(slug)}&mode=ai`
                  )}`}
                  className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>修改模型配置</span>
                </Link>
              </div>

              <PassBillingHint
                passState={passState}
                aiSource={aiSummary.source}
                refreshing={refreshingPass}
                onRefresh={() => void refreshPass()}
                settingsHref={`/dashboard/settings?returnTo=${encodeURIComponent(
                  `/dashboard/new?slug=${encodeURIComponent(slug)}&mode=ai`
                )}`}
              />

              <div>
                <label className="block text-sm font-semibold text-slate-900 mb-2">
                  告诉大模型你想做一个什么样的子网站 *
                </label>
                <textarea
                  rows={4}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="描述你的业务场景、目标受众、主打服务或喜欢的视觉风格..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white focus:border-indigo-500 outline-none text-sm"
                />
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {AI_EXAMPLE_PROMPTS.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAiPrompt(sample)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-white border border-violet-200 text-violet-700 hover:bg-violet-100/60 transition text-left"
                    >
                      💡 示例 {idx + 1}：{sample.slice(0, 22)}...
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs pt-2">
                <span className="font-semibold text-slate-700">生成结果类型：</span>
                <button
                  type="button"
                  onClick={() => setAiOutputMode("TEMPLATE")}
                  className={`px-3 py-1.5 rounded-lg font-medium transition ${
                    aiOutputMode === "TEMPLATE"
                      ? "bg-indigo-600 text-white"
                      : "bg-white border border-slate-200 text-slate-600"
                  }`}
                >
                  结构化模板（支持表单可视化微调）
                </button>
                <button
                  type="button"
                  onClick={() => setAiOutputMode("CUSTOM_HTML")}
                  className={`px-3 py-1.5 rounded-lg font-medium transition ${
                    aiOutputMode === "CUSTOM_HTML"
                      ? "bg-indigo-600 text-white"
                      : "bg-white border border-slate-200 text-slate-600"
                  }`}
                >
                  独立单页 HTML 源码
                </button>
              </div>
            </div>
          )}

          {tab === "HTML" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">
                  内置快速代码模板：
                </span>
                <div className="flex flex-wrap gap-2">
                  {CUSTOM_HTML_STARTERS.map((st) => (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => setCustomHtml(st.html)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 font-medium transition"
                    >
                      载入「{st.name}」
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={10}
                spellCheck={false}
                value={customHtml}
                onChange={(e) => setCustomHtml(e.target.value)}
                className="w-full p-4 rounded-2xl bg-slate-950 text-emerald-300 font-mono text-xs leading-relaxed border border-slate-800 outline-none"
              />
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-sm font-medium">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link
              href="/dashboard"
              className="px-5 py-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-sm font-medium"
            >
              取消
            </Link>
            <button
              type="submit"
              disabled={submitting || !slugState.available || aiBlocked}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {submitting
                  ? submitStage || "正在创建子站..."
                  : "立即生成并进入编辑器 →"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
