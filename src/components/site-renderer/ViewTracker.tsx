"use client";

import { useEffect } from "react";

// 浏览量与访客来源统计：在浏览器里上报，服务端负责去重、过滤爬虫与站主自己的访问
export function ViewTracker({ siteId }: { siteId: string }) {
  useEffect(() => {
    fetch("/api/public/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        siteId,
        referrer: typeof document !== "undefined" ? document.referrer : "",
      }),
      keepalive: true,
    }).catch(() => {});
  }, [siteId]);
  return null;
}
