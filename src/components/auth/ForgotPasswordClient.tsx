"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Layers } from "lucide-react";
import { EmailCodeField } from "./EmailCodeField";

export function ForgotPasswordClient() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setDone(true);
      } else {
        setError(data.error || "重置失败，请稍后重试");
      }
    } catch {
      setError("网络异常，请稍后重试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow">
            <Layers className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-2xl text-slate-900">
            灵站工坊
          </span>
        </Link>
        <h1 className="mt-5 text-2xl font-bold text-slate-900">找回密码</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          用注册邮箱接收验证码，然后设置新密码
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-3xl sm:px-10">
          {done ? (
            <div className="text-center py-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
              <h2 className="text-lg font-bold text-slate-900">密码已重置</h2>
              <p className="mt-2 text-sm text-slate-600">
                其他设备上的登录已全部退出，请用新密码重新登录。
              </p>
              <Link
                href="/login"
                className="mt-6 inline-block w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition text-center"
              >
                前往登录
              </Link>
            </div>
          ) : (
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  注册邮箱
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-sm"
                />
              </div>

              <EmailCodeField email={email} purpose="reset" value={code} onChange={setCode} />

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  新密码（至少 6 位）
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="至少 6 位字符"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-sm"
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-medium">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition disabled:opacity-50"
              >
                {loading ? "正在提交..." : "重置密码"}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-slate-500">
            想起来了？{" "}
            <Link href="/login" className="font-semibold text-indigo-600 hover:text-indigo-500">
              返回登录 →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
