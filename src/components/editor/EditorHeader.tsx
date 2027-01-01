"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { SiteMode } from "@/lib/templates";
import {
  ArrowLeft,
  Code2,
  History,
  LayoutTemplate,
  Loader2,
  Monitor,
  Save,
  Share2,
  Smartphone,
} from "lucide-react";
import type { PreviewViewport } from "./types";

const QUICK_EMOJIS = [
  "🚀", "✨", "⚡", "🎨", "💻", "🌿",
  "☕", "🛍️", "🔥", "🎯", "📱", "🎵",
  "📸", "🧩", "🏡", "🐾", "💎", "📚",
];

interface EditorHeaderProps {
  favicon: string;
  setFavicon: (value: string) => void;
  name: string;
  setName: (value: string) => void;
  isDirty: boolean;
  subdomainDisplay: string;
  mode: SiteMode;
  setMode: (mode: SiteMode) => void;
  viewport: PreviewViewport;
  setViewport: (viewport: PreviewViewport) => void;
  published: boolean;
  saving: boolean;
  onSave: (overridePublished?: boolean) => void;
  onOpenShare: () => void;
  onOpenRevisions: () => void;
}

// 顶部工作台工具栏
export function EditorHeader({
  favicon,
  setFavicon,
  name,
  setName,
  isDirty,
  subdomainDisplay,
  mode,
  setMode,
  viewport,
  setViewport,
  published,
  saving,
  onSave,
  onOpenShare,
  onOpenRevisions,
}: EditorHeaderProps) {
  const [emojiOpen, setEmojiOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!emojiOpen) return;
    function onDocClick(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setEmojiOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [emojiOpen]);

  return (
    <header className="h-15 shrink-0 bg-white border-b border-slate-200 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-3 z-30">
      <div className="flex items-center gap-2.5 min-w-0">
        <Link
          href="/dashboard"
          className="p-2 rounded-xl hover:bg-slate-100 text-slate-600 transition"
          title="返回控制台"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>

        <div className="relative" ref={pickerRef}>
          <button
            type="button"
            onClick={() => setEmojiOpen((v) => !v)}
            title="点击选择站点图标 Emoji"
            className="w-9 h-9 text-center text-lg rounded-xl border border-slate-200 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50/40 transition flex items-center justify-center"
          >
            {favicon || "🚀"}
          </button>

          {emojiOpen && (
            <div className="absolute left-0 top-11 z-50 w-60 p-3 rounded-2xl bg-white border border-slate-200 shadow-xl space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-500">
                  快捷图标 / 自定义
                </span>
                <input
                  type="text"
                  value={favicon}
                  onChange={(e) => setFavicon(e.target.value)}
                  maxLength={4}
                  placeholder="Emoji"
                  className="w-14 text-center text-sm py-0.5 rounded-lg border border-slate-200 bg-slate-50 outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-6 gap-1">
                {QUICK_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => {
                      setFavicon(em);
                      setEmojiOpen(false);
                    }}
                    className={`h-8 rounded-lg text-base flex items-center justify-center hover:bg-indigo-50 transition ${
                      favicon === em ? "bg-indigo-100 ring-1 ring-indigo-300" : ""
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="font-bold text-sm sm:text-base text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-500 outline-none truncate max-w-[130px] sm:max-w-[200px]"
            />
            {isDirty && (
              <span className="hidden xl:inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                ● 未保存
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400 font-mono truncate hidden sm:block">
            {subdomainDisplay}
          </div>
        </div>
      </div>

      {/* 中部：渲染模式切换 & 预览设备切换 */}
      <div className="hidden lg:flex items-center gap-3">
        <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/80 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode("TEMPLATE")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              mode === "TEMPLATE"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <LayoutTemplate className="w-3.5 h-3.5" />
            <span>可视化模板</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("CUSTOM_HTML")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${
              mode === "CUSTOM_HTML"
                ? "bg-white text-violet-600 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>自定义 HTML</span>
          </button>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-600">
          <button
            type="button"
            onClick={() => setViewport("DESKTOP")}
            title="桌面端预览"
            className={`p-1.5 rounded-lg transition ${
              viewport === "DESKTOP"
                ? "bg-white text-slate-900 shadow-sm"
                : ""
            }`}
          >
            <Monitor className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewport("MOBILE")}
            title="手机端预览"
            className={`p-1.5 rounded-lg transition ${
              viewport === "MOBILE" ? "bg-white text-slate-900 shadow-sm" : ""
            }`}
          >
            <Smartphone className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 右侧：上下线状态 + 分享 + 保存 */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onSave(!published)}
          className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
            published
              ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
              : "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100"
          }`}
        >
          <span>{published ? "● 已发布" : "○ 草稿状态"}</span>
        </button>

        <button
          type="button"
          onClick={onOpenRevisions}
          title="查看历史版本与一键回滚"
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
        >
          <History className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">历史版本</span>
        </button>

        <button
          type="button"
          onClick={onOpenShare}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">访问与分享</span>
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => onSave()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition disabled:opacity-50"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>{isDirty ? "保存*" : "保存"}</span>
        </button>
      </div>
    </header>
  );
}
