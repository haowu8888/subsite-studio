"use client";

import React from "react";
import { CUSTOM_HTML_STARTERS, SiteMode } from "@/lib/templates";
import { Upload } from "lucide-react";
import type { NotifyFn } from "./types";

interface CustomHtmlPanelProps {
  customHtml: string;
  setCustomHtml: (html: string) => void;
  setMode: (mode: SiteMode) => void;
  notify: NotifyFn;
}

// TAB 1: 自定义 HTML 编辑器
export function CustomHtmlPanel({
  customHtml,
  setCustomHtml,
  setMode,
  notify,
}: CustomHtmlPanelProps) {
  function handleHtmlFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCustomHtml(reader.result);
        setMode("CUSTOM_HTML");
        notify("ok", `已导入文件：${file.name}`);
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-2xl bg-violet-50 border border-violet-200/80 text-xs text-violet-900 leading-relaxed">
        💡 <strong>安全沙盒独立网页模式：</strong>
        下方代码将在隔离的沙盒环境中全屏渲染，支持内联 CSS 与交互 JavaScript。
        想收集访客留言：给表单加上{" "}
        <code className="font-mono bg-white/70 px-1 rounded">data-subsite-lead</code>
        ，字段命名为 <code className="font-mono">name</code> /{" "}
        <code className="font-mono">contact</code> /{" "}
        <code className="font-mono">message</code>，提交内容会自动进入「数据与留言」。
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {CUSTOM_HTML_STARTERS.map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => setCustomHtml(st.html)}
              className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 font-medium transition"
            >
              模板：{st.name}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer font-medium text-slate-700">
          <Upload className="w-3.5 h-3.5" />
          <span>导入 .html</span>
          <input
            type="file"
            accept=".html,.htm"
            onChange={handleHtmlFileUpload}
            className="hidden"
          />
        </label>
      </div>

      <textarea
        rows={24}
        spellCheck={false}
        value={customHtml}
        onChange={(e) => setCustomHtml(e.target.value)}
        placeholder="<!DOCTYPE html>..."
        className="w-full p-4 rounded-2xl bg-slate-950 text-emerald-300 font-mono text-xs leading-relaxed border border-slate-800 outline-none"
      />
    </div>
  );
}
