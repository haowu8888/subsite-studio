import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { maskApiKey } from "@/lib/ai-generator";
import { validateAiConfigInput } from "@/lib/ai-config";
import { badJson, readJson } from "@/lib/http";
import { decryptSecret, encryptSecret } from "@/lib/secret-box";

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

    const existing = await prisma.userAiConfig.findUnique({
      where: { userId: user.id },
    });
    const existingApiKey = existing ? decryptSecret(existing.apiKey) : "";

    const validated = await validateAiConfigInput(body, existingApiKey, {
      defaultProviderName: "OpenAI 兼容接口",
      blockPrivate: true,
    });
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const { providerName, baseUrl, model, apiKey } = validated.data;
    const saved = await prisma.userAiConfig.upsert({
      where: { userId: user.id },
      update: {
        providerName,
        baseUrl,
        model,
        apiKey: encryptSecret(apiKey),
      },
      create: {
        userId: user.id,
        providerName,
        baseUrl,
        model,
        apiKey: encryptSecret(apiKey),
      },
    });

    return NextResponse.json({
      configured: true,
      config: {
        providerName: saved.providerName,
        baseUrl: saved.baseUrl,
        model: saved.model,
        maskedKey: maskApiKey(apiKey),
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
