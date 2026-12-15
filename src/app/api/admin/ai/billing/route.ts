import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getPlatformAiPointCost,
  parsePlatformAiPoints,
} from "@/lib/ai-config";
import { badJson, readJson } from "@/lib/http";

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const pointsPerGenerate = await getPlatformAiPointCost();
  return NextResponse.json({ pointsPerGenerate });
}

export async function PUT(req: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await readJson(req);
    if (!body) return badJson();

    const parsed = parsePlatformAiPoints(body.pointsPerGenerate);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const saved = await prisma.platformAiConfig.upsert({
      where: { id: "default" },
      update: {
        pointsPerGenerate: parsed.value,
      },
      create: {
        id: "default",
        apiKey: "",
        pointsPerGenerate: parsed.value,
      },
    });

    return NextResponse.json({
      pointsPerGenerate: saved.pointsPerGenerate,
      updatedAt: saved.updatedAt.toISOString(),
    });
  } catch (err) {
    console.error("Save platform AI billing error:", err);
    return NextResponse.json(
      { error: "保存点数计费设置失败，请重试" },
      { status: 500 }
    );
  }
}
