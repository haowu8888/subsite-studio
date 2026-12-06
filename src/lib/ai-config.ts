// 解析当前用户可用的大模型：优先用户自己的配置，其次 .env 中的平台默认模型
import { prisma } from "./prisma";
import { decryptSecret, encryptSecret } from "./secret-box";

export interface AiCredentials {
  source: "user" | "platform";
  providerName: string;
  apiKey: string;
  baseUrl: string;
  model: string;
}

function platformCredentials(): AiCredentials | null {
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
  return platformCredentials();
}

/** 页面上展示用的模型摘要（不含密钥） */
export async function getAiSummary(userId: string) {
  const creds = await resolveAiCredentials(userId);
  return creds
    ? { providerName: creds.providerName, model: creds.model, source: creds.source }
    : null;
}
