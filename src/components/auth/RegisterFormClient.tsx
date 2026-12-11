"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { safeInternalPath } from "@/lib/domain";
import { Clock, Eye, EyeOff, Layers, ShieldAlert, ShieldCheck } from "lucide-react";
import { EmailCodeField } from "./EmailCodeField";

interface RegisterFormProps {
  hasAdmin: boolean;
  emailVerification: boolean;
}

function RegisterFormInner({ hasAdmin, emailVerification }: RegisterFormProps) {
  const searchParams = useSearchParams();
  const nextUrl = safeInternalPath(searchParams.get("next"));

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "注册失败");
        setLoading(false);
      } else if (data.pendingApproval) {
        setPendingEmail(email.trim().toLowerCase());
        setLoading(false);
      } else {
        window.location.href = nextUrl;
      }
    } catch {
      setError("网络异常，请稍后重试");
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
        <h1 className="mt-5 text-2xl font-bold text-slate-900">
          {hasAdmin ? "申请开通你的专属建站账号" : "创建首个系统管理员账号"}
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          {hasAdmin
            ? "提交注册信息后，需等待管理员审批通过方可登录"
            : "首个登录或注册的账号将成为管理员，负责后续成员审批"}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-3xl sm:px-10">
          {pendingEmail ? (
            <div className="text-center py-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mb-4">
                <Clock className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                注册申请已提交，等待管理员审批
              </h2>
              <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                账号 <span className="font-semibold text-slate-900">{pendingEmail}</span> 已进入待审批队列。请等待管理员在后台审批通过后，再使用邮箱和密码登录。
              </p>
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <Link
                  href={`/login${
                    nextUrl !== "/dashboard"
                      ? `?next=${encodeURIComponent(nextUrl)}`
                      : ""
                  }`}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition text-center"
                >
                  前往登录页
                </Link>
                <Link
                  href="/"
                  className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition text-center"
                >
                  返回首页
                </Link>
              </div>
            </div>
          ) : (
            <>
              {hasAdmin ? (
                <div className="mb-5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    平台已启用注册审批：提交注册后账号处于<strong>待审批</strong>状态，需管理员审批通过后才能成功登录。
                  </span>
                </div>
              ) : (
                <div className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>
                    当前尚无管理员，本次注册将直接生效并自动授予<strong>管理员（Admin）</strong>身份。
                  </span>
                </div>
              )}

              <form className="space-y-5" onSubmit={handleSubmit}>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    你的昵称 / 品牌名
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="例如：阿泽工作室"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    常用邮箱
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

                {emailVerification && (
                  <EmailCodeField
                    email={email}
                    purpose="register"
                    value={code}
                    onChange={setCode}
                  />
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    设置密码（至少 6 位）
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="至少 6 位字符"
                      className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-sm"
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
                  {loading
                    ? "正在提交..."
                    : hasAdmin
                      ? "提交注册申请"
                      : "注册管理员并进入控制台"}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-slate-500">
                已有账号？{" "}
                <Link
                  href={`/login${
                    nextUrl !== "/dashboard"
                      ? `?next=${encodeURIComponent(nextUrl)}`
                      : ""
                  }`}
                  className="font-semibold text-indigo-600 hover:text-indigo-500"
                >
                  直接登录 →
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function RegisterFormClient(props: RegisterFormProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <RegisterFormInner {...props} />
    </Suspense>
  );
}
