"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Coins,
  Cpu,
  ReceiptText,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import type { PassLinks } from "@/lib/pass/config";
import {
  AiSettingsClient,
  type EnvFallbackSummary,
  type SavedAiConfigSummary,
} from "./AiSettingsClient";
import { PlatformBillingPanel } from "./PlatformBillingPanel";
import { PointsLedgerPanel } from "./PointsLedgerPanel";

export type SettingsTabKey = "personal" | "ledger" | "platform" | "billing";

interface SettingsWorkbenchClientProps {
  isAdmin: boolean;
  initialTab: SettingsTabKey;
  returnTo?: string;
  passEnabled: boolean;
  passLinks: PassLinks | null;
  initialUserConfig: SavedAiConfigSummary | null;
  initialPlatformConfig: SavedAiConfigSummary | null;
  platformEnvFallback: EnvFallbackSummary | null;
  initialPointCost: number;
}

interface SidebarItem {
  key: SettingsTabKey;
  label: string;
  subtitle: string;
  icon: LucideIcon;
  badge?: string;
}

export function SettingsWorkbenchClient({
  isAdmin,
  initialTab,
  returnTo,
  passEnabled,
  passLinks,
  initialUserConfig,
  initialPlatformConfig,
  platformEnvFallback,
  initialPointCost,
}: SettingsWorkbenchClientProps) {
  const [activeTab, setActiveTab] = useState<SettingsTabKey>(() => {
    if (initialTab === "ledger" && passEnabled) return "ledger";
    if (isAdmin && (initialTab === "platform" || initialTab === "billing")) {
      return initialTab;
    }
    return "personal";
  });
  const [userConfig, setUserConfig] = useState<SavedAiConfigSummary | null>(
    initialUserConfig
  );
  const [platformConfig, setPlatformConfig] =
    useState<SavedAiConfigSummary | null>(initialPlatformConfig);
  const [pointCost, setPointCost] = useState(initialPointCost);

  function selectTab(next: SettingsTabKey) {
    setActiveTab(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (next === "personal") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", next);
      }
      window.history.replaceState(null, "", url.pathname + url.search);
    }
  }

  const sidebarItems: SidebarItem[] = [
    {
      key: "personal",
      label: "AI 模型配置",
      subtitle: userConfig
        ? userConfig.model
        : passEnabled
        ? "未配置 · 自有模型不扣点"
        : "配置个人专属模型",
      icon: Cpu,
      badge: userConfig ? "已配" : undefined,
    },
    ...(passEnabled
      ? [
          {
            key: "ledger" as const,
            label: "点数账单",
            subtitle: "查看 AI 扣点与退回明细",
            icon: ReceiptText,
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            key: "platform" as const,
            label: "平台模型",
            subtitle: platformConfig
              ? platformConfig.model
              : platformEnvFallback
              ? `环境变量：${platformEnvFallback.model}`
              : "未配置全站默认模型",
            icon: Sparkles,
            badge: platformConfig || platformEnvFallback ? "已配" : undefined,
          },
          {
            key: "billing" as const,
            label: "每次消耗点数",
            subtitle: passEnabled
              ? pointCost === 0
                ? "当前免费 (0 点/次)"
                : `平台模型 ${pointCost} 点 / 次`
              : "未启用通行证",
            icon: Coins,
            badge: passEnabled ? `${pointCost}点` : undefined,
          },
        ]
      : []),
  ];

  const hasReadyModel = Boolean(userConfig || platformConfig || platformEnvFallback);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* 顶部返回栏 */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <Link
          href={returnTo || "/dashboard"}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{returnTo ? "返回建站页面" : "返回我的控制台"}</span>
        </Link>

        {hasReadyModel && returnTo && (
          <a
            href={returnTo}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition"
          >
            <span>配置已就绪，继续 AI 建站</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        )}
      </div>

      {/* 左侧导航 + 右侧内容 */}
      <div className="grid grid-cols-1 lg:grid-cols-[248px_1fr] gap-6 items-start">
        <aside className="bg-white border border-slate-200 rounded-3xl p-3 shadow-sm lg:sticky lg:top-24">
          <div className="px-3 pt-2 pb-3 border-b border-slate-100 mb-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {isAdmin ? "模型与计费中心" : "AI 设置"}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {isAdmin
                ? "统一管理个人模型、平台默认模型与点数计费"
                : "配置个人 AI 模型接口"}
            </div>
          </div>

          <nav className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-1.5">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => selectTab(item.key)}
                  aria-current={isActive ? "page" : undefined}
                  className={`w-full flex items-start gap-3 px-3.5 py-3 rounded-2xl text-left transition ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80 shadow-xs"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      isActive
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm truncate">
                        {item.label}
                      </span>
                      {item.badge && (
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md shrink-0 ${
                            isActive
                              ? "bg-indigo-100 text-indigo-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>

        <section className="min-w-0">
          {activeTab === "personal" && (
            <AiSettingsClient
              key="personal"
              mode="user"
              embedded
              initialConfig={userConfig}
              returnTo={returnTo}
              passEnabled={passEnabled}
              onConfigChange={setUserConfig}
            />
          )}

          {passEnabled && activeTab === "ledger" && (
            <PointsLedgerPanel
              key="ledger"
              passEnabled={passEnabled}
              passLinks={passLinks}
            />
          )}

          {isAdmin && activeTab === "platform" && (
            <AiSettingsClient
              key="platform"
              mode="admin"
              embedded
              initialConfig={platformConfig}
              envFallback={platformEnvFallback}
              passEnabled={passEnabled}
              onConfigChange={setPlatformConfig}
            />
          )}

          {isAdmin && activeTab === "billing" && (
            <PlatformBillingPanel
              key="billing"
              initialPoints={pointCost}
              passEnabled={passEnabled}
              passLinks={passLinks}
              onPointsChange={setPointCost}
            />
          )}
        </section>
      </div>
    </main>
  );
}
