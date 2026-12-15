import type { NextRequest } from "next/server";
import { resolvePlatformHost } from "@/lib/domain";
import { isHttpsRequest } from "@/lib/http";

export interface PassConfig {
  url: string;
  clientId: string;
  clientSecret: string;
  platformAiPoints: number;
}

export interface PassLinks {
  centerUrl: string;
  shopUrl: string;
}

function parsePositiveInt(raw: string | undefined, fallback: number, name: string): number {
  const value = (raw || "").trim();
  if (!value) return fallback;
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1 || n > 10000) {
    throw new Error(`${name} 必须为 1–10000 的正整数`);
  }
  return n;
}

/**
 * 读取 Haowu 通行证配置。
 * PASS_URL / PASS_CLIENT_ID / PASS_CLIENT_SECRET 必须同时填写或同时留空。
 */
export function getPassConfig(): PassConfig | null {
  const urlRaw = (process.env.PASS_URL || "").trim().replace(/\/+$/, "");
  const clientId = (process.env.PASS_CLIENT_ID || "").trim();
  const clientSecret = (process.env.PASS_CLIENT_SECRET || "").trim();

  const filled = [urlRaw, clientId, clientSecret].filter(Boolean).length;
  if (filled === 0) return null;
  if (filled < 3) {
    throw new Error(
      "PASS_URL、PASS_CLIENT_ID、PASS_CLIENT_SECRET 必须同时配置或同时留空"
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(urlRaw);
  } catch {
    throw new Error(`PASS_URL 格式不正确：${urlRaw}`);
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error(`PASS_URL 必须使用 http 或 https 协议：${urlRaw}`);
  }

  return {
    url: urlRaw,
    clientId,
    clientSecret,
    platformAiPoints: parsePositiveInt(
      process.env.PASS_PLATFORM_AI_POINTS,
      1,
      "PASS_PLATFORM_AI_POINTS"
    ),
  };
}

export function isPassEnabled(): boolean {
  return Boolean(getPassConfig());
}

export function getPassLinks(): PassLinks | null {
  const cfg = getPassConfig();
  if (!cfg) return null;
  return {
    centerUrl: `${cfg.url}/`,
    shopUrl: `${cfg.url}/#shop`,
  };
}

export function getPlatformAiPointCost(): number {
  return getPassConfig()?.platformAiPoints ?? 0;
}

/**
 * 计算主站对外 Origin，用于拼接通行证 OAuth 回调地址。
 * 优先 APP_ORIGIN，其次 NEXT_PUBLIC_SITE_URL，最后根据请求 Host 推导主站地址。
 */
export function resolvePassAppOrigin(req: NextRequest): string {
  const configured =
    (process.env.APP_ORIGIN || "").trim() ||
    (process.env.NEXT_PUBLIC_SITE_URL || "").trim();
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      // 忽略无效配置，回退到请求头推导
    }
  }

  const rawHost =
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    process.env.NEXT_PUBLIC_ROOT_DOMAIN ||
    "localhost:3000";
  const resolved = resolvePlatformHost(rawHost.split(",")[0].trim());
  const protocol = isHttpsRequest(req) ? "https" : resolved.protocol;
  return `${protocol}://${resolved.baseHost}${resolved.port ? `:${resolved.port}` : ""}`;
}

export function getPassRedirectUri(req: NextRequest): string {
  return `${resolvePassAppOrigin(req)}/auth/callback`;
}
