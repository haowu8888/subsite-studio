"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Coins,
  ExternalLink,
  Info,
  Loader2,
  Save,
  ShieldCheck,
} from "lucide-react";
import type { PassLinks } from "@/lib/pass/config";

interface PlatformBillingPanelProps {
  initialPoints: number;
  passEnabled: boolean;
  passLinks: PassLinks | null;
  onPointsChange?: (points: number) => void;
}

const POINT_PRESETS = [
  { value: 0, label: "免费体验", desc: "0 点/次" },
  { value: 1, label: "标准档", desc: "1 点/次" },
  { value: 2, label: "常规档", desc: "2 点/次" },
  { value: 3, label: "进阶档", desc: "3 点/次" },
  { value: 5, label: "高配模型", desc: "5 点/次" },
  { value: 10, label: "旗舰模型", desc: "10 点/次" },
];

export function PlatformBillingPanel({
  initialPoints,
  passEnabled,
  passLinks,
  onPointsChange,
}: PlatformBillingPanelProps) {
  const [savedPoints, setSavedPoints] = useState(initialPoints);
  const [pointsInput, setPointsInput] = useState(String(initialPoints));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/ai/billing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pointsPerGenerate: Number(pointsInput) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error || "保存失败" });
      } else {
        const next = Number(data.pointsPerGenerate);
        setSavedPoints(next);
        setPointsInput(String(next));
        onPointsChange?.(next);
        setFeedback({
          type: "ok",
          text:
            next === 0
              ? "✅ 已保存：平台默认模型当前设为免费（0 点/次），立即生效。"
              : `✅ 已保存：平台默认模型每次生成消耗 ${next} 点，立即生效。`,
        });
      }
    } catch {
      setFeedback({ type: "err", text: "网络异常，保存失败，请重试" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-7">
      {/* 头部 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Coins className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              每次 AI 生成消耗通行证点数
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              独立控制平台默认模型的单次计费标准，修改保存后立即对全站生效，无需修改模型或重启服务
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold shrink-0">
          <CheckCircle2 className="w-4 h-4 text-amber-600" />
          <span>
            {savedPoints === 0 ? "当前：免费 (0 点/次)" : `当前：${savedPoints} 点 / 次`}
          </span>
        </div>
      </div>

      {!passEnabled && (
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-600 text-xs leading-relaxed flex items-start gap-2.5">
          <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <span>
            当前站点尚未启用 Haowu 通行证（未配置{" "}
            <code className="font-mono">PASS_URL / PASS_CLIENT_ID / PASS_CLIENT_SECRET</code>
            ），因此平台默认模型按「每人每天 10 次」免费运行。你仍可提前设置点数，待接入通行证后将自动按此标准计费。
          </span>
        </div>
      )}

      {/* 快捷档位 */}
      <div>
        <label className="block text-sm font-bold text-slate-800 mb-3">
          快捷选择消耗档位
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {POINT_PRESETS.map((preset) => {
            const selected = Number(pointsInput) === preset.value && pointsInput !== "";
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() => {
                  setPointsInput(String(preset.value));
                  setFeedback(null);
                }}
                className={`p-3.5 rounded-2xl border text-left transition ${
                  selected
                    ? "border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/15"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="font-bold text-sm text-slate-900">
                  {preset.label}
                </div>
                <div className="text-xs font-mono text-amber-700 mt-0.5">
                  {preset.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 自定义输入表单 */}
      <form onSubmit={handleSave} className="space-y-6">
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-2">
            自定义每次生成消耗点数（0 – 10000 整数）*
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="number"
              min={0}
              max={10000}
              step={1}
              required
              value={pointsInput}
              onChange={(e) => setPointsInput(e.target.value)}
              className="w-40 px-4 py-2.5 rounded-xl border border-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none text-base font-mono font-semibold tabular-nums"
            />
            <span className="text-sm font-medium text-slate-600">点 / 次</span>
          </div>
        </div>

        {/* 计费规则说明 */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs text-slate-600 leading-relaxed">
          <div className="font-semibold text-slate-800 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <span>计费与退费规则</span>
          </div>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              仅对使用「平台默认模型」发起 AI 建站或编辑器 AI 重塑的用户生效；生成失败或超时会自动按幂等键原数退回点数。
            </li>
            <li>
              设为 <code className="font-mono font-semibold">0</code> 表示免费开放平台默认模型（此时沿用每人每天 10 次防刷限额）。
            </li>
            <li>
              用户自己在「AI 模型配置」填写了自有 API Key 时，始终不消耗通行证点数。
            </li>
          </ul>
          {passEnabled && passLinks && (
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <a
                href={`${passLinks.centerUrl}admin#products`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
              >
                <span>前往通行证后台配置点数商品</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={passLinks.shopUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:underline"
              >
                <span>查看用户充值页面</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>

        {feedback && (
          <div
            className={`p-4 rounded-2xl border text-xs sm:text-sm font-medium leading-relaxed ${
              feedback.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-700"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="flex items-center justify-end pt-4 border-t border-slate-100">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>保存计费设置</span>
          </button>
        </div>
      </form>
    </div>
  );
}
