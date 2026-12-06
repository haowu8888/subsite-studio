import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth";
import {
  badJson,
  getClientIp,
  isHttpsRequest,
  rateLimit,
  readJson,
  tooManyRequests,
} from "@/lib/http";
import { siteAccessCookieName, siteAccessToken } from "@/lib/site-access";

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  if (!body) return badJson();
  const siteId = String(body.siteId || "").trim();
  const password = String(body.password || "");

  const wait = rateLimit(`unlock:${getClientIp(req)}:${siteId}`, 10, 10 * 60 * 1000);
  if (wait) return tooManyRequests(wait, "尝试次数过多，请稍后再试");

  const site = await prisma.site.findUnique({
    where: { id: siteId },
    select: { id: true, accessPasswordHash: true },
  });
  if (!site || !site.accessPasswordHash) {
    return NextResponse.json({ error: "站点不存在或无需密码" }, { status: 404 });
  }
  if (!password || !verifyPassword(password, site.accessPasswordHash)) {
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
