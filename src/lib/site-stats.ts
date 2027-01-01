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

/** 将原始 document.referrer 归一化为易读来源渠道名 */
export function classifyReferrer(
  rawReferrer: string | undefined | null,
  currentHost?: string | null
): string {
  const ref = (rawReferrer || "").trim();
  if (!ref) return "直接访问";
  try {
    const parsed = new URL(ref);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const selfHost = (currentHost || "")
      .split(":")[0]
      .toLowerCase()
      .replace(/^www\./, "");
    if (!host || (selfHost && host === selfHost)) return "站内跳转";
    if (host.includes("weixin.qq.com") || host.includes("wechat")) return "微信";
    if (host.includes("xiaohongshu.com") || host.includes("xhslink.com")) return "小红书";
    if (host.includes("zhihu.com")) return "知乎";
    if (host.includes("bilibili.com") || host.includes("b23.tv")) return "B站";
    if (host.includes("weibo.com") || host.includes("weibo.cn")) return "微博";
    if (host.includes("douyin.com")) return "抖音";
    if (host.includes("github.com")) return "GitHub";
    if (host.includes("google.")) return "Google 搜索";
    if (host.includes("baidu.com")) return "百度搜索";
    if (host.includes("bing.com")) return "Bing 搜索";
    if (host === "t.co" || host.includes("twitter.com") || host === "x.com") return "X / Twitter";
    return host.slice(0, 48);
  } catch {
    return "直接访问";
  }
}

export async function bumpReferrerStat(siteId: string, source: string) {
  const day = statDayKey();
  const cleanSource = (source || "直接访问").trim().slice(0, 60) || "直接访问";
  await prisma.siteReferrerStat.upsert({
    where: { siteId_day_source: { siteId, day, source: cleanSource } },
    update: { views: { increment: 1 } },
    create: { siteId, day, source: cleanSource, views: 1 },
  });
}

export async function bumpClickStat(siteId: string, label: string, url: string) {
  const cleanLabel = label.trim().slice(0, 60) || "未命名链接";
  const cleanUrl = url.trim().slice(0, 200) || "#";
  await prisma.siteClickStat.upsert({
    where: {
      siteId_label_url: { siteId, label: cleanLabel, url: cleanUrl },
    },
    update: { clicks: { increment: 1 } },
    create: { siteId, label: cleanLabel, url: cleanUrl, clicks: 1 },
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

/** 获取最近 N 天访客来源 TOP 排行与热门链接点击排行 */
export async function getSiteAnalyticsExtras(siteId: string, days = 30) {
  const sinceDay = statDayKey(new Date(Date.now() - (days - 1) * 86_400_000));
  const [refGroups, topClicks] = await Promise.all([
    prisma.siteReferrerStat.groupBy({
      by: ["source"],
      where: { siteId, day: { gte: sinceDay } },
      _sum: { views: true },
      orderBy: { _sum: { views: "desc" } },
      take: 8,
    }),
    prisma.siteClickStat.findMany({
      where: { siteId },
      orderBy: [{ clicks: "desc" }, { updatedAt: "desc" }],
      take: 10,
      select: { label: true, url: true, clicks: true },
    }),
  ]);

  return {
    referrers: refGroups.map((g) => ({
      source: g.source,
      views: g._sum.views ?? 0,
    })),
    topClicks,
  };
}
