"use client";

import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

interface EmailCodeFieldProps {
  email: string;
  purpose: "register" | "reset";
  value: string;
  onChange: (value: string) => void;
}

/** 邮箱验证码输入框 + 发送按钮（60 秒倒计时） */
export function EmailCodeField({ email, purpose, value, onChange }: EmailCodeFieldProps) {
  const [sending, setSending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  async function handleSend() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setMessage({ ok: false, text: "请先填写有效的邮箱地址" });
      return;
    }
    setSending(true);
    setMessage(null);
    try {
      const res = await fetch("/api/auth/email-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setCountdown(60);
        setMessage({ ok: true, text: "验证码已发送，请查看邮箱（可能在垃圾邮件里）" });
      } else {
        const retry = Number(res.headers.get("Retry-After")) || 0;
        if (res.status === 429 && retry > 0 && retry <= 60) setCountdown(retry);
        setMessage({ ok: false, text: data.error || "发送失败，请稍后重试" });
      }
    } catch {
      setMessage({ ok: false, text: "网络异常，请稍后重试" });
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1.5">
        邮箱验证码
      </label>
      <div className="flex gap-2">
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          maxLength={6}
          pattern="\d{6}"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
          placeholder="6 位数字"
          className="flex-1 min-w-0 px-4 py-2.5 rounded-xl border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-sm tracking-widest"
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={sending || countdown > 0}
          className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-sm font-semibold transition disabled:opacity-60"
        >
          {sending && <Loader2 className="w-4 h-4 animate-spin" />}
          {countdown > 0 ? `${countdown} 秒后重发` : "发送验证码"}
        </button>
      </div>
      {message && (
        <p className={`mt-1.5 text-xs ${message.ok ? "text-emerald-600" : "text-rose-600"}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
