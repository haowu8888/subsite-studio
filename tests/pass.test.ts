import { scrypt, timingSafeEqual } from "node:crypto";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { hashPassword, USER_STATUS } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  chargePassForAi,
  createPassClient,
  getPassConfig,
  getPassLinks,
  getPlatformAiPointCost,
  isPassEnabled,
  migrateApprovedUsersToPass,
  PassClientError,
  refreshPassBalance,
  refundPassForAi,
  signInWithPass,
  toPassScryptHash,
  type PassClient,
  type PassUser,
} from "@/lib/pass";

const PASS_ENV_KEYS = [
  "PASS_URL",
  "PASS_CLIENT_ID",
  "PASS_CLIENT_SECRET",
  "PASS_PLATFORM_AI_POINTS",
] as const;

const createdUserIds: string[] = [];

async function verifyPassStyleScrypt(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, key] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !key) return false;
  const expected = Buffer.from(key, "base64");
  const actual = await new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      Buffer.from(salt, "base64"),
      expected.length,
      { N: 16384, r: 8, p: 1 },
      (err, derived) => (err ? reject(err) : resolve(derived))
    );
  });
  return timingSafeEqual(actual, expected);
}

function makePassUser(overrides: Partial<PassUser> = {}): PassUser {
  return {
    id: 1001,
    email: "alice@example.com",
    displayName: "Alice",
    role: "user",
    status: "active",
    emailVerified: true,
    createdAt: "2026-12-01T00:00:00.000Z",
    lastLoginAt: null,
    ...overrides,
  };
}

function clearPassEnv() {
  for (const k of PASS_ENV_KEYS) delete process.env[k];
}

afterEach(async () => {
  clearPassEnv();
  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    createdUserIds.length = 0;
  }
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("Pass 配置解析", () => {
  it("三个变量都未配置时禁用通行证", () => {
    clearPassEnv();
    expect(isPassEnabled()).toBe(false);
    expect(getPassConfig()).toBeNull();
    expect(getPassLinks()).toBeNull();
    expect(getPlatformAiPointCost()).toBe(0);
  });

  it("只配置部分变量时抛错", () => {
    process.env.PASS_URL = "https://pass.haowu.fun";
    expect(() => getPassConfig()).toThrow("必须同时配置或同时留空");
  });

  it("完整配置时规范化 URL、链接与单次点数", () => {
    process.env.PASS_URL = "https://pass.haowu.fun///";
    process.env.PASS_CLIENT_ID = "website";
    process.env.PASS_CLIENT_SECRET = "secret-123";
    process.env.PASS_PLATFORM_AI_POINTS = "3";

    expect(isPassEnabled()).toBe(true);
    expect(getPassConfig()).toEqual({
      url: "https://pass.haowu.fun",
      clientId: "website",
      clientSecret: "secret-123",
      platformAiPoints: 3,
    });
    expect(getPassLinks()).toEqual({
      centerUrl: "https://pass.haowu.fun/",
      shopUrl: "https://pass.haowu.fun/#shop",
    });
    expect(getPlatformAiPointCost()).toBe(3);
  });

  it("PASS_PLATFORM_AI_POINTS 非法时抛错", () => {
    process.env.PASS_URL = "https://pass.haowu.fun";
    process.env.PASS_CLIENT_ID = "website";
    process.env.PASS_CLIENT_SECRET = "secret-123";
    process.env.PASS_PLATFORM_AI_POINTS = "0";
    expect(() => getPassConfig()).toThrow("正整数");
  });
});

describe("scrypt 密码哈希迁移兼容", () => {
  it("将本站 saltHex:keyHex 转换为 Pass 可直接校验的 scrypt$salt$key", async () => {
    const localHash = hashPassword("MyPassw0rd!2026");
    const passHash = toPassScryptHash(localHash);
    expect(passHash).toMatch(/^scrypt\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
    expect(await verifyPassStyleScrypt("MyPassw0rd!2026", passHash!)).toBe(true);
    expect(await verifyPassStyleScrypt("WrongPass", passHash!)).toBe(false);
  });

  it("非法或空哈希返回 null", () => {
    expect(toPassScryptHash(null)).toBeNull();
    expect(toPassScryptHash("invalid")).toBeNull();
    expect(toPassScryptHash("abc:123")).toBeNull();
  });
});

describe("Pass 客户端与账号关联 / 迁移", () => {
  it("首次登录自动成为管理员并设为 APPROVED；后续用户为普通已审批账号", async () => {
    await prisma.user.deleteMany({
      where: { email: { startsWith: "pass-test-" } },
    });
    const first = await signInWithPass({
      user: makePassUser({ id: 9001, email: "pass-test-1@example.com", displayName: "一号用户" }),
      balance: 5,
    });
    createdUserIds.push(first.id);
    expect(first.status).toBe(USER_STATUS.APPROVED);
    expect(first.passUserId).toBe(9001);
    expect(first.pointsBalance).toBe(5);
    // 数据库中此前若无 ADMIN，第一个登录用户应为 ADMIN
    const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
    expect(adminCount).toBeGreaterThanOrEqual(1);

    const second = await signInWithPass({
      user: makePassUser({ id: 9002, email: "pass-test-2@example.com", displayName: "二号用户" }),
      balance: 2,
    });
    createdUserIds.push(second.id);
    expect(second.role).toBe("USER");
    expect(second.status).toBe(USER_STATUS.APPROVED);
    expect(second.pointsBalance).toBe(2);
  });

  it("本地老用户通过 migrateApprovedUsersToPass 幂等迁移，未审批用户不迁移", async () => {
    const suffix = Math.random().toString(36).slice(2, 8);
    const approved = await prisma.user.create({
      data: {
        email: `legacy-ok-${suffix}@example.com`,
        name: "老用户",
        passwordHash: hashPassword("Legacy123456"),
        role: "USER",
        status: USER_STATUS.APPROVED,
      },
    });
    const pending = await prisma.user.create({
      data: {
        email: `legacy-wait-${suffix}@example.com`,
        name: "待审批用户",
        passwordHash: hashPassword("Pending123456"),
        role: "USER",
        status: USER_STATUS.PENDING,
      },
    });
    createdUserIds.push(approved.id, pending.id);

    const importedEmails: string[] = [];
    const mockClient = {
      importUser: async (input) => {
        importedEmails.push(input.email);
        expect(input.passwordHash).toMatch(/^scrypt\$/);
        expect(input.idemKey).toBe(`migrate:website:${approved.id}`);
        return {
          user: makePassUser({ id: 9101, email: input.email }),
          created: true,
          balance: 3,
        };
      },
    } as PassClient;

    const summary = await migrateApprovedUsersToPass(mockClient);
    expect(importedEmails).toContain(approved.email);
    expect(importedEmails).not.toContain(pending.email);
    expect(summary.migrated).toBeGreaterThanOrEqual(1);

    const updatedApproved = await prisma.user.findUnique({ where: { id: approved.id } });
    expect(updatedApproved?.passUserId).toBe(9101);
    expect(updatedApproved?.pointsBalance).toBe(3);

    const unchangedPending = await prisma.user.findUnique({ where: { id: pending.id } });
    expect(unchangedPending?.passUserId).toBeNull();
  });

  it("邮箱已关联其他 passUserId 时拒绝串号登录", async () => {
    const suffix = Math.random().toString(36).slice(2, 8);
    const u = await prisma.user.create({
      data: {
        email: `conflict-${suffix}@example.com`,
        name: "冲突测试",
        passwordHash: null,
        passUserId: 9201,
        status: USER_STATUS.APPROVED,
      },
    });
    createdUserIds.push(u.id);

    await expect(
      signInWithPass({
        user: makePassUser({ id: 9202, email: u.email }),
        balance: 0,
      })
    ).rejects.toMatchObject({ status: 409, code: "PASS_LINK_CONFLICT" });
  });
});

describe("Pass 扣费、退回与余额刷新", () => {
  it("扣费与退回同步更新本地缓存并写入 PointLedger", async () => {
    const suffix = Math.random().toString(36).slice(2, 8);
    const u = await prisma.user.create({
      data: {
        email: `wallet-${suffix}@example.com`,
        name: "点数用户",
        passwordHash: null,
        passUserId: 9301,
        pointsBalance: 5,
        status: USER_STATUS.APPROVED,
      },
    });
    createdUserIds.push(u.id);

    const requests: Array<{ path: string; body: unknown }> = [];
    const client = createPassClient(
      {
        url: "https://pass.example.com",
        clientId: "website",
        clientSecret: "sec",
        platformAiPoints: 1,
      },
      async (input, init) => {
        const url = String(input);
        const path = new URL(url).pathname;
        requests.push({
          path,
          body: init?.body ? JSON.parse(String(init.body)) : null,
        });
        if (path === "/api/apps/v1/wallet/consume") {
          return new Response(JSON.stringify({ balance: 4, ledgerId: 11, duplicate: false }), {
            status: 200,
          });
        }
        if (path === "/api/apps/v1/wallet/refund") {
          return new Response(JSON.stringify({ balance: 5, ledgerId: 12, duplicate: false }), {
            status: 200,
          });
        }
        if (path === "/api/apps/v1/users/9301") {
          return new Response(
            JSON.stringify({ user: makePassUser({ id: 9301, email: u.email }), balance: 9 }),
            { status: 200 }
          );
        }
        return new Response("{}", { status: 404 });
      }
    );

    const charged = await chargePassForAi({
      userId: u.id,
      amount: 1,
      note: "测试生成",
      client,
    });
    expect(charged.balance).toBe(4);
    expect(charged.idemKey).toMatch(/^ws:ai:/);

    const afterCharge = await prisma.user.findUnique({ where: { id: u.id } });
    expect(afterCharge?.pointsBalance).toBe(4);

    const refundedBal = await refundPassForAi({
      userId: u.id,
      passUserId: 9301,
      idemKey: charged.idemKey,
      amount: 1,
      note: "生成失败",
      client,
    });
    expect(refundedBal).toBe(5);

    const ledger = await prisma.pointLedger.findMany({
      where: { userId: u.id },
      orderBy: { createdAt: "asc" },
    });
    expect(ledger).toHaveLength(2);
    expect(ledger[0].type).toBe("consume");
    expect(ledger[0].points).toBe(-1);
    expect(ledger[1].type).toBe("refund");
    expect(ledger[1].points).toBe(1);

    const refreshed = await refreshPassBalance(u.id, client);
    expect(refreshed).toEqual({ balance: 9, stale: false, linked: true });
    expect((await prisma.user.findUnique({ where: { id: u.id } }))?.pointsBalance).toBe(9);
  });

  it("余额不足 402 时同步最新余额并抛出 PassClientError", async () => {
    const suffix = Math.random().toString(36).slice(2, 8);
    const u = await prisma.user.create({
      data: {
        email: `poor-${suffix}@example.com`,
        name: "余额不足用户",
        passwordHash: null,
        passUserId: 9401,
        pointsBalance: 3,
        status: USER_STATUS.APPROVED,
      },
    });
    createdUserIds.push(u.id);

    const client = createPassClient(
      {
        url: "https://pass.example.com",
        clientId: "website",
        clientSecret: "sec",
        platformAiPoints: 1,
      },
      async () =>
        new Response(
          JSON.stringify({
            error: { code: "INSUFFICIENT_POINTS", message: "余额不足", balance: 0, need: 1 },
          }),
          { status: 402 }
        )
    );

    await expect(
      chargePassForAi({ userId: u.id, amount: 1, note: "测试", client })
    ).rejects.toBeInstanceOf(PassClientError);

    const refreshed = await prisma.user.findUnique({ where: { id: u.id } });
    expect(refreshed?.pointsBalance).toBe(0);
  });
});
