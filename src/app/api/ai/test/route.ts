import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const existing = await prisma.userAiConfig.findUnique({
      where: { userId: user.id },
    });

    const baseUrl = String(body.baseUrl || existing?.baseUrl || "")
      .trim()
      .replace(/\/+$/, "");
    const model = String(body.model || existing?.model || "").trim();
    const apiKey = String(body.apiKey || "").trim() || existing?.apiKey || "";

    if (!baseUrl || !model || !apiKey) {
      return NextResponse.json(
        { error: "请完整填写 Base URL、模型名称与 API Key 后再测试" },
        { status: 400 }
      );
    }

    const start = Date.now();
    const endpoint = baseUrl.endsWith("/chat/completions")
      ? baseUrl
      : `${baseUrl}/chat/completions`;

    const resp = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        model,
        max_tokens: 16,
        temperature: 0,
        messages: [{ role: "user", content: "请仅回复 OK 两个字母" }],
      }),
    });

    const latencyMs = Date.now() - start;
    const rawText = await resp.text();

    if (!resp.ok) {
      let detail = rawText.slice(0, 180);
      try {
        const errJson = JSON.parse(rawText);
        detail =
          errJson.error?.message ||
          errJson.message ||
          detail;
      } catch {}
      return NextResponse.json(
        {
          ok: false,
          error: `模型接口返回 HTTP ${resp.status}：${detail}`,
        },
        { status: 400 }
      );
    }

    const data = JSON.parse(rawText);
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
