import { afterAll, afterEach, describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/auth";
import {
  getPlatformAiAdminState,
  getPlatformAiPointCost,
  parsePlatformAiPoints,
  resolveAiCredentials,
  resolvePlatformAiCredentials,
  validateAiConfigInput,
} from "@/lib/ai-config";
import { prisma } from "@/lib/prisma";
import { encryptSecret } from "@/lib/secret-box";

const ENV_KEYS = ["OPENAI_API_KEY", "OPENAI_BASE_URL", "OPENAI_MODEL"] as const;
const savedEnv: Record<string, string | undefined> = {};
for (const k of ENV_KEYS) savedEnv[k] = process.env[k];

const createdUserIds: string[] = [];

afterEach(async () => {
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
  await prisma.platformAiConfig.deleteMany({ where: { id: "default" } });
  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    createdUserIds.length = 0;
  }
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("平台默认 AI 模型配置解析", () => {
  it("优先读取后台数据库保存的平台模型，未配置时回退 .env", async () => {
    process.env.OPENAI_API_KEY = "sk-env-1234567890";
    process.env.OPENAI_BASE_URL = "https://env.example.com/v1/";
    process.env.OPENAI_MODEL = "gpt-4o-mini";

    const fromEnv = await resolvePlatformAiCredentials();
    expect(fromEnv).toEqual({
      source: "platform",
      providerName: "平台默认模型",
      apiKey: "sk-env-1234567890",
      baseUrl: "https://env.example.com/v1",
      model: "gpt-4o-mini",
    });

    await prisma.platformAiConfig.create({
      data: {
        id: "default",
        providerName: "DeepSeek 平台池",
        baseUrl: "https://api.deepseek.com/v1",
        apiKey: encryptSecret("sk-db-abcdefghij"),
        model: "deepseek-chat",
        pointsPerGenerate: 3,
      },
    });

    const fromDb = await resolvePlatformAiCredentials();
    expect(fromDb).toEqual({
      source: "platform",
      providerName: "DeepSeek 平台池",
      apiKey: "sk-db-abcdefghij",
      baseUrl: "https://api.deepseek.com/v1",
      model: "deepseek-chat",
    });
    expect(await getPlatformAiPointCost()).toBe(3);

    const adminState = await getPlatformAiAdminState();
    expect(adminState.savedConfig?.model).toBe("deepseek-chat");
    expect(adminState.savedConfig?.pointsPerGenerate).toBe(3);
    expect(adminState.savedConfig?.maskedKey).toMatch(/^sk-db••••••••/);
    expect(adminState.envFallback?.model).toBe("gpt-4o-mini");
  });

  it("未配置数据库时默认消耗 1 点，并支持 0–10000 点数校验", async () => {
    expect(await getPlatformAiPointCost()).toBe(1);
    expect(parsePlatformAiPoints(0)).toEqual({ ok: true, value: 0 });
    expect(parsePlatformAiPoints(5)).toEqual({ ok: true, value: 5 });
    expect(parsePlatformAiPoints("")).toEqual({ ok: true, value: 1 });
    expect(parsePlatformAiPoints(-1).ok).toBe(false);
    expect(parsePlatformAiPoints(1.5).ok).toBe(false);
    expect(parsePlatformAiPoints(10001).ok).toBe(false);
  });

  it("单独保存点数与清除平台模型互不覆盖", async () => {
    await prisma.platformAiConfig.upsert({
      where: { id: "default" },
      update: { pointsPerGenerate: 4 },
      create: { id: "default", apiKey: "", pointsPerGenerate: 4 },
    });
    expect(await getPlatformAiPointCost()).toBe(4);
    expect((await getPlatformAiAdminState()).savedConfig).toBeNull();

    await prisma.platformAiConfig.update({
      where: { id: "default" },
      data: {
        providerName: "平台池",
        baseUrl: "https://api.deepseek.com/v1",
        apiKey: encryptSecret("sk-keep-points-test"),
        model: "deepseek-chat",
      },
    });
    expect(await getPlatformAiPointCost()).toBe(4);
    expect((await getPlatformAiAdminState()).savedConfig?.model).toBe("deepseek-chat");

    await prisma.platformAiConfig.updateMany({
      where: { id: "default" },
      data: { apiKey: "" },
    });
    expect((await getPlatformAiAdminState()).savedConfig).toBeNull();
    expect(await getPlatformAiPointCost()).toBe(4);
  });

  it("用户自有模型优先于平台默认模型", async () => {
    const u = await prisma.user.create({
      data: {
        email: `ai-pref-${Math.random().toString(36).slice(2)}@example.com`,
        name: "AI 用户",
        passwordHash: hashPassword("Secret123456"),
      },
    });
    createdUserIds.push(u.id);

    await prisma.platformAiConfig.create({
      data: {
        id: "default",
        providerName: "平台池",
        baseUrl: "https://platform.example.com/v1",
        apiKey: encryptSecret("sk-platform-key-1234"),
        model: "platform-model",
      },
    });

    const beforeOwn = await resolveAiCredentials(u.id);
    expect(beforeOwn?.source).toBe("platform");
    expect(beforeOwn?.model).toBe("platform-model");

    await prisma.userAiConfig.create({
      data: {
        userId: u.id,
        providerName: "个人模型",
        baseUrl: "https://user.example.com/v1",
        apiKey: encryptSecret("sk-user-key-5678"),
        model: "user-model",
      },
    });

    const afterOwn = await resolveAiCredentials(u.id);
    expect(afterOwn?.source).toBe("user");
    expect(afterOwn?.model).toBe("user-model");
    expect(afterOwn?.apiKey).toBe("sk-user-key-5678");
  });

  it("普通用户配置禁止内网地址，管理员平台配置允许中转/内网地址", async () => {
    const userRes = await validateAiConfigInput(
      {
        baseUrl: "http://127.0.0.1:8317/v1",
        model: "gpt-4o-mini",
        apiKey: "sk-test",
      },
      "",
      { defaultProviderName: "OpenAI", blockPrivate: true }
    );
    expect(userRes.ok).toBe(false);

    const adminRes = await validateAiConfigInput(
      {
        baseUrl: "http://127.0.0.1:8317/v1",
        model: "gpt-4o-mini",
        apiKey: "sk-test",
      },
      "",
      { defaultProviderName: "平台默认模型", blockPrivate: false }
    );
    expect(adminRes.ok).toBe(true);
  });
});
