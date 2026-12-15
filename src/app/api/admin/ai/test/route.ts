import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getPlatformDbConfig } from "@/lib/ai-config";
import { testAiConnection } from "@/lib/ai-test";
import { badJson, readJson, tooManyRequests } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const wait = await rateLimit(`admin-ai-test:${auth.user.id}`, 10, 60 * 1000);
  if (wait) return tooManyRequests(wait);

  const body = await readJson(req);
  if (!body) return badJson();

  const existing = await getPlatformDbConfig();
  const result = await testAiConnection({
    baseUrl: String(body.baseUrl || existing?.baseUrl || ""),
    model: String(body.model || existing?.model || ""),
    apiKey: String(body.apiKey || "").trim() || existing?.apiKey || "",
    blockPrivate: false,
  });

  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
