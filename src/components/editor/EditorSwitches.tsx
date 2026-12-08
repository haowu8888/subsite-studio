"use client";

import type { SiteMode } from "@/lib/templates";
import type { MobilePane } from "./types";

interface MobilePaneSwitchProps {
  mobilePane: MobilePane;
  setMobilePane: (pane: MobilePane) => void;
}

// 移动端编辑/预览切换条
export function MobilePaneSwitch({
  mobilePane,
  setMobilePane,
}: MobilePaneSwitchProps) {
  return (
    <div className="flex lg:hidden bg-white border-b border-slate-200 px-4 py-2 gap-2">
      <button
        type="button"
        onClick={() => setMobilePane("EDIT")}
        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
          mobilePane === "EDIT"
            ? "bg-indigo-600 text-white"
            : "bg-slate-100 text-slate-600"
        }`}
      >
        编辑配置
      </button>
      <button
        type="button"
        onClick={() => setMobilePane("PREVIEW")}
        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
          mobilePane === "PREVIEW"
            ? "bg-indigo-600 text-white"
            : "bg-slate-100 text-slate-600"
        }`}
      >
        实时预览效果
      </button>
    </div>
  );
}

interface MobileModeSwitchProps {
  mode: SiteMode;
  setMode: (mode: SiteMode) => void;
}

// 移动端补一个模式切换
export function MobileModeSwitch({ mode, setMode }: MobileModeSwitchProps) {
  return (
    <div className="flex lg:hidden items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
      <span className="font-semibold text-slate-700">当前建站引擎：</span>
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => setMode("TEMPLATE")}
          className={`px-2.5 py-1 rounded-lg font-semibold ${
            mode === "TEMPLATE"
              ? "bg-indigo-600 text-white"
              : "bg-white border"
          }`}
        >
          模板模式
        </button>
        <button
          type="button"
          onClick={() => setMode("CUSTOM_HTML")}
          className={`px-2.5 py-1 rounded-lg font-semibold ${
            mode === "CUSTOM_HTML"
              ? "bg-violet-600 text-white"
              : "bg-white border"
          }`}
        >
          自定义 HTML
        </button>
      </div>
    </div>
  );
}

interface EditorToastProps {
  toast: { type: "ok" | "err"; text: string } | null;
}

// 全局轻提示
export function EditorToast({ toast }: EditorToastProps) {
  if (!toast) return null;
  return (
    <div
      className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl shadow-xl text-xs sm:text-sm font-semibold ${
        toast.type === "ok"
          ? "bg-slate-900 text-white"
          : "bg-rose-600 text-white"
      }`}
    >
      {toast.text}
    </div>
  );
}
