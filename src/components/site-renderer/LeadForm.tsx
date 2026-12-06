"use client";

import React, { useEffect, useState } from "react";
import { PaletteTokens } from "@/lib/templates";

interface LeadFormProps {
  siteId?: string;
  siteName: string;
  darkMode: boolean;
  palette: PaletteTokens;
  roundedClass: string;
  prefillItem?: string;
  isPreview?: boolean;
}

export function LeadForm({
  siteId,
  siteName,
  darkMode,
  palette,
  roundedClass,
  prefillItem,
  isPreview,
}: LeadFormProps) {
  const [visitorName, setVisitorName] = useState("");
  const [visitorContact, setVisitorContact] = useState("");
  const [message, setMessage] = useState("");
  // 蜜罐字段：对访客隐藏，机器人自动填表时会填上
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (prefillItem) {
      setMessage(`你好，我想了解/预约「${prefillItem}」：`);
    }
  }, [prefillItem]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isPreview || !siteId) {
      setStatus({
        type: "ok",
        text: "✨ 预览演示：正式发布后，访客留言将实时进入你的站点后台！",
      });
      return;
    }

    setSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch("/api/public/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteId,
          visitorName,
          visitorContact,
          message,
          website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus({ type: "err", text: data.error || "提交失败" });
      } else {
        setStatus({
          type: "ok",
          text: `🎉 提交成功！${siteName} 已收到您的信息，将尽快与您联系。`,
        });
        setVisitorName("");
        setVisitorContact("");
        setMessage("");
      }
    } catch {
      setStatus({ type: "err", text: "网络繁忙，请稍后再试" });
    } finally {
      setSubmitting(false);
    }
  }

  const inputBase = darkMode
    ? "bg-zinc-900/90 border-zinc-700 text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-400"
    : "bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-slate-500";

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="absolute -left-[9999px] w-px h-px opacity-0"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-medium mb-1.5 opacity-75">
            您的称呼 *
          </label>
          <input
            required
            maxLength={60}
            value={visitorName}
            onChange={(e) => setVisitorName(e.target.value)}
            placeholder="如：林先生 / 王女士"
            className={`w-full px-3.5 py-2.5 text-sm border outline-none transition ${roundedClass} ${inputBase}`}
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1.5 opacity-75">
            联系方式（微信 / 手机 / 邮箱）*
          </label>
          <input
            required
            maxLength={100}
            value={visitorContact}
            onChange={(e) => setVisitorContact(e.target.value)}
            placeholder="方便回复您的联系渠道"
            className={`w-full px-3.5 py-2.5 text-sm border outline-none transition ${roundedClass} ${inputBase}`}
          />
        </div>
      </div>
      <div>
        <label className="block text-xs font-medium mb-1.5 opacity-75">
          咨询或预约留言
        </label>
        <textarea
          rows={3}
          maxLength={1000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="简单描述您的需求、期望时间或合作意向..."
          className={`w-full px-3.5 py-2.5 text-sm border outline-none transition resize-none ${roundedClass} ${inputBase}`}
        />
      </div>
      <button
        type="submit"
        disabled={submitting}
        className={`w-full py-3 px-6 text-sm font-semibold text-white shadow-sm transition disabled:opacity-50 ${palette.accentBg} ${palette.accentHoverBg} ${roundedClass}`}
      >
        {submitting ? "正在提交..." : "发送信息"}
      </button>

      {status && (
        <p
          className={`text-sm font-medium pt-1 ${
            status.type === "ok" ? "text-emerald-500" : "text-rose-500"
          }`}
        >
          {status.text}
        </p>
      )}
    </form>
  );
}
