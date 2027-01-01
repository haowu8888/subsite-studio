"use client";

import Link from "next/link";
import {
  ArrowRight,
  Cpu,
  KeyRound,
  Loader2,
  RotateCcw,
  Settings,
  Sparkles,
  Wand2,
} from "lucide-react";
import type { AiSummary } from "./types";
import type { PassUiState } from "@/lib/pass/ui";
import { PassBillingHint } from "@/components/pass/PassBillingHint";

const REFINE_SUGGESTIONS = [
  "把首屏标题和副标题润色得更有转化力和高级感",
  "保持现有内容不变，切换成深色极简科技配色",
  "补充 2 条常见问题解答，突出交付效率与售后保障",
  "增加一份价格套餐对比卡片并突出推荐方案",
];

const CREATE_SUGGESTIONS = [
  "升级为极简暗黑科技风，文案更有产品力",
  "改成温馨手绘/咖啡小店风格，增加 4 款推荐套餐",
  "做成一场线下 AI 创作者沙龙的倒计时报名页",
  "做成工具导航合集页，按 AI/设计/开发三个分类展示",
];

interface AiPanelProps {
  siteId: string;
  aiSummary: AiSummary | null;
  passState?: PassUiState | null;
  refreshingPass?: boolean;
  onRefreshPass?: () => void;
  aiPrompt: string;
  setAiPrompt: (value: string) => void;
  aiOutputMode: "TEMPLATE" | "CUSTOM_HTML";
  setAiOutputMode: (mode: "TEMPLATE" | "CUSTOM_HTML") => void;
  aiEditMode: "REFINE" | "CREATE";
  setAiEditMode: (mode: "REFINE" | "CREATE") => void;
  canUndoAi: boolean;
  onUndoAi: () => void;
  aiLoading: boolean;
  onGenerate: () => void;
}

// TAB 2: AI 智能助手（支持增量微调、流式生成与一键撤回）
export function AiPanel({
  siteId,
  aiSummary,
  passState = null,
  refreshingPass = false,
  onRefreshPass,
  aiPrompt,
  setAiPrompt,
  aiOutputMode,
  setAiOutputMode,
  aiEditMode,
  setAiEditMode,
  canUndoAi,
  onUndoAi,
  aiLoading,
  onGenerate,
}: AiPanelProps) {
  if (!aiSummary) {
    return (
      <div className="p-6 rounded-2xl bg-amber-50/80 border border-amber-200 text-center space-y-4">
        <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
          <KeyRound className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            尚未配置 AI 大语言模型
          </h3>
          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
            使用 AI 建站或微调需要先前往独立的「AI 模型配置中心」填写 API Key 与模型名称，配置完成后可随时返回此处一键生成。
          </p>
        </div>
        <Link
          href={`/dashboard/settings?returnTo=${encodeURIComponent(
            `/dashboard/sites/${siteId}?tab=AI`
          )}`}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>前往 AI 模型配置中心</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  const suggestions =
    aiEditMode === "REFINE" ? REFINE_SUGGESTIONS : CREATE_SUGGESTIONS;

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 border border-indigo-100 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-indigo-950 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-violet-600" />
            <span>AI 智能建站与增量微调</span>
          </h3>
          <Link
            href={`/dashboard/settings?returnTo=${encodeURIComponent(
              `/dashboard/sites/${siteId}?tab=AI`
            )}`}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline"
          >
            <Cpu className="w-3 h-3" />
            <span>{aiSummary.model} · 切换模型</span>
          </Link>
        </div>
        <p className="text-xs text-indigo-900/75 leading-relaxed">
          当前绑定：{aiSummary.providerName}。支持保留现有内容做局部迭代，也可一键推倒重做；结果先在右侧预览，不满意可随时撤销。
        </p>
      </div>

      <PassBillingHint
        passState={passState}
        aiSource={aiSummary.source}
        refreshing={refreshingPass}
        onRefresh={() => onRefreshPass?.()}
        settingsHref={`/dashboard/settings?returnTo=${encodeURIComponent(
          `/dashboard/sites/${siteId}?tab=AI`
        )}`}
      />

      {/* 增量微调 vs 推倒重做 */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-700">
          修改方式
        </label>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            onClick={() => setAiEditMode("REFINE")}
            className={`py-2.5 px-3 rounded-xl border font-semibold transition flex items-center justify-center gap-1.5 ${
              aiEditMode === "REFINE"
                ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                : "border-slate-200 text-slate-600 hover:border-slate-300"
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>基于当前站点微调</span>
          </button>
          <button
            type="button"
            onClick={() => setAiEditMode("CREATE")}
            className={`py-2.5 px-3 rounded-xl border font-semibold transition flex items-center justify-center gap-1.5 ${
              aiEditMode === "CREATE"
                ? "border-violet-600 bg-violet-50 text-violet-700"
                : "border-slate-200 text-slate-600 hover:border-slate-300"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>从零全新重塑</span>
          </button>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {aiEditMode === "REFINE"
            ? "告诉 AI 想修改或补充哪些地方 *"
            : "描述你想重新生成的子网站需求 *"}
        </label>
        <textarea
          rows={4}
          value={aiPrompt}
          onChange={(e) => setAiPrompt(e.target.value)}
          placeholder={
            aiEditMode === "REFINE"
              ? "例如：保留我的联系方式和商品清单，把首屏主标题改得更有高级感，并切换为森系深色风格..."
              : "例如：帮我改成一家露营装备租赁俱乐部的官网，森林绿自然风格，展示4款热门帐篷套餐与周末活动..."
          }
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs leading-relaxed outline-none focus:border-indigo-500"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {suggestions.map((tip) => (
            <button
              key={tip}
              type="button"
              onClick={() =>
                setAiPrompt(aiPrompt.trim() ? `${aiPrompt.trim()}；${tip}` : tip)
              }
              className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 hover:border-violet-300 hover:bg-violet-50/70 text-slate-600 hover:text-violet-700 transition text-left"
            >
              + {tip}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-700">
          输出格式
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
            可编辑模板配置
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
            独立 HTML 源码
          </button>
        </div>
      </div>

      <button
        type="button"
        disabled={aiLoading}
        onClick={onGenerate}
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
            : aiEditMode === "REFINE"
            ? "流式应用 AI 增量微调"
            : "立即调用大模型全新生成"}
        </span>
      </button>

      {canUndoAi && !aiLoading && (
        <button
          type="button"
          onClick={onUndoAi}
          className="w-full py-2.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100/70 text-amber-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>撤销上次 AI 生成（恢复到生成前内容）</span>
        </button>
      )}
    </div>
  );
}
