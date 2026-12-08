"use client";

import { useEffect, useRef, useState } from "react";
import type {
  SiteContentConfig,
  SiteMode,
  TemplateKey,
  ThemeConfig,
} from "@/lib/templates";

interface TrackedEditorValues {
  name: string;
  slug: string;
  description: string;
  favicon: string;
  mode: SiteMode;
  templateKey: TemplateKey;
  theme: ThemeConfig;
  content: SiteContentConfig;
  customHtml: string;
  showInExplore: boolean;
}

// 未保存变更追踪：首次挂载后任何受追踪字段变化都标记为 dirty，并在离开页面时提示
export function useUnsavedChanges(values: TrackedEditorValues) {
  const [isDirty, setIsDirty] = useState(false);
  const didMountRef = useRef(false);
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    setIsDirty(true);
  }, [
    values.name,
    values.slug,
    values.description,
    values.favicon,
    values.mode,
    values.templateKey,
    values.theme,
    values.content,
    values.customHtml,
    values.showInExplore,
  ]);

  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  return { isDirty, setIsDirty };
}

// 支持 Ctrl+S / Cmd+S 快捷保存（每次渲染重新绑定，始终调用最新的 onSave）
export function useSaveShortcut(onSave: () => void) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        onSave();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });
}

// 全局轻提示状态
export function useToast() {
  const [toast, setToast] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  function notify(type: "ok" | "err", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  }

  return { toast, notify };
}
