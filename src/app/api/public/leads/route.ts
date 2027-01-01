import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  badJson,
  getClientIp,
  readJson,
  tooManyRequests,
} from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { isSiteUnlocked, siteAccessCookieName } from "@/lib/site-access";
import { bumpDailyStat } from "@/lib/site-stats";
import { notifyNewLead } from "@/lib/lead-notify";

export async function POST(req: NextRequest) {
  try {
    const body = await readJson(req);
    if (!body) return badJson();
    const siteId = String(body.siteId || "").trim();
    const visitorName = String(body.visitorName || "").trim().slice(0, 60);
    const visitorContact = String(body.visitorContact || "").trim().slice(0, 100);
    const message = String(body.message || "").trim().slice(0, 1000);

    // 蜜罐字段：正常访客看不到，机器人会自动填写，直接假装成功
    if (typeof body.website === "string" && body.website.trim()) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    if (!siteId || !visitorName || !visitorContact) {
      return NextResponse.json(
        { error: "请填写您的称呼和联系方式" },
        { status: 400 }
      );
    }

    const ip = getClientIp(req);
    const wait =
      await rateLimit(`lead:ip:${ip}:${siteId}`, 5, 10 * 60 * 1000) ||
      await rateLimit(`lead:ip:${ip}`, 20, 60 * 60 * 1000) ||
      await rateLimit(`lead:site:${siteId}`, 200, 24 * 60 * 60 * 1000);
    if (wait) return tooManyRequests(wait, "提交太频繁了，请稍后再试");

    const site = await prisma.site.findUnique({
      where: { id: siteId },
      select: {
        id: true,
        name: true,
        slug: true,
        published: true,
        suspended: true,
        ownerId: true,
        accessPasswordHash: true,
        notifyEmail: true,
        notifyWebhookUrl: true,
        owner: { select: { email: true } },
      },
    });

    if (!site || !site.published || site.suspended) {
      return NextResponse.json(
        { error: "当前站点暂不可接收留言" },
        { status: 404 }
      );
    }

    if (site.accessPasswordHash) {
      const user = await getCurrentUser();
      const isOwner = user?.id === site.ownerId || user?.role === "ADMIN";
      const unlocked = isSiteUnlocked(
        site.id,
        site.accessPasswordHash,
        req.cookies.get(siteAccessCookieName(site.id))?.value
      );
      if (!isOwner && !unlocked) {
        return NextResponse.json({ error: "请先输入访问密码" }, { status: 403 });
      }
    }

    const lead = await prisma.siteLead.create({
      data: {
        siteId,
        visitorName,
        visitorContact,
        message: message || "（访客未填写附加备注）",
      },
    });
    await bumpDailyStat(siteId, "leads").catch(() => {});
    // 异步触发邮件 / Webhook 提醒，不阻塞访客响应
    void notifyNewLead(
      {
        id: site.id,
        name: site.name,
        slug: site.slug,
        notifyEmail: site.notifyEmail,
        notifyWebhookUrl: site.notifyWebhookUrl,
        ownerEmail: site.owner.email,
      },
      lead
    );

    return NextResponse.json({ ok: true, id: lead.id }, { status: 201 });
  } catch (err) {
    console.error("Create lead error:", err);
    return NextResponse.json(
      { error: "提交失败，请稍后重试" },
      { status: 500 }
    );
  }
}
