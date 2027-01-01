"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Lock,
  QrCode,
  Share2,
  X,
} from "lucide-react";
import { generateQrSvg } from "@/lib/qrcode";
import type { SiteUrls } from "./types";

interface ShareDialogProps {
  open: boolean;
  onClose: () => void;
  name: string;
  description?: string;
  urls: SiteUrls;
  customDomain?: string;
  published: boolean;
  hasPassword?: boolean;
  onPublish: () => void;
}

// 分享、双地址与二维码下载弹窗
export function ShareDialog({
  open,
  onClose,
  name,
  description = "",
  urls,
  customDomain = "",
  published,
  hasPassword = false,
  onPublish,
}: ShareDialogProps) {
  const [copiedKey, setCopiedKey] = useState("");
  const [qrTarget, setQrTarget] = useState<"subpath" | "subdomain" | "custom">(
    "subpath"
  );

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const customUrl = customDomain ? `https://${customDomain}` : "";
  const activeQrUrl =
    qrTarget === "custom" && customUrl
      ? customUrl
      : qrTarget === "subdomain"
      ? urls.subdomainUrl
      : urls.subpathUrl;

  const qrSvg = useMemo(() => {
    if (!open) return "";
    try {
      return generateQrSvg(activeQrUrl);
    } catch {
      return "";
    }
  }, [open, activeQrUrl]);

  function copyLink(key: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  function downloadQrPng() {
    if (!qrSvg) return;
    const img = new Image();
    const svgBlob = new Blob([qrSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      const size = 512;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0, size, size);
        const pngUrl = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = pngUrl;
        a.download = `${name || "subsite"}-qrcode.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  if (!open) return null;

  const shareText = `✨ 欢迎访问「${name}」${
    description ? `\n${description}` : ""
  }${customUrl ? `\n🌍 独立域名：${customUrl}` : ""}\n🌐 专属地址：${
    urls.subdomainUrl
  }\n🔗 备用地址：${urls.subpathUrl}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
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
          系统已自动为该子网站绑定<strong>独立二级子域名</strong>与<strong>子路径</strong>双入口，支持直接扫码访问或下载二维码海报素材：
        </p>

        <div className="space-y-3.5">
          {customUrl && (
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
              <div className="text-xs font-bold text-emerald-900 mb-1.5 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-emerald-600" />
                <span>已绑定自定义独立域名</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={customUrl}
                  className="flex-1 px-3 py-2 rounded-xl bg-white border border-emerald-200 font-mono text-xs text-slate-800"
                />
                <button
                  type="button"
                  onClick={() => copyLink("modal-custom", customUrl)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                >
                  {copiedKey === "modal-custom" ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === "modal-custom" ? "已复制" : "复制"}</span>
                </button>
                <a
                  href={customUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-xl bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          )}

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
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0"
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
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0"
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

          {/* 扫码访问二维码卡片 */}
          {qrSvg && (
            <div className="p-4 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row items-center gap-4">
              <div
                className="w-28 h-28 shrink-0 rounded-2xl border border-slate-200 p-1.5 bg-white"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
              <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <QrCode className="w-4 h-4 text-indigo-600" />
                  <span>微信 / 手机扫码直达二维码</span>
                </div>
                <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setQrTarget("subpath")}
                    className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                      qrTarget === "subpath"
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    子路径码
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrTarget("subdomain")}
                    className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                      qrTarget === "subdomain"
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    子域名码
                  </button>
                  {customUrl && (
                    <button
                      type="button"
                      onClick={() => setQrTarget("custom")}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                        qrTarget === "custom"
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      独立域名码
                    </button>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 font-mono truncate">
                  {activeQrUrl}
                </div>
                <button
                  type="button"
                  onClick={downloadQrPng}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 text-xs font-semibold transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>下载高清 PNG 二维码</span>
                </button>
              </div>
            </div>
          )}

          {/* 一键复制推广文案 */}
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200/90 bg-white">
            <div className="text-xs text-slate-600">
              <div className="font-semibold text-slate-800">
                一键复制群聊/朋友圈推荐文案
              </div>
              <div className="text-[11px] text-slate-400">
                包含站点名称、简介与访问地址
              </div>
            </div>
            <button
              type="button"
              onClick={() => copyLink("modal-copywriting", shareText)}
              className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition"
            >
              {copiedKey === "modal-copywriting" ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Share2 className="w-3.5 h-3.5" />
              )}
              <span>
                {copiedKey === "modal-copywriting" ? "文案已复制" : "复制分享文案"}
              </span>
            </button>
          </div>
        </div>

        {hasPassword && (
          <div className="mt-3 p-3 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>该站点已开启访问密码保护，访客需输入密码才可浏览内容。</span>
          </div>
        )}

        {!published && (
          <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-between">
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
