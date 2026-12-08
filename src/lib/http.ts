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

/**
 * 客户端 IP 只从 CLIENT_IP_HEADER 指定的请求头读取（默认 x-real-ip）。
 * 这个头必须由反向代理覆盖写入，否则客户端可以伪造它绕过按 IP 的限流；
 * 选 x-forwarded-for 时取最后一项（最近一层代理追加的）。
 */
export function getClientIp(req: NextRequest): string {
  const header = (process.env.CLIENT_IP_HEADER || "x-real-ip").trim().toLowerCase();
  const value = req.headers.get(header);
  if (!value) return "unknown";
  const parts = value.split(",").map((p) => p.trim()).filter(Boolean);
  return parts[parts.length - 1] || "unknown";
}

export function isHttpsRequest(req: NextRequest): boolean {
  const proto = req.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return req.nextUrl.protocol === "https:";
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
