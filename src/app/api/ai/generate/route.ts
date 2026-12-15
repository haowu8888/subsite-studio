import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { generateSiteByAi } from "@/lib/ai-generator";
import { getPlatformAiPointCost, resolveAiCredentials } from "@/lib/ai-config";
import { badJson, readJson, tooManyRequests } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { checkPublicHttpUrl } from "@/lib/url-guard";
import {
  chargePassForAi,
  getPassLinks,
  isPassEnabled,
  PassClientError,
  refundPassForAi,
} from "@/lib/pass";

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

  const passEnabled = isPassEnabled();
  const platformPointCost =
    passEnabled && aiConfig.source === "platform"
      ? await getPlatformAiPointCost()
      : 0;
  const usePassBilling =
    passEnabled && aiConfig.source === "platform" && platformPointCost > 0;

  // 未接入通行证或后台将平台模型设为 0 点（免费）时，平台默认模型沿用每天 10 次免费额度；用户自有模型始终按小时限流且不扣点数
  if (!usePassBilling) {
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
  }

  if (aiConfig.source === "user") {
    const urlError = await checkPublicHttpUrl(aiConfig.baseUrl);
    if (urlError) {
      return NextResponse.json({ error: urlError }, { status: 400 });
    }
  }

  let body: Record<string, unknown> | null;
  let prompt = "";
  let siteName: string | undefined;
  let outputMode: "TEMPLATE" | "CUSTOM_HTML" = "TEMPLATE";

  try {
    body = await readJson(req);
    if (!body) return badJson();
    prompt = String(body.prompt || "").trim().slice(0, 2000);
    if (!prompt || prompt.length < 2) {
      return NextResponse.json(
        { error: "请至少输入几个字描述你想生成的子网站需求" },
        { status: 400 }
      );
    }
    siteName = body.siteName ? String(body.siteName).slice(0, 60) : undefined;
    outputMode = body.outputMode === "CUSTOM_HTML" ? "CUSTOM_HTML" : "TEMPLATE";
  } catch {
    return badJson();
  }

  // 使用平台默认模型且已接入通行证：先扣点数，AI 生成失败则按 idemKey 原数退回
  let charged: { idemKey: string; balance: number; passUserId: number; cost: number } | null =
    null;

  if (usePassBilling) {
    const cost = platformPointCost;
    const note = siteName
      ? `AI 生成子站：${siteName}`
      : `AI 生成子站（${outputMode === "CUSTOM_HTML" ? "HTML" : "模板"}）`;
    try {
      const res = await chargePassForAi({ userId: user.id, amount: cost, note });
      charged = { ...res, cost };
    } catch (err) {
      if (err instanceof PassClientError) {
        if (err.code === "INSUFFICIENT_POINTS") {
          const links = getPassLinks();
          return NextResponse.json(
            {
              error: `通行证点数不足（当前 ${err.remote.balance ?? 0} 点，本次需要 ${cost} 点），请前往通行证充值或配置自己的 AI 模型`,
              code: "INSUFFICIENT_POINTS",
              balance: err.remote.balance ?? 0,
              need: cost,
              shopUrl: links?.shopUrl || null,
            },
            { status: 402 }
          );
        }
        return NextResponse.json(
          { error: err.message, code: err.code },
          { status: err.status }
        );
      }
      return NextResponse.json(
        { error: "扣除通行证点数失败，请稍后重试", code: "PASS_ERROR" },
        { status: 502 }
      );
    }
  }

  try {
    const result = await generateSiteByAi({
      prompt,
      siteName,
      outputMode,
      apiKey: aiConfig.apiKey,
      baseUrl: aiConfig.baseUrl,
      model: aiConfig.model,
      blockPrivate: aiConfig.source === "user",
    });

    return NextResponse.json({
      result,
      billing: charged
        ? { charged: charged.cost, balance: charged.balance }
        : { charged: 0, balance: null },
    });
  } catch (err) {
    let refundedBalance: number | null = null;
    if (charged) {
      refundedBalance = await refundPassForAi({
        userId: user.id,
        passUserId: charged.passUserId,
        idemKey: charged.idemKey,
        amount: charged.cost,
        note: "AI 生成子站失败",
      });
    }

    const isTimeout =
      err instanceof DOMException && err.name === "TimeoutError";
    const baseMsg = isTimeout
      ? "大模型生成超时（超过 60 秒），请精简描述或检查模型接口状态"
      : err instanceof Error
      ? err.message
      : "AI 生成过程中出现异常，请检查模型配置后重试";

    return NextResponse.json(
      {
        error:
          refundedBalance !== null ? `${baseMsg}（已退回 ${charged?.cost} 点）` : baseMsg,
        ...(refundedBalance !== null ? { refunded: true, balance: refundedBalance } : {}),
      },
      { status: 500 }
    );
  }
}
