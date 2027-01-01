"use client";

import React, { useMemo, useRef, useState } from "react";
import { CUSTOM_HTML_STARTERS, SiteMode } from "@/lib/templates";
import {
  Check,
  Copy,
  Download,
  Maximize2,
  MessageSquarePlus,
  Replace,
  Search,
  Upload,
  X,
} from "lucide-react";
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

function CodeAreaWithGutter({
  value,
  onChange,
  rows,
  className = "",
}: {
  value: string;
  onChange: (next: string) => void;
  rows: number;
  className?: string;
}) {
  const gutterRef = useRef<HTMLPreElement>(null);
  const lineCount = value ? value.split("\n").length : 1;
  const lineNumbers = useMemo(
    () => Array.from({ length: lineCount }, (_, i) => i + 1).join("\n"),
    [lineCount]
  );

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = value.slice(0, start) + "  " + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  }

  return (
    <div
      className={`flex rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden focus-within:border-indigo-500 ${className}`}
    >
      <pre
        ref={gutterRef}
        aria-hidden="true"
        className="select-none py-4 px-2.5 text-right font-mono text-[11px] leading-relaxed text-slate-600 bg-slate-900/70 border-r border-slate-800/80 overflow-hidden shrink-0 min-w-[38px]"
      >
        {lineNumbers}
      </pre>
      <textarea
        rows={rows}
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        onScroll={(e) => {
          if (gutterRef.current) {
            gutterRef.current.scrollTop = e.currentTarget.scrollTop;
          }
        }}
        placeholder="<!DOCTYPE html>..."
        className="flex-1 p-4 bg-transparent text-emerald-300 font-mono text-xs leading-relaxed outline-none resize-y whitespace-pre overflow-x-auto"
      />
    </div>
  );
}

// TAB 1: 自定义 HTML 编辑器（支持行号、查找替换、全屏编辑）
export function CustomHtmlPanel({
  customHtml,
  setCustomHtml,
  setMode,
  notify,
}: CustomHtmlPanelProps) {
  const [copied, setCopied] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [findText, setFindText] = useState("");
  const [replaceText, setReplaceText] = useState("");
  const [fullscreen, setFullscreen] = useState(false);

  const lineCount = customHtml ? customHtml.split("\n").length : 0;
  const matchCount = useMemo(() => {
    if (!findText) return 0;
    return customHtml.split(findText).length - 1;
  }, [customHtml, findText]);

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

  function handleApplyStarter(name: string, html: string) {
    if (
      customHtml.trim() &&
      !window.confirm(`载入模板「${name}」将覆盖当前 HTML 代码，确定继续吗？`)
    ) {
      return;
    }
    setCustomHtml(html);
    notify("ok", `已载入模板：${name}`);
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

  function handleReplaceAll() {
    if (!findText) return;
    const count = customHtml.split(findText).length - 1;
    if (count === 0) {
      notify("err", `未找到匹配内容「${findText}」`);
      return;
    }
    setCustomHtml(customHtml.split(findText).join(replaceText));
    notify("ok", `已替换 ${count} 处匹配内容`);
  }

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-2xl bg-violet-50 border border-violet-200/80 text-xs text-violet-900 leading-relaxed">
        💡 <strong>安全沙盒独立网页模式：</strong>
        下方代码将在隔离的沙盒环境中全屏渲染，支持内联 CSS、交互 JS 与剪贴板复制。
        收集访客留言：给表单加上{" "}
        <code className="font-mono bg-white/70 px-1 rounded">data-subsite-lead</code>
        （字段 <code className="font-mono">name</code> /{" "}
        <code className="font-mono">contact</code> /{" "}
        <code className="font-mono">message</code>）。
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {CUSTOM_HTML_STARTERS.map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => handleApplyStarter(st.name, st.html)}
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
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 hover:border-indigo-300 hover:text-indigo-600 font-semibold text-slate-700 transition"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 text-indigo-600" />
            <span>插入表单</span>
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-medium transition ${
              searchOpen
                ? "bg-indigo-50 border-indigo-300 text-indigo-700"
                : "bg-white border-slate-200 hover:border-slate-300 text-slate-700"
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>查找替换</span>
          </button>
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 hover:border-slate-300 font-medium text-slate-700 transition"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? "已复制" : "复制"}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 hover:border-slate-300 font-medium text-slate-700 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>导出</span>
          </button>
          <button
            type="button"
            onClick={() => setFullscreen(true)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 hover:border-indigo-300 hover:text-indigo-600 font-medium text-slate-700 transition"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>全屏</span>
          </button>
        </div>

        <span className="font-mono text-slate-400">
          {lineCount} 行 · {customHtml.length.toLocaleString()} 字符
        </span>
      </div>

      {/* 查找与替换栏 */}
      {searchOpen && (
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={findText}
              onChange={(e) => setFindText(e.target.value)}
              placeholder="查找内容..."
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-xs outline-none focus:border-indigo-500"
            />
            <input
              type="text"
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              placeholder="替换为..."
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-xs outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-500">
              {findText ? `匹配到 ${matchCount} 处` : "输入关键字快速查找替换"}
            </span>
            <button
              type="button"
              disabled={!findText || matchCount === 0}
              onClick={handleReplaceAll}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-[11px] font-semibold"
            >
              <Replace className="w-3 h-3" />
              <span>全部替换</span>
            </button>
          </div>
        </div>
      )}

      <CodeAreaWithGutter value={customHtml} onChange={setCustomHtml} rows={22} />

      {/* 全屏代码编辑弹窗 */}
      {fullscreen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm p-4 sm:p-6 flex flex-col">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl flex-1 flex flex-col overflow-hidden shadow-2xl">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3 text-slate-200 text-xs">
              <div className="flex items-center gap-3">
                <span className="font-bold text-sm">全屏 HTML 代码编辑器</span>
                <span className="font-mono text-slate-400">
                  {lineCount} 行 · {customHtml.length.toLocaleString()} 字符
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleInsertLeadForm}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium"
                >
                  + 插入留资表单
                </button>
                <button
                  type="button"
                  onClick={() => setFullscreen(false)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>退出全屏</span>
                </button>
              </div>
            </div>
            <CodeAreaWithGutter
              value={customHtml}
              onChange={setCustomHtml}
              rows={32}
              className="flex-1 rounded-none border-0"
            />
          </div>
        </div>
      )}
    </div>
  );
}
