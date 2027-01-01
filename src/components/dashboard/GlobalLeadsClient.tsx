"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Copy,
  ExternalLink,
  Inbox,
  Loader2,
  Search,
  Trash2,
} from "lucide-react";

export interface GlobalLeadItem {
  id: string;
  siteId: string;
  siteName: string;
  siteSlug: string;
  siteFavicon: string;
  visitorName: string;
  visitorContact: string;
  message: string;
  read: boolean;
  createdAt: string;
}

interface SiteOption {
  id: string;
  name: string;
  favicon: string;
}

interface GlobalLeadsClientProps {
  initialLeads: GlobalLeadItem[];
  initialTotal: number;
  initialUnreadTotal: number;
  pageSize: number;
  sites: SiteOption[];
}

export function GlobalLeadsClient({
  initialLeads,
  initialTotal,
  initialUnreadTotal,
  pageSize,
  sites,
}: GlobalLeadsClientProps) {
  const [leads, setLeads] = useState<GlobalLeadItem[]>(initialLeads);
  const [total, setTotal] = useState(initialTotal);
  const [unreadTotal, setUnreadTotal] = useState(initialUnreadTotal);
  const [siteId, setSiteId] = useState("");
  const [status, setStatus] = useState<"all" | "unread">("all");
  const [keyword, setKeyword] = useState("");
  const [queryQ, setQueryQ] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function showMsg(type: "ok" | "err", text: string) {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 3000);
  }

  async function load(next: {
    siteId: string;
    status: "all" | "unread";
    q: string;
    page: number;
  }) {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (next.siteId) sp.set("siteId", next.siteId);
      if (next.status === "unread") sp.set("status", "unread");
      if (next.q) sp.set("q", next.q);
      sp.set("page", String(next.page));

      const res = await fetch(`/api/leads?${sp.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        showMsg("err", data.error || "加载留言失败");
        return;
      }
      setLeads(data.leads || []);
      setTotal(data.total || 0);
      setUnreadTotal(data.unreadTotal || 0);
      setSiteId(next.siteId);
      setStatus(next.status);
      setQueryQ(next.q);
      setPage(next.page);
    } catch {
      showMsg("err", "网络异常，加载失败");
    } finally {
      setLoading(false);
    }
  }

  async function toggleRead(lead: GlobalLeadItem) {
    const nextRead = !lead.read;
    setLeads((prev) =>
      prev.map((l) => (l.id === lead.id ? { ...l, read: nextRead } : l))
    );
    setUnreadTotal((u) => Math.max(0, u + (nextRead ? -1 : 1)));
    const res = await fetch(`/api/sites/${lead.siteId}/leads/${lead.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ read: nextRead }),
    });
    if (!res.ok) {
      setLeads((prev) =>
        prev.map((l) => (l.id === lead.id ? { ...l, read: !nextRead } : l))
      );
      setUnreadTotal((u) => Math.max(0, u + (nextRead ? 1 : -1)));
      showMsg("err", "更新状态失败");
    }
  }

  async function markAllRead() {
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ siteId }),
    });
    if (res.ok) {
      setLeads((prev) => prev.map((l) => ({ ...l, read: true })));
      setUnreadTotal(0);
      showMsg("ok", "已全部标记为已读");
    } else {
      showMsg("err", "操作失败，请重试");
    }
  }

  async function deleteLead(lead: GlobalLeadItem) {
    if (!window.confirm("确定删除这条留言吗？删除后无法恢复。")) return;
    const res = await fetch(`/api/sites/${lead.siteId}/leads/${lead.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setLeads((prev) => prev.filter((l) => l.id !== lead.id));
      setTotal((t) => Math.max(0, t - 1));
      if (!lead.read) setUnreadTotal((u) => Math.max(0, u - 1));
      showMsg("ok", "已删除该条留言");
    } else {
      showMsg("err", "删除失败");
    }
  }

  function copyContact(lead: GlobalLeadItem) {
    navigator.clipboard?.writeText(lead.visitorContact);
    setCopiedId(lead.id);
    setTimeout(() => setCopiedId(""), 2000);
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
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
              全部访客留言收件箱
            </h1>
            {unreadTotal > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-600 border border-rose-200">
                {unreadTotal} 条未读
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">
            一站式汇总你旗下所有子网站的访客咨询与预约线索
          </p>
        </div>

        {unreadTotal > 0 && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 text-xs sm:text-sm font-semibold self-start sm:self-auto transition"
          >
            <CheckCheck className="w-4 h-4 text-indigo-600" />
            <span>{siteId ? "该站全部标为已读" : "全部标为已读"}</span>
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`mb-5 p-3.5 rounded-2xl border text-xs sm:text-sm font-semibold ${
            feedback.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* 筛选栏 */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm mb-6 flex flex-col md:flex-row gap-3">
        <form
          className="flex-1 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            load({ siteId, status, q: keyword.trim(), page: 1 });
          }}
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索访客称呼、联系方式或留言内容..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-50"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>搜索</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={siteId}
            onChange={(e) =>
              load({ siteId: e.target.value, status, q: queryQ, page: 1 })
            }
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 outline-none"
          >
            <option value="">全部站点 ({sites.length})</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.favicon} {s.name}
              </option>
            ))}
          </select>

          <div className="inline-flex p-0.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold">
            {(
              [
                ["all", "全部"],
                ["unread", "仅看未读"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => load({ siteId, status: k, q: queryQ, page: 1 })}
                className={`px-3 py-1.5 rounded-lg transition ${
                  status === k
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 列表主体 */}
      <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 text-xs text-slate-500 flex items-center justify-between">
          <span>共 {total} 条留言</span>
          {siteId && (
            <a
              href={`/api/sites/${siteId}/leads/export`}
              className="text-indigo-600 hover:underline font-semibold"
            >
              导出当前站点 CSV
            </a>
          )}
        </div>

        {leads.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            <Inbox className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-slate-700">暂无符合条件的访客留言</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {leads.map((lead) => (
              <div
                key={lead.id}
                className={`p-5 transition ${
                  lead.read ? "bg-white" : "bg-indigo-50/35"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {!lead.read && (
                      <span
                        className="w-2 h-2 rounded-full bg-indigo-600 shrink-0"
                        aria-label="未读"
                      />
                    )}
                    <span className="font-bold text-sm text-slate-900">
                      {lead.visitorName}
                    </span>
                    <Link
                      href={`/dashboard/sites/${lead.siteId}?tab=LEADS`}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-700 transition"
                    >
                      <span>{lead.siteFavicon}</span>
                      <span className="truncate max-w-[140px]">{lead.siteName}</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </Link>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-slate-400">
                      {new Date(lead.createdAt).toLocaleString("zh-CN", {
                        timeZone: "Asia/Shanghai",
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleRead(lead)}
                      className="text-slate-500 hover:text-indigo-600 font-medium"
                    >
                      {lead.read ? "标为未读" : "标为已读"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteLead(lead)}
                      className="text-slate-400 hover:text-rose-600"
                      title="删除留言"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono text-indigo-600 mb-2">
                  <span>联系方式：{lead.visitorContact}</span>
                  <button
                    type="button"
                    onClick={() => copyContact(lead)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-sans text-[11px]"
                  >
                    {copiedId === lead.id ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedId === lead.id ? "已复制" : "复制"}</span>
                  </button>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap break-words">
                  {lead.message}
                </p>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              第 {page} / {totalPages} 页
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={loading || page <= 1}
                onClick={() => load({ siteId, status, q: queryQ, page: page - 1 })}
                className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold disabled:opacity-40"
              >
                上一页
              </button>
              <button
                type="button"
                disabled={loading || page >= totalPages}
                onClick={() => load({ siteId, status, q: queryQ, page: page + 1 })}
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
