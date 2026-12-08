"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, X } from "lucide-react";
import type { SiteUrls } from "./types";

interface ShareDialogProps {
  open: boolean;
  onClose: () => void;
  name: string;
  urls: SiteUrls;
  published: boolean;
  onPublish: () => void;
}

// 分享与双地址弹窗（始终挂载，copiedKey 状态在弹窗关闭后保留，与原行为一致）
export function ShareDialog({
  open,
  onClose,
  name,
  urls,
  published,
  onPublish,
}: ShareDialogProps) {
  const [copiedKey, setCopiedKey] = useState("");

  function copyLink(key: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-900">
            🎉 把「{name}」发给别人使用
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-slate-500 mb-5 leading-relaxed">
          系统已自动为该子网站同时绑定<strong>独立二级子域名</strong>与<strong>子路径</strong>两种访问入口：
        </p>

        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200/80">
            <div className="text-xs font-bold text-indigo-900 mb-1.5">
              方式一：专属二级子域名（独立品牌感最强）
            </div>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={urls.subdomainUrl}
                className="flex-1 px-3 py-2 rounded-xl bg-white border border-indigo-200 font-mono text-xs text-slate-800"
              />
              <button
                type="button"
                onClick={() => copyLink("modal-sub", urls.subdomainUrl)}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                {copiedKey === "modal-sub" ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === "modal-sub" ? "已复制" : "复制"}</span>
              </button>
              <a
                href={urls.subdomainUrl}
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-xl bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-bold text-slate-800 mb-1.5">
              方式二：免 DNS 子路径模式（任何网络环境即开即用）
            </div>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={urls.subpathUrl}
                className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 font-mono text-xs text-slate-800"
              />
              <button
                type="button"
                onClick={() => copyLink("modal-path", urls.subpathUrl)}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                {copiedKey === "modal-path" ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === "modal-path" ? "已复制" : "复制"}</span>
              </button>
              <a
                href={urls.subpathUrl}
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>

        <p className="mt-4 text-[11px] text-slate-400 leading-relaxed">
          💡 本地调试提示：若开启了系统代理工具（如 Clash），请确保 <code className="font-mono">*.localhost</code> 已加入代理绕过列表，或直接点击方式二子路径访问。
        </p>

        {!published && (
          <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-between">
            <span>⚠️ 当前为草稿状态，外部访客暂不可见</span>
            <button
              type="button"
              onClick={onPublish}
              className="font-bold underline"
            >
              立即公开上线
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
