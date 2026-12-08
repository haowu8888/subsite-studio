import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { badJson, readJson, tooManyRequests } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { decryptSecret } from "@/lib/secret-box";
import { guardedPostJson } from "@/lib/guarded-fetch";
import { checkPublicHttpUrl } from "@/lib/url-guard";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const wait = await rateLimit(`ai-test:${user.id}`, 10, 60 * 1000);
  if (wait) return tooManyRequests(wait);

  try {
    const body = await readJson(req);
    if (!body) return badJson();
    const existing = await prisma.userAiConfig.findUnique({
      where: { userId: user.id },
    });

    const baseUrl = String(body.baseUrl || existing?.baseUrl || "")
      .trim()
      .replace(/\/+$/, "");
    const model = String(body.model || existing?.model || "").trim();
    const apiKey =
      String(body.apiKey || "").trim() ||
      (existing ? decryptSecret(existing.apiKey) : "");

    if (!baseUrl || !model || !apiKey) {
      return NextResponse.json(
        { error: "请完整填写 Base URL、模型名称与 API Key 后再测试" },
        { status: 400 }
      );
    }

    const urlError = await checkPublicHttpUrl(baseUrl);
    if (urlError) {
      return NextResponse.json({ ok: false, error: urlError }, { status: 400 });
    }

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
      blockPrivate: true,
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
      // 只回显接口返回的 JSON 错误信息，不回显原始响应内容
      let detail = "请检查 Base URL、模型名称与 API Key";
      try {
        const errJson = JSON.parse(rawText);
        detail = String(errJson.error?.message || errJson.message || detail).slice(0, 200);
      } catch {}
      return NextResponse.json(
        {
          ok: false,
          error: `模型接口返回 HTTP ${resp.status}：${detail}`,
        },
        { status: 400 }
      );
    }

    let data: { model?: string; choices?: { message?: { content?: string } }[] };
    try {
      data = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        { ok: false, error: "接口返回的不是 OpenAI 兼容格式，请检查 Base URL" },
        { status: 400 }
      );
    }
    const reply = String(data.choices?.[0]?.message?.content || "OK").trim();

    return NextResponse.json({
      ok: true,
      latencyMs,
      model: data.model || model,
      reply: reply.slice(0, 40),
    });
  } catch (err) {
    const isTimeout =
      err instanceof DOMException && err.name === "TimeoutError";
    return NextResponse.json(
      {
        ok: false,
        error: isTimeout
          ? "连接模型超时（超过 15 秒），请检查 Base URL 或网络代理"
          : `无法连接到模型接口：${err instanceof Error ? err.message : "未知网络错误"}`,
      },
      { status: 400 }
    );
  }
}
