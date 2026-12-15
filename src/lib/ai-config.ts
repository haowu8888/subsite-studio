// 解析当前用户可用的大模型：优先用户自己的配置，其次后台配置/环境变量中的平台默认模型
import { prisma } from "./prisma";
import { maskApiKey } from "./ai-generator";
import { decryptSecret, encryptSecret } from "./secret-box";
import { checkPublicHttpUrl } from "./url-guard";

export interface AiCredentials {
  source: "user" | "platform";
  providerName: string;
  apiKey: string;
  baseUrl: string;
  model: string;
}

export interface SavedAiConfigSummary {
  providerName: string;
  baseUrl: string;
  model: string;
  maskedKey: string;
  pointsPerGenerate?: number;
  updatedAt: string;
}

export const DEFAULT_PLATFORM_AI_POINTS = 1;
export const MAX_PLATFORM_AI_POINTS = 10000;

export function parsePlatformAiPoints(
  raw: unknown,
  fallback = DEFAULT_PLATFORM_AI_POINTS
): { ok: true; value: number } | { ok: false; error: string } {
  if (raw === undefined || raw === null || raw === "") {
    return { ok: true, value: fallback };
  }
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n < 0 || n > MAX_PLATFORM_AI_POINTS) {
    return {
      ok: false,
      error: `每次生成消耗点数必须为 0–${MAX_PLATFORM_AI_POINTS} 的整数`,
    };
  }
  return { ok: true, value: n };
}

export interface EnvAiFallbackSummary {
  providerName: string;
  baseUrl: string;
  model: string;
  maskedKey: string;
}

export function getEnvPlatformCredentials(): AiCredentials | null {
  const apiKey = (process.env.OPENAI_API_KEY || "").trim();
  if (!apiKey) return null;
  return {
    source: "platform",
    providerName: "平台默认模型",
    apiKey,
    baseUrl: (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1")
      .trim()
      .replace(/\/+$/, ""),
    model: (process.env.OPENAI_MODEL || "gpt-4o-mini").trim(),
  };
}

export async function getPlatformDbConfig(): Promise<{
  providerName: string;
  baseUrl: string;
  model: string;
  apiKey: string;
  pointsPerGenerate: number;
  updatedAt: Date;
} | null> {
  const cfg = await prisma.platformAiConfig.findUnique({
    where: { id: "default" },
  });
  if (!cfg) return null;
  const apiKey = decryptSecret(cfg.apiKey);
  if (!apiKey || !cfg.baseUrl || !cfg.model) return null;
  return {
    providerName: cfg.providerName,
    baseUrl: cfg.baseUrl,
    model: cfg.model,
    apiKey,
    pointsPerGenerate: cfg.pointsPerGenerate,
    updatedAt: cfg.updatedAt,
  };
}

/** 读取后台配置的平台默认模型每次生成消耗点数（未配置时默认 1） */
export async function getPlatformAiPointCost(): Promise<number> {
  const cfg = await prisma.platformAiConfig.findUnique({
    where: { id: "default" },
    select: { pointsPerGenerate: true },
  });
  return cfg ? cfg.pointsPerGenerate : DEFAULT_PLATFORM_AI_POINTS;
}

export async function resolvePlatformAiCredentials(): Promise<AiCredentials | null> {
  const dbCfg = await getPlatformDbConfig();
  if (dbCfg) {
    return {
      source: "platform",
      providerName: dbCfg.providerName || "平台默认模型",
      apiKey: dbCfg.apiKey,
      baseUrl: dbCfg.baseUrl,
      model: dbCfg.model,
    };
  }
  return getEnvPlatformCredentials();
}

export async function resolveAiCredentials(
  userId: string
): Promise<AiCredentials | null> {
  const cfg = await prisma.userAiConfig.findUnique({ where: { userId } });
  const apiKey = cfg ? decryptSecret(cfg.apiKey) : "";
  // 历史明文密钥：读到时顺手加密回写
  if (cfg && apiKey && !cfg.apiKey.startsWith("enc:")) {
    await prisma.userAiConfig
      .update({ where: { id: cfg.id }, data: { apiKey: encryptSecret(apiKey) } })
      .catch(() => {});
  }
  if (cfg && apiKey && cfg.baseUrl && cfg.model) {
    return {
      source: "user",
      providerName: cfg.providerName,
      apiKey,
      baseUrl: cfg.baseUrl,
      model: cfg.model,
    };
  }
  return resolvePlatformAiCredentials();
}

/** 页面上展示用的模型摘要（不含密钥） */
export async function getAiSummary(userId: string) {
  const creds = await resolveAiCredentials(userId);
  return creds
    ? { providerName: creds.providerName, model: creds.model, source: creds.source }
    : null;
}

/** 管理员后台展示用的平台默认模型状态（含数据库配置与 .env 回退摘要，不含明文密钥） */
export async function getPlatformAiAdminState(): Promise<{
  savedConfig: SavedAiConfigSummary | null;
  envFallback: EnvAiFallbackSummary | null;
}> {
  const [dbCfg, envCreds] = await Promise.all([
    getPlatformDbConfig(),
    Promise.resolve(getEnvPlatformCredentials()),
  ]);

  return {
    savedConfig: dbCfg
      ? {
          providerName: dbCfg.providerName,
          baseUrl: dbCfg.baseUrl,
          model: dbCfg.model,
          maskedKey: maskApiKey(dbCfg.apiKey),
          pointsPerGenerate: dbCfg.pointsPerGenerate,
          updatedAt: dbCfg.updatedAt.toISOString(),
        }
      : null,
    envFallback: envCreds
      ? {
          providerName: envCreds.providerName,
          baseUrl: envCreds.baseUrl,
          model: envCreds.model,
          maskedKey: maskApiKey(envCreds.apiKey),
        }
      : null,
  };
}

export function checkHttpBaseUrlFormat(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return "接口地址格式不正确";
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return "请填写有效的 API Base URL（以 http:// 或 https:// 开头）";
  }
  if (url.username || url.password) {
    return "接口地址中不能包含账号密码";
  }
  return null;
}

export async function validateAiConfigInput(
  body: Record<string, unknown>,
  existingApiKey: string,
  options: { defaultProviderName: string; blockPrivate: boolean }
): Promise<
  | {
      ok: true;
      data: {
        providerName: string;
        baseUrl: string;
        model: string;
        apiKey: string;
      };
    }
  | { ok: false; error: string }
> {
  const providerName =
    String(body.providerName || options.defaultProviderName)
      .trim()
      .slice(0, 40) || options.defaultProviderName;
  const baseUrl = String(body.baseUrl || "")
    .trim()
    .replace(/\/+$/, "");
  const model = String(body.model || "").trim().slice(0, 100);
  const rawApiKey = String(body.apiKey || "").trim();

  const formatError = checkHttpBaseUrlFormat(baseUrl);
  if (formatError) {
    return { ok: false, error: formatError };
  }
  if (options.blockPrivate) {
    const urlError = await checkPublicHttpUrl(baseUrl);
    if (urlError) {
      return { ok: false, error: urlError };
    }
  }
  if (!model) {
    return {
      ok: false,
      error: "请填写要调用的模型名称（例如 deepseek-chat 或 gpt-4o-mini）",
    };
  }

  const finalApiKey = rawApiKey || existingApiKey;
  if (!finalApiKey) {
    return { ok: false, error: "首次配置必须填写 API Key" };
  }

  return {
    ok: true,
    data: { providerName, baseUrl, model, apiKey: finalApiKey },
  };
}
