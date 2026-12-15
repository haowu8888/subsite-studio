"use client";

import { useCallback, useEffect, useState } from "react";
import type { PassUiState } from "@/lib/pass/ui";

export function usePassBalance(initial?: PassUiState | null) {
  const [passState, setPassState] = useState<PassUiState | null>(
    initial ?? null
  );
  const [refreshing, setRefreshing] = useState(false);

  const enabled = Boolean(passState?.enabled);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    setRefreshing(true);
    try {
      const res = await fetch("/api/pass/balance", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data && typeof data.balance === "number") {
        setPassState({
          enabled: Boolean(data.enabled),
          balance: data.balance,
          pointCost: Number(data.pointCost || 0),
          linked: Boolean(data.linked),
          stale: Boolean(data.stale),
          links: data.links || null,
        });
      }
    } catch {
      // 忽略网络错误，保留当前显示值
    } finally {
      setRefreshing(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    };
    const onFocus = () => {
      void refresh();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, refresh]);

  const setBalance = useCallback((balance: number) => {
    setPassState((prev) => (prev ? { ...prev, balance, stale: false } : prev));
  }, []);

  return { passState, refreshing, refresh, setBalance };
}
