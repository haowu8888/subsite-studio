"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { getSiteUrls } from "@/lib/domain";
import { getTemplateMeta, parseThemeConfig, THEME_PALETTES } from "@/lib/templates";
import {
  ArrowUpDown,
  Check,
  Code2,
  Coins,
  Copy,
  Cpu,
  Edit3,
  ExternalLink,
  Eye,
  Files,
  Flag,
  Globe,
  Globe2,
  Inbox,
  LayoutTemplate,
  Loader2,
  Lock,
  Plus,
  Power,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { PassUiState } from "@/lib/pass/ui";
import { usePassBalance } from "@/components/pass/usePassBalance";

interface SiteCardItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  favicon: string;
  mode: string;
  templateKey: string;
  themeConfig?: string;
  published: boolean;
  suspended: boolean;
  showInExplore: boolean;
  hasPassword?: boolean;
  views: number;
  leadsCount: number;
  unreadLeads: number;
  updatedAt: string;
}

interface DashboardClientProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  initialSites: SiteCardItem[];
  currentHost: string;
  aiSummary: {
    providerName: string;
    model: string;
    source: "user" | "platform";
  } | null;
  platformAiModel?: string | null;
  initialPass?: PassUiState | null;
  pendingApprovalCount?: number;
  openReportCount?: number;
}

export function DashboardClient({
  user,
  initialSites,
  currentHost,
  aiSummary,
  platformAiModel = null,
  initialPass,
  pendingApprovalCount = 0,
  openReportCount = 0,
}: DashboardClientProps) {
  const { passState, refreshing: refreshingPass, refresh: refreshPass } =
    usePassBalance(initialPass);
  const [sites, setSites] = useState<SiteCardItem[]>(initialSites);
  const [copiedKey, setCopiedKey] = useState<string>("");
  const [busyId, setBusyId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "LIVE" | "DRAFT">(
    "ALL"
  );
  const [sortBy, setSortBy] = useState<"updated" | "views" | "leads">("updated");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const totalViews = sites.reduce((acc, s) => acc + s.views, 0);
  const totalLeads = sites.reduce((acc, s) => acc + s.leadsCount, 0);
  const totalUnread = sites.reduce((acc, s) => acc + s.unreadLeads, 0);
  const publishedCount = sites.filter((s) => s.published).length;

  const filteredSites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = sites.filter((s) => {
      if (statusFilter === "LIVE" && !s.published) return false;
      if (statusFilter === "DRAFT" && s.published) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    });
    if (sortBy === "views") {
      return [...list].sort((a, b) => b.views - a.views);
    }
    if (sortBy === "leads") {
      return [...list].sort(
        (a, b) => b.unreadLeads - a.unreadLeads || b.leadsCount - a.leadsCount
      );
    }
    return list;
  }, [sites, searchQuery, statusFilter, sortBy]);

  function showNotice(type: "ok" | "err", text: string) {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 3500);
  }

  function copyUrl(key: string, url: string) {
    navigator.clipboard?.writeText(url);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  async function togglePublish(site: SiteCardItem) {
    setBusyId(site.id);
    try {
      const res = await fetch(`/api/sites/${site.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: !site.published }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSites((prev) =>
          prev.map((s) =>
            s.id === site.id ? { ...s, published: !s.published } : s
          )
        );
        showNotice(
          "ok",
          !site.published ? `「${site.name}」已公开上线` : `「${site.name}」已设为草稿`
        );
      } else {
        showNotice("err", data.error || "切换发布状态失败");
      }
    } catch {
      showNotice("err", "网络异常，操作失败");
    } finally {
      setBusyId("");
    }
  }

  async function duplicateSite(siteId: string) {
    setBusyId(siteId);
    try {
      const res = await fetch(`/api/sites/${siteId}/duplicate`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.site) {
        window.location.href = `/dashboard/sites/${data.site.id}`;
      } else {
        showNotice("err", data.error || "克隆站点失败");
      }
    } catch {
      showNotice("err", "网络异常，克隆失败");
    } finally {
      setBusyId("");
    }
  }

  async function deleteSite(site: SiteCardItem) {
    if (
      !window.confirm(
        `确定要彻底删除子网站「${site.name} (${site.slug})」吗？删除后该后缀将被释放。`
      )
    ) {
      return;
    }
    setBusyId(site.id);
    try {
      const res = await fetch(`/api/sites/${site.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSites((prev) => prev.filter((s) => s.id !== site.id));
        showNotice("ok", `已删除站点「${site.name}」`);
      } else {
        showNotice("err", data.error || "删除站点失败");
      }
    } catch {
      showNotice("err", "网络异常，删除失败");
    } finally {
      setBusyId("");
    }
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* 顶部欢迎栏 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              你好，{user.name} 👋
            </h1>
            {user.role === "ADMIN" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                管理员
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">
            在这里一键创建、编辑并分发你的专属二级域名与子路径网站
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user.role === "ADMIN" && !passState?.enabled && (
            <Link
              href="/dashboard/admin/users"
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border text-xs sm:text-sm font-semibold transition ${
                pendingApprovalCount > 0
                  ? "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100/80"
                  : "bg-white border-slate-200 text-slate-700 hover:border-indigo-300"
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              <span>
                {pendingApprovalCount > 0
                  ? `待审批账号 (${pendingApprovalCount})`
                  : "账号审批"}
              </span>
            </Link>
          )}
          {user.role === "ADMIN" && (
            <Link
              href="/dashboard/settings?tab=platform"
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border text-xs sm:text-sm font-semibold transition ${
                platformAiModel
                  ? "bg-white border-slate-200 text-slate-700 hover:border-indigo-300"
                  : "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100/80"
              }`}
            >
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>
                {platformAiModel
                  ? `平台模型：${platformAiModel}`
                  : "平台默认模型（点击配置）"}
              </span>
            </Link>
          )}
          {user.role === "ADMIN" && openReportCount > 0 && (
            <Link
              href="/dashboard/admin/reports"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border text-xs sm:text-sm font-semibold transition bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100/80"
            >
              <Flag className="w-4 h-4" />
              <span>待处理举报 ({openReportCount})</span>
            </Link>
          )}
          {passState?.enabled && passState.links && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border border-amber-200 bg-amber-50/90 text-amber-900 text-xs sm:text-sm font-semibold">
              <Coins className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="tabular-nums">余额：{passState.balance} 点</span>
              <button
                type="button"
                onClick={() => void refreshPass()}
                disabled={refreshingPass}
                title="刷新通行证点数余额"
                className="p-1 rounded-lg hover:bg-amber-100 text-amber-700 transition disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${refreshingPass ? "animate-spin" : ""}`}
                />
              </button>
              <Link
                href="/dashboard/settings?tab=ledger"
                className="px-2 py-1 rounded-lg hover:bg-amber-100 text-amber-800 text-xs font-medium transition"
              >
                账单
              </Link>
              <a
                href={passState.links.shopUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition"
              >
                <span>充值 / 兑换</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
          <Link
            href="/dashboard/settings"
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border text-xs sm:text-sm font-semibold transition ${
              aiSummary
                ? "bg-white border-slate-200 text-slate-700 hover:border-indigo-300"
                : "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100/80"
            }`}
          >
            <Cpu className="w-4 h-4 text-violet-600" />
            <span>
              {aiSummary
                ? `AI 模型：${aiSummary.model}`
                : "尚未配置 AI 大模型（点击设置）"}
            </span>
            <Settings className="w-3.5 h-3.5 opacity-60" />
          </Link>

          <Link
            href="/dashboard/new"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>创建新子网站</span>
          </Link>
        </div>
      </div>

      {/* 数据概览卡片 */}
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

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
          <div className="text-xs font-medium text-slate-500 flex items-center justify-between">
            <span>全部子网站</span>
            <Globe className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
            {sites.length}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
          <div className="text-xs font-medium text-slate-500 flex items-center justify-between">
            <span>公开运行中</span>
            <Power className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 mt-2">
            {publishedCount}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
          <div className="text-xs font-medium text-slate-500 flex items-center justify-between">
            <span>累计总浏览 (PV)</span>
            <Eye className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
            {totalViews.toLocaleString()}
          </div>
        </div>

        <Link
          href="/dashboard/leads"
          className="bg-white border border-slate-200/80 hover:border-indigo-300 rounded-2xl p-5 shadow-sm transition block"
        >
          <div className="text-xs font-medium text-slate-500 flex items-center justify-between">
            <span>收到访客留言 →</span>
            <Inbox className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2 flex items-baseline gap-2">
            {totalLeads}
            {totalUnread > 0 && (
              <span className="text-xs font-semibold text-rose-600">
                {totalUnread} 条未读
              </span>
            )}
          </div>
        </Link>
      </div>

      {/* 搜索与状态筛选栏 */}
      {sites.length > 0 && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索子网站名称或域名后缀..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-600">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "updated" | "views" | "leads")
                }
                aria-label="排序方式"
                className="bg-transparent outline-none font-semibold text-slate-700 cursor-pointer"
              >
                <option value="updated">最近更新</option>
                <option value="views">浏览最多</option>
                <option value="leads">留言最多</option>
              </select>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200 text-xs font-semibold">
              {(
                [
                  ["ALL", `全部 (${sites.length})`],
                  ["LIVE", `已上线 (${publishedCount})`],
                  ["DRAFT", `草稿 (${sites.length - publishedCount})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`px-3.5 py-1.5 rounded-lg transition ${
                    statusFilter === key
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 站点列表 */}
      {sites.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4 text-2xl">
            ✨
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            还没有任何子网站，现在来创建第一个吧！
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto mt-2">
            支持挑选精美行业模板、绑定大模型用 AI 生成，或直接托管你自己的 HTML 页面。
          </p>
          <Link
            href="/dashboard/new"
            className="inline-flex items-center gap-2 mt-6 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>立即创建第一个子网站</span>
          </Link>
        </div>
      ) : filteredSites.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center text-sm text-slate-500">
          没有找到匹配「{searchQuery}」的子网站。
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredSites.map((site) => {
            const urls = getSiteUrls(site.slug, currentHost);
            const tpl = getTemplateMeta(site.templateKey);
            const theme = parseThemeConfig(site.themeConfig, site.templateKey);
            const palette = THEME_PALETTES[theme.palette] || THEME_PALETTES.indigo;
            const isBusy = busyId === site.id;

            return (
              <div
                key={site.id}
                className="bg-white border border-slate-200/90 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                <div
                  className={`h-1 w-full bg-gradient-to-r ${
                    site.mode === "CUSTOM_HTML"
                      ? "from-violet-500 to-indigo-500"
                      : `${palette.gradientFrom} ${palette.gradientTo}`
                  }`}
                />
                <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  {/* 头部信息 */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-2xl shrink-0">
                        {site.favicon || "🚀"}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-lg text-slate-900 truncate">
                            {site.name}
                          </h3>
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                              site.published
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}
                          >
                            {site.published ? "● 已上线" : "○ 草稿"}
                          </span>
                          {site.hasPassword && (
                            <span
                              title="已开启访问密码"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200"
                            >
                              <Lock className="w-3 h-3" /> 加密
                            </span>
                          )}
                          {site.showInExplore && site.published && !site.hasPassword && !site.suspended && (
                            <span
                              title="展示在平台公开站点广场"
                              className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200/80"
                            >
                              <Globe2 className="w-3 h-3" /> 广场可见
                            </span>
                          )}
                          {site.suspended && (
                            <span
                              title="站点已被平台管理员下线，访客无法访问，如有疑问请联系管理员"
                              className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200"
                            >
                              ⛔ 已被平台下线
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                          {site.mode === "CUSTOM_HTML" ? (
                            <span className="inline-flex items-center gap-1 text-violet-600 font-medium">
                              <Code2 className="w-3.5 h-3.5" /> 自定义 HTML 源码
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-indigo-600 font-medium">
                              <LayoutTemplate className="w-3.5 h-3.5" /> {tpl.name}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-500 shrink-0">
                      <span
                        title="累计浏览量"
                        className="inline-flex items-center gap-1 tabular-nums"
                      >
                        <Eye className="w-3.5 h-3.5" /> {site.views}
                      </span>
                      <Link
                        href={`/dashboard/sites/${site.id}?tab=LEADS`}
                        title="查看数据与访客留言"
                        className="inline-flex items-center gap-1 hover:text-indigo-600 transition tabular-nums"
                      >
                        <Inbox className="w-3.5 h-3.5" /> {site.leadsCount}
                        {site.unreadLeads > 0 && (
                          <span className="ml-0.5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-semibold leading-4">
                            {site.unreadLeads} 新
                          </span>
                        )}
                      </Link>
                    </div>
                  </div>

                  {site.description && (
                    <p className="text-xs text-slate-500 line-clamp-2 mb-4">
                      {site.description}
                    </p>
                  )}

                  {/* 双模式访问链接区（二级子域名 + 子路径） */}
                  <div className="space-y-2 bg-slate-50 border border-slate-200/70 rounded-2xl p-3.5 mb-5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 font-semibold shrink-0">
                          子域名
                        </span>
                        <a
                          href={urls.subdomainUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-slate-700 hover:text-indigo-600 truncate"
                        >
                          {urls.subdomainDisplay}
                        </a>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            copyUrl(`sub-${site.id}`, urls.subdomainUrl)
                          }
                          className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-600 transition"
                          title="复制二级子域名链接"
                        >
                          {copiedKey === `sub-${site.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <a
                          href={urls.subdomainUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-600 transition"
                          title="新窗口打开二级子域名"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs pt-1.5 border-t border-slate-200/60">
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold shrink-0">
                          子路径
                        </span>
                        <a
                          href={urls.subpathUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-slate-700 hover:text-indigo-600 truncate"
                        >
                          {urls.subpathDisplay}
                        </a>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            copyUrl(`path-${site.id}`, urls.subpathUrl)
                          }
                          className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-600 transition"
                          title="复制子路径链接"
                        >
                          {copiedKey === `path-${site.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <a
                          href={urls.subpathUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-600 transition"
                          title="新窗口打开子路径"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 底部操作栏 */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <Link
                    href={`/dashboard/sites/${site.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold transition"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>编辑与管理站点</span>
                  </Link>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => togglePublish(site)}
                      className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-medium transition disabled:opacity-50"
                    >
                      {site.published ? "设为草稿" : "立即发布"}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => duplicateSite(site.id)}
                      title="克隆副本"
                      className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Files className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => deleteSite(site)}
                      title="删除站点"
                      className="p-2 rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-500 hover:text-rose-600 transition disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
