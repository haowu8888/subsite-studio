"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  ExternalLink,
  Flag,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { reportReasonLabel } from "@/lib/report-reasons";
import type { AdminReportItem } from "@/lib/site-reports";

interface AdminReportsClientProps {
  initialReports: AdminReportItem[];
}

type StatusFilter = "OPEN" | "ALL";

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  OPEN: { label: "待处理", className: "bg-amber-50 text-amber-700 border-amber-200" },
  RESOLVED: { label: "已处理", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  DISMISSED: { label: "已忽略", className: "bg-slate-100 text-slate-600 border-slate-200" },
};

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  // 固定时区，避免服务端和浏览器时区不同导致水合不一致
  return d.toLocaleString("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AdminReportsClient({ initialReports }: AdminReportsClientProps) {
  const [reports, setReports] = useState<AdminReportItem[]>(initialReports);
  const [filter, setFilter] = useState<StatusFilter>("OPEN");
  const [busyId, setBusyId] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const openCount = useMemo(
    () => reports.filter((r) => r.status === "OPEN").length,
    [reports]
  );
  const visible = useMemo(
    () => (filter === "OPEN" ? reports.filter((r) => r.status === "OPEN") : reports),
    [reports, filter]
  );

  async function refreshList() {
    setRefreshing(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/reports");
      const data = await res.json();
      if (res.ok && Array.isArray(data.reports)) {
        setReports(data.reports);
      } else {
        setFeedback({ type: "error", text: data.error || "刷新列表失败" });
      }
    } catch {
      setFeedback({ type: "error", text: "网络异常，刷新失败" });
    } finally {
      setRefreshing(false);
    }
  }

  async function handleStatus(target: AdminReportItem, action: "resolve" | "dismiss" | "reopen") {
    setBusyId(target.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/reports/${target.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok || !data.report) {
        setFeedback({ type: "error", text: data.error || "操作失败" });
      } else {
        setReports((prev) => prev.map((r) => (r.id === target.id ? data.report : r)));
      }
    } catch {
      setFeedback({ type: "error", text: "网络请求失败，请重试" });
    } finally {
      setBusyId("");
    }
  }

  async function handleSuspend(target: AdminReportItem, suspended: boolean) {
    let reason = "";
    if (suspended) {
      const input = window.prompt(
        `下线站点「${target.site.name}」，访客将无法访问。请填写下线原因（站主可见）：`,
        reportReasonLabel(target.reason)
      );
      if (input === null) return;
      reason = input.trim();
    } else if (!window.confirm(`确定恢复站点「${target.site.name}」吗？`)) {
      return;
    }

    setBusyId(target.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/sites/${target.site.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ suspended, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "操作失败" });
        return;
      }
      // 下线会把该站所有待处理举报标为已处理
      setReports((prev) =>
        prev.map((r) =>
          r.site.id === target.site.id
            ? {
                ...r,
                status: suspended && r.status === "OPEN" ? "RESOLVED" : r.status,
                site: { ...r.site, suspended, suspendReason: data.suspendReason ?? "" },
              }
            : r
        )
      );
      setFeedback({
        type: "success",
        text: suspended
          ? `已下线「${target.site.name}」，相关举报已标记为已处理`
          : `已恢复「${target.site.name}」`,
      });
    } catch {
      setFeedback({ type: "error", text: "网络请求失败，请重试" });
    } finally {
      setBusyId("");
    }
  }

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-2 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回我的控制台</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              举报处理中心
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              管理员专属
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            访客在子站左下角提交的举报会出现在这里；下线后访客无法访问，站主也不能自行恢复
          </p>
        </div>

        <button
          type="button"
          onClick={refreshList}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 text-sm font-semibold shadow-sm transition disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
          <span>刷新列表</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`mb-5 p-3.5 rounded-2xl border text-xs sm:text-sm font-medium ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm mb-5 flex flex-wrap items-center gap-2">
        {(
          [
            { key: "OPEN", label: `待处理 (${openCount})` },
            { key: "ALL", label: `全部 (${reports.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
              filter === tab.key
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden">
        {visible.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            <Flag className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-slate-700">暂无举报记录</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {visible.map((item) => {
              const badge = STATUS_BADGE[item.status] ?? STATUS_BADGE.OPEN;
              const isBusy = busyId === item.id;
              return (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-slate-50/70 transition"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-xl shrink-0">
                      {item.site.favicon || "🚀"}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 truncate">{item.site.name}</span>
                        <a
                          href={`/s/${item.site.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-500"
                        >
                          /{item.site.slug}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${badge.className}`}>
                          {badge.label}
                        </span>
                        {item.site.suspended && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            站点已下线
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-slate-700 mt-1.5">
                        <span className="font-semibold text-rose-600">
                          {reportReasonLabel(item.reason)}
                        </span>
                        {item.detail && <span className="text-slate-600">：{item.detail}</span>}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 mt-1.5">
                        <span>举报时间：{formatDate(item.createdAt)}</span>
                        {item.contact && <span>举报人联系方式：{item.contact}</span>}
                        <span>
                          站主：{item.site.ownerName}（{item.site.ownerEmail}）
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {item.site.suspended ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSuspend(item, false)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:border-emerald-300 text-slate-700 text-xs font-semibold transition disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>恢复站点</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSuspend(item, true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition disabled:opacity-50"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>下线站点</span>
                      </button>
                    )}
                    {item.status === "OPEN" ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatus(item, "resolve")}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>标为已处理</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatus(item, "dismiss")}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500 text-xs font-semibold transition disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>忽略</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatus(item, "reopen")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500 text-xs font-semibold transition disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>重新打开</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
