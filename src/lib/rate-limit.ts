// 滑动窗口限流，计数存在数据库里，服务重启不会清零
import { prisma } from "./prisma";

// 最长窗口为 1 天，更早的记录定期清理
const MAX_WINDOW_MS = 24 * 60 * 60 * 1000;
let lastSweep = 0;

function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  prisma.rateLimitHit
    .deleteMany({ where: { at: { lt: new Date(now - MAX_WINDOW_MS) } } })
    .catch(() => {});
}

/** 已超限时返回需等待的秒数，否则返回 0 */
async function waitSeconds(key: string, limit: number, windowMs: number, now: number) {
  const since = new Date(now - windowMs);
  const count = await prisma.rateLimitHit.count({ where: { key, at: { gt: since } } });
  if (count < limit) return 0;
  // 等到足够多的旧记录过期、计数回到限额以下
  const pivot = await prisma.rateLimitHit.findFirst({
    where: { key, at: { gt: since } },
    orderBy: { at: "asc" },
    skip: count - limit,
    select: { at: true },
  });
  const expiresAt = (pivot?.at.getTime() ?? now) + windowMs;
  return Math.max(1, Math.ceil((expiresAt - now) / 1000));
}

/**
 * 检查并记录一次请求。超出限制时返回需等待的秒数，否则返回 0。
 * 统计与写入不在同一事务里，并发时可能略超限额，可以接受。
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<number> {
  const now = Date.now();
  sweep(now);
  const wait = await waitSeconds(key, limit, windowMs, now);
  if (wait) return wait;
  await prisma.rateLimitHit.create({ data: { key, at: new Date(now) } });
  return 0;
}

/** 只查看是否已超限，不记录本次 */
export function isRateLimited(key: string, limit: number, windowMs: number): Promise<number> {
  return waitSeconds(key, limit, windowMs, Date.now());
}

/** 只记录一次，不检查 */
export async function recordHit(key: string): Promise<void> {
  await prisma.rateLimitHit.create({ data: { key } });
}

export async function resetRateLimit(key: string): Promise<void> {
  await prisma.rateLimitHit.deleteMany({ where: { key } });
}
