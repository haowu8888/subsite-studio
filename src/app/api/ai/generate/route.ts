import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateSiteByAi } from "@/lib/ai-generator";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "请先登录后使用 AI 生成功能" },
      { status: 401 }
    );
  }

  // 强制校验独立 AI 模型配置
  const aiConfig = await prisma.userAiConfig.findUnique({
    where: { userId: user.id },
  });

  if (!aiConfig || !aiConfig.apiKey || !aiConfig.baseUrl || !aiConfig.model) {
    return NextResponse.json(
      {
        error: "尚未配置 AI 大模型，请先前往「AI 模型设置」完成配置后再使用 AI 生成",
        code: "AI_NOT_CONFIGURED",
      },
      { status: 400 }
    );
  }

  try {
    const body = await req.json();
    const prompt = String(body.prompt || "").trim();
    if (!prompt || prompt.length < 2) {
      return NextResponse.json(
        { error: "请至少输入几个字描述你想生成的子网站需求" },
        { status: 400 }
      );
    }

    const result = await generateSiteByAi({
      prompt,
      siteName: body.siteName ? String(body.siteName) : undefined,
      outputMode:
        body.outputMode === "CUSTOM_HTML" ? "CUSTOM_HTML" : "TEMPLATE",
      apiKey: aiConfig.apiKey,
      baseUrl: aiConfig.baseUrl,
      model: aiConfig.model,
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
