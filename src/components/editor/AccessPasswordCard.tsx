"use client";

import React, { useState } from "react";
import { Loader2, Lock, LockOpen } from "lucide-react";

interface AccessPasswordCardProps {
  siteId: string;
  initialHasPassword: boolean;
  onChange?: (hasPassword: boolean) => void;
  notify: (type: "ok" | "err", text: string) => void;
}

/** 站点访问密码：独立于「保存」按钮，设置后立即生效 */
export function AccessPasswordCard({
  siteId,
  initialHasPassword,
  onChange,
  notify,
}: AccessPasswordCardProps) {
  const [hasPassword, setHasPassword] = useState(initialHasPassword);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(next: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/sites/${siteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessPassword: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", data.error || "设置失败");
        return;
      }
      const enabled = Boolean(next);
      setHasPassword(enabled);
      onChange?.(enabled);
      setPassword("");
      notify("ok", next ? "访问密码已生效，访客需输入密码才能查看" : "已取消访问密码，站点恢复公开");
    } catch {
      notify("err", "网络异常，请重试");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 pt-4 border-t border-slate-100">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">访问密码</h3>
        <span
          className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
            hasPassword ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"
          }`}
        >
          {hasPassword ? <Lock className="w-3 h-3" /> : <LockOpen className="w-3 h-3" />}
          {hasPassword ? "已开启" : "未开启"}
        </span>
      </div>
      <p className="text-[11px] text-slate-500 leading-relaxed">
        开启后访客需要输入密码才能打开站点（你本人登录后可直接查看），适合给客户看初稿或做内部页面。站点也不会被搜索引擎收录。
      </p>
      <div className="flex gap-2">
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={hasPassword ? "输入新密码可修改" : "设置 6–64 位访问密码"}
          maxLength={64}
          autoComplete="new-password"
          className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 text-xs"
        />
        <button
          type="button"
          disabled={busy || password.length < 6}
          onClick={() => submit(password)}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold shrink-0"
        >
          {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {hasPassword ? "修改" : "开启"}
        </button>
      </div>
      {hasPassword && (
        <button
          type="button"
          disabled={busy}
          onClick={() => submit("")}
          className="text-[11px] font-semibold text-rose-600 hover:text-rose-500"
        >
          取消访问密码
        </button>
      )}
    </div>
  );
}
