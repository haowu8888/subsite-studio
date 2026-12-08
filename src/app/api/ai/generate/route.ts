import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { generateSiteByAi } from "@/lib/ai-generator";
import { resolveAiCredentials } from "@/lib/ai-config";
import { badJson, readJson, tooManyRequests } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { checkPublicHttpUrl } from "@/lib/url-guard";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "请先登录后使用 AI 生成功能" },
      { status: 401 }
    );
  }

  // 优先用户自己的模型配置，未配置时使用 .env 中的平台默认模型
  const aiConfig = await resolveAiCredentials(user.id);

  if (!aiConfig) {
    return NextResponse.json(
      {
        error: "尚未配置 AI 大模型，请先前往「AI 模型设置」完成配置后再使用 AI 生成",
        code: "AI_NOT_CONFIGURED",
      },
      { status: 400 }
    );
  }

  // 平台默认模型消耗的是平台额度，限制更严格
  const wait =
    aiConfig.source === "platform"
      ? await rateLimit(`ai-gen:platform:${user.id}`, 10, 24 * 60 * 60 * 1000)
      : await rateLimit(`ai-gen:${user.id}`, 30, 60 * 60 * 1000);
  if (wait) {
    return tooManyRequests(
      wait,
      aiConfig.source === "platform"
        ? "今天的平台免费生成次数已用完，可在「AI 模型设置」配置自己的模型后继续使用"
        : undefined
    );
  }

  if (aiConfig.source === "user") {
    const urlError = await checkPublicHttpUrl(aiConfig.baseUrl);
    if (urlError) {
      return NextResponse.json({ error: urlError }, { status: 400 });
    }
  }

  try {
    const body = await readJson(req);
    if (!body) return badJson();
    const prompt = String(body.prompt || "").trim().slice(0, 2000);
    if (!prompt || prompt.length < 2) {
      return NextResponse.json(
        { error: "请至少输入几个字描述你想生成的子网站需求" },
        { status: 400 }
      );
    }

    const result = await generateSiteByAi({
      prompt,
      siteName: body.siteName ? String(body.siteName).slice(0, 60) : undefined,
      outputMode:
        body.outputMode === "CUSTOM_HTML" ? "CUSTOM_HTML" : "TEMPLATE",
      apiKey: aiConfig.apiKey,
      baseUrl: aiConfig.baseUrl,
      model: aiConfig.model,
      blockPrivate: aiConfig.source === "user",
    });

    return NextResponse.json({ result });
  } catch (err) {
    const isTimeout =
      err instanceof DOMException && err.name === "TimeoutError";
    return NextResponse.json(
      {
        error: isTimeout
          ? "大模型生成超时（超过 60 秒），请精简描述或检查模型接口状态"
          : err instanceof Error
          ? err.message
          : "AI 生成过程中出现异常，请检查模型配置后重试",
      },
      { status: 500 }
    );
  }
}
