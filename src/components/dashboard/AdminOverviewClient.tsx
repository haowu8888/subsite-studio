"use client";

import React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Ban,
  Coins,
  ExternalLink,
  Eye,
  Flag,
  Globe2,
  Inbox,
  ShieldCheck,
  Users,
} from "lucide-react";

interface OverviewData {
  kpis: {
    totalUsers: number;
    totalSites: number;
    publishedSites: number;
    suspendedSites: number;
    totalViews: number;
    totalLeads: number;
    openReports: number;
    aiCallsCount: number;
    pointsConsumed: number;
    pointsRefunded: number;
  };
  trend14d: Array<{ day: string; views: number; leads: number }>;
  topSites: Array<{
    id: string;
    name: string;
    slug: string;
    favicon: string;
    views: number;
    leadsCount: number;
    published: boolean;
    suspended: boolean;
    ownerName: string;
  }>;
  auditLogs: Array<{
    id: string;
    adminName: string;
    action: string;
    targetType: string;
    targetId: string;
    detail: string;
    createdAt: string;
  }>;
}

const ACTION_LABELS: Record<string, string> = {
  SUSPEND_SITE: "下线站点",
  RESTORE_SITE: "恢复站点",
  REPORT_RESOLVE: "处理举报",
  REPORT_DISMISS: "忽略举报",
  REPORT_REOPEN: "重开举报",
  UPDATE_AI_BILLING: "调整点数计费",
};

export function AdminOverviewClient({ data }: { data: OverviewData }) {
  const { kpis, trend14d, topSites, auditLogs } = data;
  const maxViews = Math.max(1, ...trend14d.map((d) => d.views));

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-2 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>返回我的控制台</span>
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                平台运营概览
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                管理员专属
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              实时监控全站用户、子站流量趋势、AI 点数消耗与管理员审计记录
            </p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <Link
              href="/dashboard/admin/sites"
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 transition"
            >
              站点管理
            </Link>
            <Link
              href="/dashboard/admin/reports"
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 transition"
            >
              举报处理 ({kpis.openReports})
            </Link>
            <Link
              href="/dashboard/settings?tab=platform"
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition"
            >
              平台模型与计费
            </Link>
          </div>
        </div>
      </div>

      {/* KPI 卡片矩阵 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
          <div className="text-xs font-medium text-slate-500 flex items-center justify-between">
            <span>注册用户</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
            {kpis.totalUsers}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
          <div className="text-xs font-medium text-slate-500 flex items-center justify-between">
            <span>全站子网站</span>
            <Globe2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
            {kpis.totalSites}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            在线 {kpis.publishedSites} · 下线 {kpis.suspendedSites}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
          <div className="text-xs font-medium text-slate-500 flex items-center justify-between">
            <span>累计浏览 / 留言</span>
            <Eye className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
            {kpis.totalViews.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
            <Inbox className="w-3 h-3" /> 累计留言 {kpis.totalLeads} 条
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
          <div className="text-xs font-medium text-slate-500 flex items-center justify-between">
            <span>平台 AI 扣点</span>
            <Coins className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-700 mt-2 tabular-nums">
            {kpis.pointsConsumed} 点
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            调用 {kpis.aiCallsCount} 次 · 退回 {kpis.pointsRefunded} 点
          </div>
        </div>
      </div>

      {/* 近 14 天全站流量趋势 */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              近 14 天全站浏览与留言趋势
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            日峰值 {maxViews} PV
          </span>
        </div>
        <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1.5 items-end h-32 pt-2">
          {trend14d.map((d) => {
            const pct = d.views ? Math.max(8, Math.round((d.views / maxViews) * 100)) : 2;
            return (
              <div
                key={d.day}
                title={`${d.day}：浏览 ${d.views} · 留言 ${d.leads}`}
                className="flex flex-col items-center gap-1 h-full justify-end"
              >
                <div
                  className={`w-full rounded-t-md transition ${
                    d.views > 0 ? "bg-indigo-500 hover:bg-indigo-600" : "bg-slate-100"
                  }`}
                  style={{ height: `${pct}%` }}
                />
                <span className="text-[10px] text-slate-400 font-mono">
                  {d.day.slice(8)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 热门站点 + 审计日志双栏 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">全站热门子站 TOP 8</h2>
            <Link
              href="/dashboard/admin/sites"
              className="text-xs text-indigo-600 hover:underline font-semibold"
            >
              管理全部 →
            </Link>
          </div>
          {topSites.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">暂无站点数据</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {topSites.map((s) => (
                <div
                  key={s.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-lg">{s.favicon || "🚀"}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`/s/${s.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-bold text-slate-900 hover:text-indigo-600 truncate inline-flex items-center gap-1"
                        >
                          <span className="truncate">{s.name}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 opacity-50" />
                        </a>
                        {s.suspended && (
                          <Ban className="w-3 h-3 text-rose-500 shrink-0" />
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        /{s.slug} · {s.ownerName}
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-[11px] font-mono text-slate-600 shrink-0 tabular-nums">
                    <div className="font-bold">{s.views} PV</div>
                    <div className="text-slate-400">{s.leadsCount} 留言</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Flag className="w-4 h-4 text-indigo-500" />
              <span>管理员操作审计日志</span>
            </h2>
            <span className="text-[11px] text-slate-400">最近 25 条</span>
          </div>
          {auditLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              暂无管理操作记录。下线/恢复站点、处理举报或修改计费后会留痕于此。
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {auditLogs.map((log) => (
                <div key={log.id} className="px-5 py-3 text-xs space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">
                      {log.adminName} ·{" "}
                      <span className="text-indigo-600">
                        {ACTION_LABELS[log.action] || log.action}
                      </span>
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {new Date(log.createdAt).toLocaleString("zh-CN", {
                        timeZone: "Asia/Shanghai",
                      })}
                    </span>
                  </div>
                  <p className="text-slate-500 leading-relaxed">{log.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
