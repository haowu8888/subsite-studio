"use client";

import React, { useState } from "react";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";

interface SitePasswordGateProps {
  siteId: string;
  name: string;
  favicon: string;
  platformHomeUrl: string;
}

export function SitePasswordGate({
  siteId,
  name,
  favicon,
  platformHomeUrl,
}: SitePasswordGateProps) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!password) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/public/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "验证失败，请重试");
        setLoading(false);
        return;
      }
      window.location.reload();
    } catch {
      setError("网络异常，请重试");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-6">
      <form
        onSubmit={handleSubmit}
        className="max-w-sm w-full bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-sm"
      >
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4 text-2xl">
          {favicon || "🔒"}
        </div>
        <h1 className="text-xl font-bold">{name}</h1>
        <p className="text-slate-500 text-sm mt-2">
          该站点已开启访问密码，请输入密码后查看
        </p>
        <div className="mt-6 relative">
          <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type={showPassword ? "text" : "password"}
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="访问密码"
            className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "隐藏密码" : "显示密码"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {error && <p className="text-rose-600 text-xs mt-2 text-left">{error}</p>}
        <button
          type="submit"
          disabled={loading || !password}
          className="mt-4 w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold text-sm transition"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>进入站点</span>
        </button>
        <a
          href={platformHomeUrl}
          className="inline-block mt-5 text-xs text-slate-400 hover:text-slate-600"
        >
          由 灵站工坊 托管
        </a>
      </form>
    </div>
  );
}
