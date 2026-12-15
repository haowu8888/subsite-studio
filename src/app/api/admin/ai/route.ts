import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { maskApiKey } from "@/lib/ai-generator";
import {
  getPlatformAiAdminState,
  getPlatformAiPointCost,
  getPlatformDbConfig,
  validateAiConfigInput,
} from "@/lib/ai-config";
import { badJson, readJson } from "@/lib/http";
import { encryptSecret } from "@/lib/secret-box";

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [state, pointsPerGenerate] = await Promise.all([
    getPlatformAiAdminState(),
    getPlatformAiPointCost(),
  ]);
  return NextResponse.json({
    configured: Boolean(state.savedConfig || state.envFallback),
    config: state.savedConfig,
    envFallback: state.envFallback,
    pointsPerGenerate,
  });
}

export async function PUT(req: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await readJson(req);
    if (!body) return badJson();

    const existing = await getPlatformDbConfig();
    const validated = await validateAiConfigInput(
      body,
      existing?.apiKey || "",
      {
        defaultProviderName: "平台默认模型",
        blockPrivate: false,
      }
    );
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const { providerName, baseUrl, model, apiKey } = validated.data;
    const saved = await prisma.platformAiConfig.upsert({
      where: { id: "default" },
      update: {
        providerName,
        baseUrl,
        model,
        apiKey: encryptSecret(apiKey),
      },
      create: {
        id: "default",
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
        pointsPerGenerate: saved.pointsPerGenerate,
        updatedAt: saved.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("Save platform AI config error:", err);
    return NextResponse.json(
      { error: "保存平台默认模型配置失败，请重试" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const auth = await requireAdminUser();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  // 只清空模型密钥，保留已单独配置的 pointsPerGenerate 点数计费设置
  await prisma.platformAiConfig.updateMany({
    where: { id: "default" },
    data: { apiKey: "" },
  });

  const state = await getPlatformAiAdminState();
  return NextResponse.json({
    ok: true,
    envFallback: state.envFallback,
  });
}
