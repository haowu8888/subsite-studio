import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { testAiConnection } from "@/lib/ai-test";
import { badJson, readJson, tooManyRequests } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { decryptSecret } from "@/lib/secret-box";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const wait = await rateLimit(`ai-test:${user.id}`, 10, 60 * 1000);
  if (wait) return tooManyRequests(wait);

  const body = await readJson(req);
  if (!body) return badJson();

  const existing = await prisma.userAiConfig.findUnique({
    where: { userId: user.id },
  });

  const result = await testAiConnection({
    baseUrl: String(body.baseUrl || existing?.baseUrl || ""),
    model: String(body.model || existing?.model || ""),
    apiKey:
      String(body.apiKey || "").trim() ||
      (existing ? decryptSecret(existing.apiKey) : ""),
    blockPrivate: true,
  });

  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
