"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  reviewedAt: string | null;
  passUserId: number | null;
  createdAt: string;
  sitesCount: number;
}

interface AdminUsersClientProps {
  initialUsers: AdminUserItem[];
  currentUserId: string;
}

type StatusFilter = "ALL" | "PENDING" | "APPROVED" | "REJECTED";

function formatDate(iso: string | null) {
  if (!iso) return "—";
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

export function AdminUsersClient({
  initialUsers,
  currentUserId,
}: AdminUsersClientProps) {
  const [users, setUsers] = useState<AdminUserItem[]>(initialUsers);
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [busyId, setBusyId] = useState<string>("");
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const u of users) {
      if (u.status === "PENDING") pending += 1;
      else if (u.status === "REJECTED") rejected += 1;
      else approved += 1;
    }
    return { total: users.length, pending, approved, rejected };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (filter !== "ALL" && u.status !== filter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [users, filter, searchQuery]);

  async function refreshList() {
    setRefreshing(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (res.ok && Array.isArray(data.users)) {
        setUsers(data.users);
      } else {
        setFeedback({ type: "error", text: data.error || "刷新列表失败" });
      }
    } catch {
      setFeedback({ type: "error", text: "网络异常，刷新失败" });
    } finally {
      setRefreshing(false);
    }
  }

  async function handleReview(
    target: AdminUserItem,
    action: "approve" | "reject"
  ) {
    setBusyId(target.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/users/${target.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "操作失败" });
      } else if (data.user) {
        setUsers((prev) =>
          prev.map((u) => (u.id === target.id ? data.user : u))
        );
        setFeedback({
          type: "success",
          text:
            action === "approve"
              ? `已通过「${target.name}」的注册申请，现在可以正常登录`
              : `已拒绝「${target.name}」的注册申请`,
        });
      }
    } catch {
      setFeedback({ type: "error", text: "网络请求失败，请重试" });
    } finally {
      setBusyId("");
    }
  }

  async function handleDelete(target: AdminUserItem) {
    if (
      !window.confirm(
        `确定要删除账号「${target.name} (${target.email})」吗？其名下子站也会被一并删除。`
      )
    ) {
      return;
    }
    setBusyId(target.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/users/${target.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "删除失败" });
      } else {
        setUsers((prev) => prev.filter((u) => u.id !== target.id));
        setFeedback({
          type: "success",
          text: `已删除账号「${target.name}」`,
        });
      }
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
              账号注册审批中心
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              管理员专属
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            新提交的注册账号默认处于待审批状态，需管理员点击通过后方可登录系统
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

      {/* 统计卡片 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-amber-200/80 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-medium text-amber-700 flex items-center justify-between">
            <span>待审批申请</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1.5">
            {counts.pending}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500 flex items-center justify-between">
            <span>已通过账号</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1.5">
            {counts.approved}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500 flex items-center justify-between">
            <span>已拒绝申请</span>
            <XCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1.5">
            {counts.rejected}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500 flex items-center justify-between">
            <span>账号总数</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1.5">
            {counts.total}
          </div>
        </div>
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

      {/* 筛选与搜索栏 */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm mb-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "ALL", label: `全部 (${counts.total})` },
              { key: "PENDING", label: `待审批 (${counts.pending})` },
              { key: "APPROVED", label: `已通过 (${counts.approved})` },
              { key: "REJECTED", label: `已拒绝 (${counts.rejected})` },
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

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索昵称或邮箱..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
          />
        </div>
      </div>

      {/* 用户列表 */}
      <div className="bg-white border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden">
        {filteredUsers.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            <UserCheck className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-slate-700">暂无符合条件的账号记录</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredUsers.map((item) => {
              const isSelf = item.id === currentUserId;
              const isAdmin = item.role === "ADMIN";
              const isBusy = busyId === item.id;

              return (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center text-sm font-bold shrink-0 ${
                        isAdmin
                          ? "bg-indigo-600 text-white"
                          : item.status === "PENDING"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {item.name.slice(0, 1).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 truncate">
                          {item.name}
                        </span>
                        {isAdmin && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            管理员
                          </span>
                        )}
                        {isSelf && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                            当前账号
                          </span>
                        )}
                        {item.passUserId && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">
                            通行证 #{item.passUserId}
                          </span>
                        )}
                        {item.status === "PENDING" && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            待审批
                          </span>
                        )}
                        {item.status === "APPROVED" && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            已通过
                          </span>
                        )}
                        {item.status === "REJECTED" && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            已拒绝
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-500 mt-1 break-all">
                        {item.email}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 mt-1.5">
                        <span>申请时间：{formatDate(item.createdAt)}</span>
                        {item.reviewedAt && (
                          <span>审批时间：{formatDate(item.reviewedAt)}</span>
                        )}
                        <span>子站数量：{item.sitesCount}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isSelf && !isAdmin && (
                      <>
                        {item.status !== "APPROVED" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReview(item, "approve")}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {item.status === "REJECTED"
                                ? "重新通过"
                                : "通过审批"}
                            </span>
                          </button>
                        )}

                        {item.status !== "REJECTED" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReview(item, "reject")}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>
                              {item.status === "APPROVED" ? "停用/拒绝" : "拒绝"}
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(item)}
                          title="删除账号"
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 hover:border-rose-200 hover:bg-rose-50 text-slate-500 hover:text-rose-600 text-xs font-semibold transition disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>删除</span>
                        </button>
                      </>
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
