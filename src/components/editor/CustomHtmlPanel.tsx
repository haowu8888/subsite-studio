"use client";

import React, { useState } from "react";
import { CUSTOM_HTML_STARTERS, SiteMode } from "@/lib/templates";
import { Check, Copy, Download, MessageSquarePlus, Upload } from "lucide-react";
import type { NotifyFn } from "./types";

interface CustomHtmlPanelProps {
  customHtml: string;
  setCustomHtml: (html: string) => void;
  setMode: (mode: SiteMode) => void;
  notify: NotifyFn;
}

const LEAD_FORM_SNIPPET = `
<!-- 灵站工坊内置留资表单（提交自动进入控制台「数据与留言」） -->
<form data-subsite-lead style="max-width:440px;margin:32px auto;padding:20px;border:1px solid rgba(148,163,184,0.3);border-radius:16px;display:flex;flex-direction:column;gap:12px;">
  <h3 style="margin:0;font-size:18px;">在线咨询与预约</h3>
  <input name="name" required placeholder="您的称呼 *" style="padding:10px 12px;border-radius:10px;border:1px solid #cbd5e1;" />
  <input name="contact" required placeholder="微信 / 手机 / 邮箱 *" style="padding:10px 12px;border-radius:10px;border:1px solid #cbd5e1;" />
  <textarea name="message" rows="3" required placeholder="留言内容 *" style="padding:10px 12px;border-radius:10px;border:1px solid #cbd5e1;"></textarea>
  <button type="submit" style="padding:10px 16px;border:none;border-radius:10px;background:#4f46e5;color:#fff;font-weight:600;cursor:pointer;">提交留言</button>
</form>
`;

// TAB 1: 自定义 HTML 编辑器
export function CustomHtmlPanel({
  customHtml,
  setCustomHtml,
  setMode,
  notify,
}: CustomHtmlPanelProps) {
  const [copied, setCopied] = useState(false);
  const lineCount = customHtml ? customHtml.split("\n").length : 0;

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

  function handleCopyCode() {
    navigator.clipboard?.writeText(customHtml);
    setCopied(true);
    notify("ok", "已复制全部 HTML 源码");
    setTimeout(() => setCopied(false), 2000);
  }

  function handleDownloadHtml() {
    const blob = new Blob([customHtml || ""], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "index.html";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleInsertLeadForm() {
    const bodyCloseIdx = customHtml.toLowerCase().lastIndexOf("</body>");
    if (bodyCloseIdx !== -1) {
      setCustomHtml(
        customHtml.slice(0, bodyCloseIdx) +
          LEAD_FORM_SNIPPET +
          customHtml.slice(bodyCloseIdx)
      );
    } else {
      setCustomHtml(customHtml + "\n" + LEAD_FORM_SNIPPET);
    }
    notify("ok", "已插入访客留资表单代码，右侧可直接预览效果");
  }

  function handleCodeKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next =
        customHtml.slice(0, start) + "  " + customHtml.slice(end);
      setCustomHtml(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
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

      {/* 代码快捷工具栏 */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-100/90 border border-slate-200/80 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleInsertLeadForm}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-indigo-300 hover:text-indigo-600 font-semibold text-slate-700 transition"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 text-indigo-600" />
            <span>插入留资表单</span>
          </button>
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-slate-300 font-medium text-slate-700 transition"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? "已复制" : "复制代码"}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-slate-300 font-medium text-slate-700 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>导出 .html</span>
          </button>
        </div>

        <span className="font-mono text-slate-400">
          {lineCount} 行 · {customHtml.length.toLocaleString()} 字符
        </span>
      </div>

      <textarea
        rows={22}
        spellCheck={false}
        value={customHtml}
        onChange={(e) => setCustomHtml(e.target.value)}
        onKeyDown={handleCodeKeyDown}
        placeholder="<!DOCTYPE html>..."
        className="w-full p-4 rounded-2xl bg-slate-950 text-emerald-300 font-mono text-xs leading-relaxed border border-slate-800 outline-none focus:border-indigo-500"
      />
    </div>
  );
}
