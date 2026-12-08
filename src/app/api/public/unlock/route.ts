import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth";
import {
  badJson,
  getClientIp,
  isHttpsRequest,
  readJson,
  tooManyRequests,
} from "@/lib/http";
import { isRateLimited, rateLimit, recordHit } from "@/lib/rate-limit";
import { siteAccessCookieName, siteAccessToken } from "@/lib/site-access";

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  if (!body) return badJson();
  const siteId = String(body.siteId || "").trim();
  const password = String(body.password || "");

  // 单个 IP 10 分钟 10 次；另外单站每小时最多 200 次失败，防换 IP 爆破
  const siteFailKey = `unlock:fail:${siteId}`;
  const wait =
    (await rateLimit(`unlock:${getClientIp(req)}:${siteId}`, 10, 10 * 60 * 1000)) ||
    (await isRateLimited(siteFailKey, 200, 60 * 60 * 1000));
  if (wait) return tooManyRequests(wait, "尝试次数过多，请稍后再试");

  const site = await prisma.site.findUnique({
    where: { id: siteId },
    select: { id: true, accessPasswordHash: true },
  });
  if (!site || !site.accessPasswordHash) {
    return NextResponse.json({ error: "站点不存在或无需密码" }, { status: 404 });
  }
  if (!password || !verifyPassword(password, site.accessPasswordHash)) {
    await recordHit(siteFailKey);
    return NextResponse.json({ error: "访问密码不正确" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(
    siteAccessCookieName(site.id),
    siteAccessToken(site.id, site.accessPasswordHash),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttpsRequest(req),
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    }
  );
  return res;
}
