// 请求用户填写的外部接口：连接时校验解析出的 IP，校验和连接用的是同一次 DNS 结果，
// 防止「检查时解析到公网、连接时解析到内网」的 DNS 重绑定
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import http from "node:http";
import https from "node:https";
import type { LookupFunction } from "node:net";
import { isPrivateIp } from "./url-guard";

export const PRIVATE_ADDRESS_ERROR = "出于安全原因，不允许使用内网或本机地址作为模型接口";
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;

export const publicOnlyLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (err, addresses: LookupAddress[]) => {
    if (err) return callback(err, "", 4);
    if (!addresses.length || addresses.some((a) => isPrivateIp(a.address))) {
      const blocked = Object.assign(new Error(PRIVATE_ADDRESS_ERROR), { code: "EPRIVATEADDR" });
      return callback(blocked, "", 4);
    }
    if (options.all) {
      (callback as unknown as (e: null, a: LookupAddress[]) => void)(null, addresses);
    } else {
      callback(null, addresses[0].address, addresses[0].family);
    }
  });
};

export interface GuardedResponse {
  ok: boolean;
  status: number;
  text: string;
}

/**
 * POST 一段 JSON。不跟随重定向（3xx 按失败返回）；超时会以 TimeoutError 拒绝，
 * 与 fetch + AbortSignal.timeout 的行为一致。
 * blockPrivate 为 true 时禁止连到内网 / 本机（设置 AI_ALLOW_PRIVATE_BASE_URL=true 可放行）。
 */
export function guardedPostJson(
  url: string,
  init: { headers: Record<string, string>; body: string; timeoutMs: number; blockPrivate: boolean }
): Promise<GuardedResponse> {
  const target = new URL(url);
  const client = target.protocol === "https:" ? https : http;
  const signal = AbortSignal.timeout(init.timeoutMs);
  const guard = init.blockPrivate && process.env.AI_ALLOW_PRIVATE_BASE_URL !== "true";

  return new Promise((resolve, reject) => {
    const req = client.request(
      target,
      {
        method: "POST",
        headers: { ...init.headers, "Content-Length": Buffer.byteLength(init.body) },
        signal,
        ...(guard ? { lookup: publicOnlyLookup } : {}),
      },
      (res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_RESPONSE_BYTES) {
            req.destroy(new Error("接口返回内容过大"));
            return;
          }
          chunks.push(chunk);
        });
        res.on("end", () => {
          const status = res.statusCode ?? 0;
          resolve({
            ok: status >= 200 && status < 300,
            status,
            text: Buffer.concat(chunks).toString("utf8"),
          });
        });
        res.on("error", reject);
      }
    );
    req.on("error", (err) => reject(signal.aborted ? signal.reason : err));
    req.end(init.body);
  });
}

/**
 * 以 SSE 流式方式 POST 到 OpenAI 兼容接口（同样受 SSRF DNS 绑定校验保护）。
 * 若上游返回非 SSE 的普通 JSON 响应，也会自动兼容解析出完整内容。
 */
export function guardedPostOpenAiStream(
  url: string,
  init: {
    headers: Record<string, string>;
    body: string;
    timeoutMs: number;
    blockPrivate: boolean;
    onChunk?: (delta: string, accumulated: string) => void;
    abortSignal?: AbortSignal;
  }
): Promise<{ ok: boolean; status: number; content: string; rawError: string }> {
  const target = new URL(url);
  const client = target.protocol === "https:" ? https : http;
  const timeoutSignal = AbortSignal.timeout(init.timeoutMs);
  const signal = init.abortSignal
    ? AbortSignal.any([timeoutSignal, init.abortSignal])
    : timeoutSignal;
  const guard =
    init.blockPrivate && process.env.AI_ALLOW_PRIVATE_BASE_URL !== "true";

  return new Promise((resolve, reject) => {
    const req = client.request(
      target,
      {
        method: "POST",
        headers: {
          ...init.headers,
          Accept: "text/event-stream, application/json",
          "Content-Length": Buffer.byteLength(init.body),
        },
        signal,
        ...(guard ? { lookup: publicOnlyLookup } : {}),
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const ok = status >= 200 && status < 300;
        const contentType = String(res.headers["content-type"] || "").toLowerCase();
        const isSse = ok && contentType.includes("text/event-stream");

        let totalBytes = 0;
        let lineBuf = "";
        let accumulated = "";
        const rawChunks: Buffer[] = [];

        res.on("data", (chunk: Buffer) => {
          totalBytes += chunk.length;
          if (totalBytes > MAX_RESPONSE_BYTES) {
            req.destroy(new Error("接口返回内容过大"));
            return;
          }
          if (!isSse) {
            rawChunks.push(chunk);
            return;
          }
          lineBuf += chunk.toString("utf8");
          const lines = lineBuf.split(/\r?\n/);
          lineBuf = lines.pop() ?? "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const payload = trimmed.slice(5).trim();
            if (!payload || payload === "[DONE]") continue;
            try {
              const parsed = JSON.parse(payload);
              const delta = parsed.choices?.[0]?.delta?.content;
              if (typeof delta === "string" && delta) {
                accumulated += delta;
                init.onChunk?.(delta, accumulated);
              }
            } catch {
              // 忽略非标准片段
            }
          }
        });

        res.on("end", () => {
          if (isSse) {
            resolve({ ok: true, status, content: accumulated, rawError: "" });
            return;
          }
          const rawText = Buffer.concat(rawChunks).toString("utf8");
          if (!ok) {
            resolve({ ok: false, status, content: "", rawError: rawText });
            return;
          }
          try {
            const data = JSON.parse(rawText);
            const text: string = data.choices?.[0]?.message?.content || "";
            if (text) init.onChunk?.(text, text);
            resolve({ ok: true, status, content: text, rawError: "" });
          } catch {
            resolve({ ok: true, status, content: rawText, rawError: "" });
          }
        });

        res.on("error", reject);
      }
    );

    req.on("error", (err) => reject(signal.aborted ? signal.reason : err));
    req.end(init.body);
  });
}
