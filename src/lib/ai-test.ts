import { checkHttpBaseUrlFormat } from "./ai-config";
import { guardedPostJson } from "./guarded-fetch";
import { checkPublicHttpUrl } from "./url-guard";

export async function testAiConnection(input: {
  baseUrl: string;
  model: string;
  apiKey: string;
  blockPrivate: boolean;
}): Promise<
  | { ok: true; latencyMs: number; model: string; reply: string }
  | { ok: false; error: string }
> {
  const baseUrl = input.baseUrl.trim().replace(/\/+$/, "");
  const model = input.model.trim();
  const apiKey = input.apiKey.trim();

  if (!baseUrl || !model || !apiKey) {
    return {
      ok: false,
      error: "请完整填写 Base URL、模型名称与 API Key 后再测试",
    };
  }

  const formatError = checkHttpBaseUrlFormat(baseUrl);
  if (formatError) {
    return { ok: false, error: formatError };
  }

  if (input.blockPrivate) {
    const urlError = await checkPublicHttpUrl(baseUrl);
    if (urlError) {
      return { ok: false, error: urlError };
    }
  }

  try {
    const start = Date.now();
    const endpoint = baseUrl.endsWith("/chat/completions")
      ? baseUrl
      : `${baseUrl}/chat/completions`;

    const resp = await guardedPostJson(endpoint, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      timeoutMs: 15000,
      blockPrivate: input.blockPrivate,
      body: JSON.stringify({
        model,
        max_tokens: 16,
        temperature: 0,
        messages: [{ role: "user", content: "请仅回复 OK 两个字母" }],
      }),
    });

    const latencyMs = Date.now() - start;
    const rawText = resp.text;

    if (!resp.ok) {
      let detail = "请检查 Base URL、模型名称与 API Key";
      try {
        const errJson = JSON.parse(rawText);
        detail = String(
          errJson.error?.message || errJson.message || detail
        ).slice(0, 200);
      } catch {}
      return {
        ok: false,
        error: `模型接口返回 HTTP ${resp.status}：${detail}`,
      };
    }

    let data: { model?: string; choices?: { message?: { content?: string } }[] };
    try {
      data = JSON.parse(rawText);
    } catch {
      return {
        ok: false,
        error: "接口返回的不是 OpenAI 兼容格式，请检查 Base URL",
      };
    }
    const reply = String(data.choices?.[0]?.message?.content || "OK").trim();

    return {
      ok: true,
      latencyMs,
      model: data.model || model,
      reply: reply.slice(0, 40),
    };
  } catch (err) {
    const isTimeout =
      err instanceof DOMException && err.name === "TimeoutError";
    return {
      ok: false,
      error: isTimeout
        ? "连接模型超时（超过 15 秒），请检查 Base URL 或网络代理"
        : `无法连接到模型接口：${err instanceof Error ? err.message : "未知网络错误"}`,
    };
  }
}
