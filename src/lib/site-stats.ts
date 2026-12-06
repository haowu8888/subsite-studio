import { prisma } from "./prisma";

/** 统计用的日期键（北京时间 YYYY-MM-DD） */
export function statDayKey(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export async function bumpDailyStat(siteId: string, field: "views" | "leads") {
  const day = statDayKey();
  await prisma.siteDailyStat.upsert({
    where: { siteId_day: { siteId, day } },
    update: { [field]: { increment: 1 } },
    create: { siteId, day, [field]: 1 },
  });
}

/** 最近 N 天的每日数据（缺失的日期补 0） */
export async function getRecentStats(siteId: string, days = 30) {
  const keys: string[] = [];
  const now = Date.now();
  for (let i = days - 1; i >= 0; i--) {
    keys.push(statDayKey(new Date(now - i * 86_400_000)));
  }
  const rows = await prisma.siteDailyStat.findMany({
    where: { siteId, day: { gte: keys[0] } },
  });
  const byDay = new Map(rows.map((r) => [r.day, r]));
  return keys.map((day) => ({
    day,
    views: byDay.get(day)?.views ?? 0,
    leads: byDay.get(day)?.leads ?? 0,
  }));
}
