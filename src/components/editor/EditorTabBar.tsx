"use client";

import type { SiteMode } from "@/lib/templates";
import {
  Code2,
  Inbox,
  LayoutTemplate,
  Palette,
  Sparkles,
} from "lucide-react";
import type { LeadEntry } from "./SiteInsightsPanel";
import type { EditorTab } from "./types";

interface EditorTabBarProps {
  activeTab: EditorTab;
  setActiveTab: (tab: EditorTab) => void;
  mode: SiteMode;
  leads: LeadEntry[];
}

// 四个功能页签
export function EditorTabBar({
  activeTab,
  setActiveTab,
  mode,
  leads,
}: EditorTabBarProps) {
  return (
    <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50/70 px-2 pt-2 gap-1 text-xs font-semibold">
      <button
        type="button"
        onClick={() => setActiveTab("CONTENT")}
        className={`py-2.5 rounded-t-xl flex items-center justify-center gap-1.5 border-b-2 transition ${
          activeTab === "CONTENT"
            ? "bg-white text-indigo-600 border-indigo-600"
            : "text-slate-500 border-transparent hover:text-slate-800"
        }`}
      >
        {mode === "CUSTOM_HTML" ? (
          <Code2 className="w-3.5 h-3.5" />
        ) : (
          <LayoutTemplate className="w-3.5 h-3.5" />
        )}
        <span>{mode === "CUSTOM_HTML" ? "HTML源码" : "模块内容"}</span>
      </button>

      <button
        type="button"
        onClick={() => setActiveTab("AI")}
        className={`py-2.5 rounded-t-xl flex items-center justify-center gap-1.5 border-b-2 transition ${
          activeTab === "AI"
            ? "bg-white text-violet-600 border-violet-600"
            : "text-slate-500 border-transparent hover:text-slate-800"
        }`}
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span>AI 生成</span>
      </button>

      <button
        type="button"
        onClick={() => setActiveTab("THEME")}
        className={`py-2.5 rounded-t-xl flex items-center justify-center gap-1.5 border-b-2 transition ${
          activeTab === "THEME"
            ? "bg-white text-indigo-600 border-indigo-600"
            : "text-slate-500 border-transparent hover:text-slate-800"
        }`}
      >
        <Palette className="w-3.5 h-3.5" />
        <span>主题与域名</span>
      </button>

      <button
        type="button"
        onClick={() => setActiveTab("LEADS")}
        className={`py-2.5 rounded-t-xl flex items-center justify-center gap-1.5 border-b-2 transition ${
          activeTab === "LEADS"
            ? "bg-white text-indigo-600 border-indigo-600"
            : "text-slate-500 border-transparent hover:text-slate-800"
        }`}
      >
        <Inbox className="w-3.5 h-3.5" />
        <span>数据与留言</span>
        {leads.some((l) => !l.read) && (
          <span className="min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] leading-4 text-center">
            {leads.filter((l) => !l.read).length}
          </span>
        )}
      </button>
    </div>
  );
}
