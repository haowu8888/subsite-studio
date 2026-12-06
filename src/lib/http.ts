import { NextRequest, NextResponse } from "next/server";

/** 解析 JSON 请求体，格式错误或不是对象时返回 null */
export async function readJson(
  req: NextRequest
): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function badJson() {
  return NextResponse.json({ error: "请求数据格式不正确" }, { status: 400 });
}

export function getClientIp(req: NextRequest): string {
  // 优先使用反向代理写入的 X-Real-IP；X-Forwarded-For 取最后一跳（由最近的代理追加，客户端无法伪造）
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return "unknown";
}

export function isHttpsRequest(req: NextRequest): boolean {
  const proto = req.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return req.nextUrl.protocol === "https:";
}

// ---- 进程内滑动窗口限流（单实例部署足够；多实例需换成 Redis） ----

interface Bucket {
  hits: number[];
}

const globalForLimiter = globalThis as unknown as {
  rateBuckets?: Map<string, Bucket>;
};
const buckets = (globalForLimiter.rateBuckets ??= new Map<string, Bucket>());

let lastSweep = Date.now();
function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    // 最长窗口为 1 天，超过即可回收
    if (!bucket.hits.length || now - bucket.hits[bucket.hits.length - 1] > 86_400_000) {
      buckets.delete(key);
    }
  }
}

/**
 * 检查并记录一次请求。超出限制时返回需等待的秒数，否则返回 0。
 */
export function rateLimit(key: string, limit: number, windowMs: number): number {
  const now = Date.now();
  sweep(now);
  const bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
  if (bucket.hits.length >= limit) {
    buckets.set(key, bucket);
    return Math.max(1, Math.ceil((bucket.hits[0] + windowMs - now) / 1000));
  }
  bucket.hits.push(now);
  buckets.set(key, bucket);
  return 0;
}

/** 只查看是否已超限，不记录本次 */
export function isRateLimited(key: string, limit: number, windowMs: number): number {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket) return 0;
  const hits = bucket.hits.filter((t) => now - t < windowMs);
  if (hits.length < limit) return 0;
  return Math.max(1, Math.ceil((hits[0] + windowMs - now) / 1000));
}

export function resetRateLimit(key: string) {
  buckets.delete(key);
}

export function tooManyRequests(retryAfter: number, message?: string) {
  const minutes = Math.ceil(retryAfter / 60);
  return NextResponse.json(
    {
      error:
        message ||
        `操作过于频繁，请 ${retryAfter < 90 ? `${retryAfter} 秒` : `${minutes} 分钟`}后再试`,
    },
    { status: 429, headers: { "Retry-After": String(retryAfter) } }
  );
}
