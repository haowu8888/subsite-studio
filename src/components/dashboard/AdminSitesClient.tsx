"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Ban,
  ExternalLink,
  Flag,
  Globe2,
  Loader2,
  Lock,
  RotateCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import type { AdminSiteItem, AdminSiteList } from "@/lib/admin-sites";

interface AdminSitesClientProps {
  initial: AdminSiteList;
}

type StatusFilter = "all" | "suspended";

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  // 固定时区，避免服务端和浏览器时区不同导致水合不一致
  return d.toLocaleString("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export function AdminSitesClient({ initial }: AdminSitesClientProps) {
  const [list, setList] = useState<AdminSiteList>(initial);
  const [keyword, setKeyword] = useState("");
  const [query, setQuery] = useState({ q: "", status: "all" as StatusFilter, page: 1 });
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const totalPages = Math.max(1, Math.ceil(list.total / list.pageSize));

  async function load(next: typeof query) {
    setLoading(true);
    setFeedback(null);
    try {
      const params = new URLSearchParams({ q: next.q, status: next.status, page: String(next.page) });
      const res = await fetch(`/api/admin/sites?${params}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.sites)) {
        setList(data);
        setQuery(next);
      } else {
        setFeedback({ type: "error", text: data.error || "加载站点列表失败" });
      }
    } catch {
      setFeedback({ type: "error", text: "网络异常，加载失败" });
    } finally {
      setLoading(false);
    }
  }

  async function handleSuspend(site: AdminSiteItem, suspended: boolean) {
    let reason = "";
    if (suspended) {
      const input = window.prompt(
        `下线站点「${site.name}」，访客将无法访问，站主也不能自行恢复。请填写下线原因（站主可见）：`,
        "违反平台使用规范"
      );
      if (input === null) return;
      reason = input.trim();
    } else if (!window.confirm(`确定恢复站点「${site.name}」吗？`)) {
      return;
    }

    setBusyId(site.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/sites/${site.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ suspended, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "操作失败" });
        return;
      }
      setList((prev) => ({
        ...prev,
        sites: prev.sites.map((s) =>
          s.id === site.id
            ? {
                ...s,
                suspended,
                suspendReason: data.suspendReason ?? "",
                // 下线会把该站待处理举报一并标为已处理
                openReports: suspended ? 0 : s.openReports,
              }
            : s
        ),
      }));
      setFeedback({
        type: "success",
        text: suspended ? `已下线「${site.name}」` : `已恢复「${site.name}」`,
      });
    } catch {
      setFeedback({ type: "error", text: "网络请求失败，请重试" });
    } finally {
      setBusyId("");
    }
  }

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="mb-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-2 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>返回我的控制台</span>
        </Link>
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">站点管理</h1>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <ShieldCheck className="w-3.5 h-3.5" />
            管理员专属
          </span>
        </div>
        <p className="text-sm text-slate-500 mt-1">
          平台上的全部子站；可直接下线违规站点，下线后访客无法访问，站主也不能自行恢复
        </p>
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

      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm mb-5 flex flex-col sm:flex-row sm:items-center gap-3">
        <form
          className="flex-1 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            load({ ...query, q: keyword, page: 1 });
          }}
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索站名、子域名、站主昵称或邮箱"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition disabled:opacity-50"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>搜索</span>
          </button>
        </form>
        <div className="flex items-center gap-2">
          {(
            [
              { key: "all", label: "全部站点" },
              { key: "suspended", label: "已下线" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              disabled={loading}
              onClick={() => load({ ...query, status: tab.key, page: 1 })}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                query.status === tab.key
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 text-xs text-slate-500">
          共 {list.total} 个站点
        </div>
        {list.sites.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            <Globe2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-slate-700">没有找到站点</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {list.sites.map((site) => {
              const isBusy = busyId === site.id;
              return (
                <div
                  key={site.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-xl shrink-0">
                      {site.favicon || "🚀"}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 truncate">{site.name}</span>
                        <a
                          href={`/s/${site.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-500"
                        >
                          /{site.slug}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        {site.suspended ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            已下线
                          </span>
                        ) : site.published ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            已发布
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                            草稿
                          </span>
                        )}
                        {site.hasPassword && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            <Lock className="w-3 h-3" />
                            密码访问
                          </span>
                        )}
                        {site.openReports > 0 && (
                          <Link
                            href="/dashboard/admin/reports"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100"
                          >
                            <Flag className="w-3 h-3" />
                            {site.openReports} 条待处理举报
                          </Link>
                        )}
                      </div>
                      {site.suspended && (
                        <div className="text-xs text-rose-600 mt-1">
                          下线原因：{site.suspendReason || "未填写"}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 mt-1.5">
                        <span>
                          站主：{site.ownerName}（{site.ownerEmail}）
                        </span>
                        <span>访问 {site.views}</span>
                        <span>创建于 {formatDate(site.createdAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {site.suspended ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSuspend(site, false)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:border-emerald-300 text-slate-700 text-xs font-semibold transition disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>恢复站点</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSuspend(site, true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition disabled:opacity-50"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>下线站点</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              第 {list.page} / {totalPages} 页
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={loading || list.page <= 1}
                onClick={() => load({ ...query, page: list.page - 1 })}
                className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold disabled:opacity-40"
              >
                上一页
              </button>
              <button
                type="button"
                disabled={loading || list.page >= totalPages}
                onClick={() => load({ ...query, page: list.page + 1 })}
                className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold disabled:opacity-40"
              >
                下一页
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
