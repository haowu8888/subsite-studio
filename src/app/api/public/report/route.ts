import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { badJson, getClientIp, readJson, tooManyRequests } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { isReportReason } from "@/lib/report-reasons";

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  if (!body) return badJson();
  const siteId = String(body.siteId || "").trim();
  const reason = body.reason;
  const detail = String(body.detail || "").trim().slice(0, 1000);
  const contact = String(body.contact || "").trim().slice(0, 100);

  // 蜜罐字段：机器人会自动填写，直接假装成功
  if (typeof body.website === "string" && body.website.trim()) {
    return NextResponse.json({ ok: true }, { status: 201 });
  }
  if (!siteId || !isReportReason(reason)) {
    return NextResponse.json({ error: "请选择举报原因" }, { status: 400 });
  }

  const ip = getClientIp(req);
  const wait =
    (await rateLimit(`report:ip:${ip}:${siteId}`, 2, 24 * 60 * 60 * 1000)) ||
    (await rateLimit(`report:ip:${ip}`, 10, 24 * 60 * 60 * 1000));
  if (wait) return tooManyRequests(wait, "举报太频繁了，请稍后再试");

  const site = await prisma.site.findUnique({ where: { id: siteId }, select: { id: true } });
  if (!site) {
    return NextResponse.json({ error: "站点不存在" }, { status: 404 });
  }

  await prisma.siteReport.create({
    data: { siteId, reason, detail, contact },
  });
  return NextResponse.json({ ok: true }, { status: 201 });
}
