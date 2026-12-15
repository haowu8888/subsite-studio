"use client";

import Link from "next/link";
import { Coins, ExternalLink, RefreshCw, Sparkles } from "lucide-react";
import type { PassUiState } from "@/lib/pass/ui";

interface PassBillingHintProps {
  passState: PassUiState | null;
  aiSource: "user" | "platform";
  refreshing: boolean;
  onRefresh: () => void;
  settingsHref: string;
}

export function PassBillingHint({
  passState,
  aiSource,
  refreshing,
  onRefresh,
  settingsHref,
}: PassBillingHintProps) {
  if (!passState?.enabled) return null;

  if (aiSource === "user") {
    return (
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/80 rounded-xl px-3 py-2">
        <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span>当前使用你自己的 AI 模型配置，不消耗通行证点数。</span>
      </div>
    );
  }

  if (passState.pointCost <= 0) {
    return (
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/80 rounded-xl px-3 py-2">
        <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span>当前平台默认模型免费使用，不消耗通行证点数。</span>
      </div>
    );
  }

  const insufficient = passState.balance < passState.pointCost;

  return (
    <div
      className={`rounded-xl border px-3.5 py-2.5 text-xs space-y-2 ${
        insufficient
          ? "bg-amber-50 border-amber-200 text-amber-900"
          : "bg-white/80 border-violet-200/80 text-slate-700"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 font-medium">
          <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>
            平台默认模型每次生成消耗{" "}
            <strong className="tabular-nums">{passState.pointCost}</strong>{" "}
            点（失败自动退回），当前余额{" "}
            <strong className="tabular-nums">{passState.balance}</strong> 点
          </span>
        </div>

        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-indigo-600 disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3 h-3 ${refreshing ? "animate-spin" : ""}`}
            />
            <span>刷新余额</span>
          </button>
          {passState.links && (
            <a
              href={passState.links.shopUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:underline"
            >
              <span>充值 / 兑换</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {insufficient && (
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-amber-200/70 text-[11px]">
          <span className="text-amber-800">当前点数不足，你可以：</span>
          {passState.links && (
            <a
              href={passState.links.shopUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold transition"
            >
              <span>去通行证充值</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
          <Link
            href={settingsHref}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100/60 font-semibold transition"
          >
            <span>或配置自有 AI 模型（免费）</span>
          </Link>
        </div>
      )}
    </div>
  );
}
