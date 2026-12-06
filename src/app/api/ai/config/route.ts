import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { maskApiKey } from "@/lib/ai-generator";
import { badJson, readJson } from "@/lib/http";
import { decryptSecret, encryptSecret } from "@/lib/secret-box";
import { checkPublicHttpUrl } from "@/lib/url-guard";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const cfg = await prisma.userAiConfig.findUnique({
    where: { userId: user.id },
  });

  const apiKey = cfg ? decryptSecret(cfg.apiKey) : "";
  if (!cfg || !apiKey) {
    return NextResponse.json({ configured: false, config: null });
  }

  return NextResponse.json({
    configured: true,
    config: {
      providerName: cfg.providerName,
      baseUrl: cfg.baseUrl,
      model: cfg.model,
      maskedKey: maskApiKey(apiKey),
      updatedAt: cfg.updatedAt.toISOString(),
    },
  });
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  try {
    const body = await readJson(req);
    if (!body) return badJson();
    const providerName =
      String(body.providerName || "OpenAI 兼容接口").trim().slice(0, 40) ||
      "OpenAI 兼容接口";
    const baseUrl = String(body.baseUrl || "")
      .trim()
      .replace(/\/+$/, "");
    const model = String(body.model || "").trim().slice(0, 100);
    const rawApiKey = String(body.apiKey || "").trim();

    if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) {
      return NextResponse.json(
        { error: "请填写有效的 API Base URL（以 http:// 或 https:// 开头）" },
        { status: 400 }
      );
    }
    const urlError = await checkPublicHttpUrl(baseUrl);
    if (urlError) {
      return NextResponse.json({ error: urlError }, { status: 400 });
    }
    if (!model) {
      return NextResponse.json(
        { error: "请填写要调用的模型名称（例如 deepseek-chat 或 gpt-4o-mini）" },
        { status: 400 }
      );
    }

    const existing = await prisma.userAiConfig.findUnique({
      where: { userId: user.id },
    });

    const finalApiKey = rawApiKey || (existing ? decryptSecret(existing.apiKey) : "");
    if (!finalApiKey) {
      return NextResponse.json(
        { error: "首次配置必须填写 API Key" },
        { status: 400 }
      );
    }

    const saved = await prisma.userAiConfig.upsert({
      where: { userId: user.id },
      update: {
        providerName,
        baseUrl,
        model,
        apiKey: encryptSecret(finalApiKey),
      },
      create: {
        userId: user.id,
        providerName,
        baseUrl,
        model,
        apiKey: encryptSecret(finalApiKey),
      },
    });

    return NextResponse.json({
      configured: true,
      config: {
        providerName: saved.providerName,
        baseUrl: saved.baseUrl,
        model: saved.model,
        maskedKey: maskApiKey(finalApiKey),
        updatedAt: saved.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("Save AI config error:", err);
    return NextResponse.json(
      { error: "保存 AI 模型配置失败，请重试" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  await prisma.userAiConfig.deleteMany({
    where: { userId: user.id },
  });

  return NextResponse.json({ ok: true });
}
