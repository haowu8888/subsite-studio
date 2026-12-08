import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { isRateLimited, rateLimit, recordHit, resetRateLimit } from "@/lib/rate-limit";

const key = (name: string) => `test:${name}:${Math.random().toString(36).slice(2)}`;

afterAll(async () => {
  await prisma.$disconnect();
});

describe("rateLimit（存库）", () => {
  it("限额内放行，超出后返回等待秒数", async () => {
    const k = key("basic");
    for (let i = 0; i < 3; i++) expect(await rateLimit(k, 3, 60_000)).toBe(0);
    const wait = await rateLimit(k, 3, 60_000);
    expect(wait).toBeGreaterThan(0);
    expect(wait).toBeLessThanOrEqual(60);
  });

  it("超限的请求不再记录", async () => {
    const k = key("no-record");
    await rateLimit(k, 1, 60_000);
    await rateLimit(k, 1, 60_000);
    await rateLimit(k, 1, 60_000);
    expect(await prisma.rateLimitHit.count({ where: { key: k } })).toBe(1);
  });

  it("窗口外的旧记录不计数", async () => {
    const k = key("window");
    await prisma.rateLimitHit.create({ data: { key: k, at: new Date(Date.now() - 120_000) } });
    expect(await rateLimit(k, 1, 60_000)).toBe(0);
  });

  it("isRateLimited 只查不记，recordHit 只记不查，reset 清零", async () => {
    const k = key("helpers");
    expect(await isRateLimited(k, 2, 60_000)).toBe(0);
    await recordHit(k);
    await recordHit(k);
    expect(await isRateLimited(k, 2, 60_000)).toBeGreaterThan(0);
    await resetRateLimit(k);
    expect(await isRateLimited(k, 2, 60_000)).toBe(0);
  });

  it("不同 key 互不影响", async () => {
    const a = key("a");
    const b = key("b");
    await rateLimit(a, 1, 60_000);
    expect(await rateLimit(a, 1, 60_000)).toBeGreaterThan(0);
    expect(await rateLimit(b, 1, 60_000)).toBe(0);
  });
});
