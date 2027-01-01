import type { AiGenerateResult, CurrentSiteContext } from "./ai-generator";

export interface StreamGenerateRequest {
  prompt: string;
  siteName?: string;
  outputMode: "TEMPLATE" | "CUSTOM_HTML";
  editMode?: "CREATE" | "REFINE";
  currentSite?: CurrentSiteContext;
}

export interface StreamGenerateOutcome {
  ok: boolean;
  result?: AiGenerateResult;
  billing?: { charged: number; balance: number | null };
  balance?: number;
  error?: string;
}

/**
 * 以 SSE 流式调用 /api/ai/generate，实时回调已生成字符数与尾部片段，
 * 同时兼容服务端返回普通 JSON 错误（如 400 / 402 / 429）。
 */
export async function requestAiGenerateStream(
  payload: StreamGenerateRequest,
  options: {
    signal?: AbortSignal;
    onProgress?: (chars: number, preview: string) => void;
    onBalance?: (balance: number) => void;
  } = {}
): Promise<StreamGenerateOutcome> {
  const res = await fetch("/api/ai/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, stream: true }),
    signal: options.signal,
  });

  const contentType = res.headers.get("content-type") || "";
  if (!res.ok || !contentType.includes("text/event-stream") || !res.body) {
    const data = await res.json().catch(() => ({}));
    if (typeof data.balance === "number") options.onBalance?.(data.balance);
    if (typeof data.billing?.balance === "number") {
      options.onBalance?.(data.billing.balance);
    }
    if (!res.ok) {
      return { ok: false, error: data.error || "AI 生成失败", balance: data.balance };
    }
    return {
      ok: true,
      result: data.result,
      billing: data.billing,
      balance: data.billing?.balance ?? data.balance,
    };
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let currentEvent = "";
  let outcome: StreamGenerateOutcome | null = null;

  const processBlock = (block: string) => {
    const lines = block.split(/\r?\n/);
    let eventName = currentEvent || "message";
    const dataLines: string[] = [];
    for (const line of lines) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }
    currentEvent = "";
    if (dataLines.length === 0) return;
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(dataLines.join("\n"));
    } catch {
      return;
    }

    if (eventName === "start") {
      const billing = data.billing as { balance?: number } | undefined;
      if (typeof billing?.balance === "number") {
        options.onBalance?.(billing.balance);
      }
    } else if (eventName === "progress") {
      options.onProgress?.(
        Number(data.chars) || 0,
        typeof data.preview === "string" ? data.preview : ""
      );
    } else if (eventName === "done") {
      const billing = data.billing as
        | { charged: number; balance: number | null }
        | undefined;
      if (typeof billing?.balance === "number") {
        options.onBalance?.(billing.balance);
      }
      outcome = {
        ok: true,
        result: data.result as AiGenerateResult,
        billing,
        balance: billing?.balance ?? undefined,
      };
    } else if (eventName === "error") {
      if (typeof data.balance === "number") {
        options.onBalance?.(data.balance);
      }
      outcome = {
        ok: false,
        error: typeof data.error === "string" ? data.error : "AI 生成失败",
        balance: typeof data.balance === "number" ? data.balance : undefined,
      };
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() ?? "";
    for (const part of parts) {
      if (part.trim()) processBlock(part);
    }
  }
  if (buffer.trim()) processBlock(buffer);

  return outcome ?? { ok: false, error: "AI 流式响应意外中断，请重试" };
}
