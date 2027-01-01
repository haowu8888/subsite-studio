"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  ExternalLink,
  Loader2,
  ReceiptText,
  RefreshCw,
} from "lucide-react";
import type { PassLinks } from "@/lib/pass/config";

interface LedgerEntry {
  id: string;
  type: string;
  points: number;
  balanceAfter: number;
  note: string;
  createdAt: string;
}

interface LedgerResponse {
  total: number;
  page: number;
  pageSize: number;
  balance: number;
  totalConsumed: number;
  totalRefunded: number;
  items: LedgerEntry[];
}

interface PointsLedgerPanelProps {
  passEnabled: boolean;
  passLinks: PassLinks | null;
}

export function PointsLedgerPanel({
  passEnabled,
  passLinks,
}: PointsLedgerPanelProps) {
  const [data, setData] = useState<LedgerResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadPage(nextPage: number) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/pass/ledger?page=${nextPage}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "加载点数账单失败");
        return;
      }
      setData(json);
      setPage(nextPage);
    } catch {
      setError("网络异常，加载失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPage(1);
  }, []);

  if (!passEnabled) {
    return (
      <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-sm text-slate-500">
        当前站点未启用 Haowu 通行证点数计费。
      </div>
    );
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ReceiptText className="w-5 h-5 text-indigo-600" />
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              点数消费与退回明细
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            展示你在本站调用平台默认 AI 模型时的扣点与失败自动退回记录；使用自有模型不消耗点数。
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadPage(page)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>刷新</span>
          </button>
          {passLinks && (
            <a
              href={passLinks.shopUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition"
            >
              <Coins className="w-3.5 h-3.5" />
              <span>前往通行证充值</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* 统计卡 */}
      {data && (
        <div className="grid grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80">
            <div className="text-[11px] font-medium text-amber-800">当前缓存余额</div>
            <div className="text-xl sm:text-2xl font-extrabold text-amber-900 mt-1 tabular-nums">
              {data.balance} 点
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="text-[11px] font-medium text-slate-500">累计消耗</div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {data.totalConsumed} 点
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80">
            <div className="text-[11px] font-medium text-emerald-700">失败退回</div>
            <div className="text-xl sm:text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
              {data.totalRefunded} 点
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}

      {/* 流水列表 */}
      {loading && !data ? (
        <div className="py-12 flex justify-center text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="p-10 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
          暂无点数变动记录。当你使用平台默认模型生成子站时，扣点与退回明细会实时出现在这里。
        </div>
      ) : (
        <div className="border border-slate-200/80 rounded-2xl overflow-hidden">
          <div className="divide-y divide-slate-100">
            {data.items.map((item) => {
              const isRefund = item.type === "refund" || item.points > 0;
              return (
                <div
                  key={item.id}
                  className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isRefund
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-indigo-50 text-indigo-600"
                      }`}
                    >
                      {isRefund ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                        {item.note || (isRefund ? "AI 生成失败自动退回" : "调用平台 AI 生成")}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {new Date(item.createdAt).toLocaleString("zh-CN", {
                          timeZone: "Asia/Shanghai",
                        })}
                        {" · "}变动后余额 {item.balanceAfter} 点
                      </div>
                    </div>
                  </div>
                  <div
                    className={`text-sm font-extrabold font-mono shrink-0 tabular-nums ${
                      isRefund ? "text-emerald-600" : "text-slate-900"
                    }`}
                  >
                    {item.points > 0 ? `+${item.points}` : item.points} 点
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>
                第 {page} / {totalPages} 页（共 {data.total} 条）
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={loading || page <= 1}
                  onClick={() => void loadPage(page - 1)}
                  className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold disabled:opacity-40"
                >
                  上一页
                </button>
                <button
                  type="button"
                  disabled={loading || page >= totalPages}
                  onClick={() => void loadPage(page + 1)}
                  className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold disabled:opacity-40"
                >
                  下一页
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
