import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getClientIp, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { bumpClickStat } from "@/lib/site-stats";

const BOT_UA = /bot|crawl|spider|slurp|preview|headless|curl|wget|python|httpclient/i;

/** 轻量外链 / CTA 点击追踪 */
export async function POST(req: NextRequest) {
  const ua = req.headers.get("user-agent") || "";
  if (BOT_UA.test(ua)) {
    return NextResponse.json({ ok: true, counted: false });
  }

  const body = await readJson(req);
  const siteId = String(body?.siteId || "").trim();
  const label = String(body?.label || "").trim().slice(0, 60);
  const url = String(body?.url || "").trim().slice(0, 200);
  if (!siteId || !label) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const ip = getClientIp(req);
  const wait = await rateLimit(`click:${ip}:${siteId}`, 60, 10 * 60 * 1000);
  if (wait) {
    return NextResponse.json({ ok: true, counted: false });
  }

  const site = await prisma.site.findUnique({
    where: { id: siteId },
    select: { id: true, ownerId: true, published: true, suspended: true },
  });
  if (!site || !site.published || site.suspended) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }

  const session = await getSession();
  if (session?.userId === site.ownerId) {
    return NextResponse.json({ ok: true, counted: false });
  }

  await bumpClickStat(site.id, label, url || "#").catch(() => {});
  return NextResponse.json({ ok: true, counted: true });
}
