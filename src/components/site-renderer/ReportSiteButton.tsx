"use client";

import React, { useState } from "react";
import { CheckCircle2, Flag, Loader2, X } from "lucide-react";
import { REPORT_REASONS } from "@/lib/report-reasons";

interface ReportSiteButtonProps {
  siteId: string;
}

/** 子站左下角的举报入口，内容提交给平台管理员处理 */
export function ReportSiteButton({ siteId }: ReportSiteButtonProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const [contact, setContact] = useState("");
  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) {
      setError("请选择举报原因");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/public/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId, reason, detail, contact, website }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "提交失败，请重试");
      } else {
        setDone(true);
      }
    } catch {
      setError("网络异常，请重试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="举报此网站"
        className="fixed left-3 bottom-3 z-[2147483000] inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900/55 hover:bg-slate-900/80 text-white/90 text-[11px] font-medium backdrop-blur-sm transition"
      >
        <Flag className="w-3 h-3" />
        <span>举报</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[2147483001] bg-slate-950/50 flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white text-slate-900 rounded-3xl p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">举报此网站</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {done ? (
              <div className="py-6 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
                <p className="font-semibold">已收到你的举报</p>
                <p className="text-sm text-slate-500 mt-1">平台管理员会尽快核实处理，感谢反馈。</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  {REPORT_REASONS.map((r) => (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() => setReason(r.key)}
                      className={`px-3 py-2 rounded-xl border text-sm font-medium transition ${
                        reason === r.key
                          ? "border-rose-500 bg-rose-50 text-rose-700"
                          : "border-slate-200 text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <textarea
                  value={detail}
                  onChange={(e) => setDetail(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  placeholder="补充说明（选填）"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                />
                <input
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  maxLength={100}
                  placeholder="你的联系方式（选填，便于回访）"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                />
                {/* 蜜罐字段，正常用户看不到 */}
                <input
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />
                {error && <p className="text-rose-600 text-xs">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white font-semibold text-sm transition"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>提交举报</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
