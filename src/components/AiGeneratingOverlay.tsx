"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Cpu, Loader2, Sparkles, X } from "lucide-react";

interface AiGeneratingOverlayProps {
  open: boolean;
  modelName?: string;
  outputMode?: "TEMPLATE" | "CUSTOM_HTML";
  prompt?: string;
  finalizingText?: string;
  streamChars?: number;
  streamPreview?: string;
  onCancel?: () => void;
}

const GENERATION_STAGES = [
  { thresholdSec: 0, label: "连接大模型接口并提交建站指令" },
  { thresholdSec: 2.5, label: "理解行业场景、规划页面版式与主题色彩" },
  { thresholdSec: 7.5, label: "撰写核心模块文案、视觉结构与交互细节" },
  { thresholdSec: 16, label: "校验生成数据并组装响应式子网站页面" },
];

export function AiGeneratingOverlay({
  open,
  modelName = "AI 大模型",
  outputMode = "TEMPLATE",
  prompt = "",
  finalizingText = "",
  streamChars = 0,
  streamPreview = "",
  onCancel,
}: AiGeneratingOverlayProps) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!open) {
      setElapsedMs(0);
      return;
    }
    const start = Date.now();
    const timer = setInterval(() => {
      setElapsedMs(Date.now() - start);
    }, 100);
    return () => clearInterval(timer);
  }, [open]);

  if (!open) return null;

  const elapsedSec = elapsedMs / 1000;

  // 若有真实流式字符数，结合目标体量给出更精准的进度
  const expectedChars = outputMode === "CUSTOM_HTML" ? 7500 : 2200;
  const streamProgress =
    streamChars > 0
      ? Math.min(95, Math.round(12 + 83 * (1 - Math.exp(-streamChars / (expectedChars * 0.6)))))
      : Math.min(94, Math.round(8 + 86 * (1 - Math.exp(-elapsedSec / 14))));
  const progressPercent = finalizingText ? 98 : streamProgress;

  let currentStageIdx = 0;
  for (let i = 0; i < GENERATION_STAGES.length; i++) {
    if (elapsedSec >= GENERATION_STAGES[i].thresholdSec) {
      currentStageIdx = i;
    }
  }
  if (streamChars > 100 && currentStageIdx < 2) {
    currentStageIdx = 2;
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white border border-slate-200/90 rounded-3xl p-7 sm:p-8 shadow-2xl overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-500 animate-pulse" />

        <div className="flex items-center justify-between mb-6">
          <div className="relative w-14 h-14 flex items-center justify-center">
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-indigo-500 via-violet-500 to-sky-400 opacity-20 animate-ping" />
            <div className="absolute inset-0 rounded-2xl border-2 border-indigo-500/30 border-t-indigo-600 animate-spin" />
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-md">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
          </div>

          <div className="text-right">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 font-mono text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-indigo-600 animate-ping" />
              <span>已耗时 {elapsedSec.toFixed(1)}s</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-end gap-1">
              <Cpu className="w-3 h-3" />
              <span className="truncate max-w-[180px]">{modelName}</span>
            </div>
          </div>
        </div>

        <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
          {finalizingText || "AI 正在全力生成你的专属子站..."}
        </h3>
        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
          模式：
          {outputMode === "CUSTOM_HTML"
            ? "独立单页 HTML 源码（流式实时输出中）"
            : "结构化高颜值模板（流式实时输出中）"}
        </p>

        {prompt && (
          <div className="mt-3.5 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-600 line-clamp-2">
            <span className="font-semibold text-slate-800">需求：</span>
            {prompt}
          </div>
        )}

        {/* 动态百分比进度条 + 实时流式输出字数 */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
            <span className="text-indigo-600">
              {streamChars > 0
                ? `已流式接收 ${streamChars.toLocaleString()} 字符`
                : "生成进度"}
            </span>
            <span className="font-mono text-slate-600">{progressPercent}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* 实时流式输出片段预览 */}
        {streamPreview && !finalizingText && (
          <div className="mt-3 px-3 py-2 rounded-xl bg-slate-950 text-emerald-300 font-mono text-[11px] leading-relaxed truncate">
            {streamPreview}
          </div>
        )}

        {/* 分阶段步骤清单 */}
        <div className="mt-5 space-y-2.5 pt-4 border-t border-slate-100">
          {GENERATION_STAGES.map((stage, idx) => {
            const isDone = finalizingText ? true : idx < currentStageIdx;
            const isCurrent = !finalizingText && idx === currentStageIdx;

            return (
              <div
                key={idx}
                className={`flex items-center gap-2.5 text-xs transition ${
                  isDone
                    ? "text-emerald-600 font-medium"
                    : isCurrent
                    ? "text-indigo-700 font-bold"
                    : "text-slate-400"
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : isCurrent ? (
                  <Loader2 className="w-4 h-4 text-indigo-600 animate-spin shrink-0" />
                ) : (
                  <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0 inline-block" />
                )}
                <span>{stage.label}</span>
              </div>
            );
          })}
        </div>

        {onCancel && !finalizingText && (
          <div className="mt-6 pt-4 border-t border-slate-100 flex justify-center">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
            >
              <X className="w-3.5 h-3.5" />
              <span>取消本次生成</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
