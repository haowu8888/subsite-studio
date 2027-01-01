"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  aiPrompt: string;
  showInExplore: boolean;
  customDomain: string;
  notifyEmail: boolean;
  notifyWebhookUrl: string;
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
    values.aiPrompt,
    values.showInExplore,
    values.customDomain,
    values.notifyEmail,
    values.notifyWebhookUrl,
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

// 支持 Ctrl+S / Cmd+S 快捷保存（使用 ref 避免每次渲染重复绑解绑，并防重入）
export function useSaveShortcut(onSave: () => void, disabled = false) {
  const onSaveRef = useRef(onSave);
  const disabledRef = useRef(disabled);
  onSaveRef.current = onSave;
  disabledRef.current = disabled;

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!disabledRef.current) {
          onSaveRef.current();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}

// 防抖值 Hook（用于大 HTML 源码编辑时避免每次敲键都重载 iframe）
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

// 全局轻提示状态（自动清理旧定时器，避免新提示被提前清除）
export function useToast() {
  const [toast, setToast] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((type: "ok" | "err", text: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ type, text });
    timerRef.current = setTimeout(() => {
      setToast(null);
      timerRef.current = null;
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return { toast, notify };
}
