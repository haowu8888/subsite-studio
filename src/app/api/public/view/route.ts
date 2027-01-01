import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { readJson } from "@/lib/http";
import {
  bumpDailyStat,
  bumpReferrerStat,
  classifyReferrer,
} from "@/lib/site-stats";

const BOT_UA = /bot|crawl|spider|slurp|preview|headless|curl|wget|python|httpclient/i;
// 同一浏览器 30 分钟内重复访问只计一次
const DEDUPE_SECONDS = 30 * 60;

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  const siteId = String(body?.siteId || "").trim();
  const rawReferrer = typeof body?.referrer === "string" ? body.referrer.slice(0, 500) : "";
  if (!siteId) return NextResponse.json({ ok: false }, { status: 400 });

  const cookieName = `sv_${siteId}`;
  const ua = req.headers.get("user-agent") || "";
  if (req.cookies.get(cookieName) || BOT_UA.test(ua)) {
    return NextResponse.json({ ok: true, counted: false });
  }

  const site = await prisma.site.findUnique({
    where: { id: siteId },
    select: { id: true, ownerId: true, published: true, suspended: true },
  });
  if (!site || !site.published || site.suspended) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }

  // 站主自己浏览不计数
  const session = await getSession();
  const counted = session?.userId !== site.ownerId;
  if (counted) {
    const source = classifyReferrer(rawReferrer, req.headers.get("host"));
    await prisma.site.update({
      where: { id: site.id },
      data: { views: { increment: 1 } },
    });
    await Promise.all([
      bumpDailyStat(site.id, "views").catch(() => {}),
      bumpReferrerStat(site.id, source).catch(() => {}),
    ]);
  }

  const res = NextResponse.json({ ok: true, counted });
  res.cookies.set(cookieName, "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: DEDUPE_SECONDS,
  });
  return res;
}
