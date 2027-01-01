import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readJson } from "@/lib/http";

const PAGE_SIZE = 20;

/** 跨站点全局留言查询（支持按站点、未读状态、关键词与分页筛选） */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const siteId = (sp.get("siteId") || "").trim();
  const status = sp.get("status") === "unread" ? "unread" : "all";
  const q = (sp.get("q") || "").trim().slice(0, 80);
  const page = Math.max(1, Number.parseInt(sp.get("page") || "1", 10) || 1);

  const where = {
    site: { ownerId: user.id },
    ...(siteId ? { siteId } : {}),
    ...(status === "unread" ? { read: false } : {}),
    ...(q
      ? {
          OR: [
            { visitorName: { contains: q } },
            { visitorContact: { contains: q } },
            { message: { contains: q } },
          ],
        }
      : {}),
  };

  const [total, unreadTotal, leads] = await Promise.all([
    prisma.siteLead.count({ where }),
    prisma.siteLead.count({
      where: {
        site: { ownerId: user.id },
        ...(siteId ? { siteId } : {}),
        read: false,
      },
    }),
    prisma.siteLead.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        site: {
          select: { id: true, name: true, slug: true, favicon: true },
        },
      },
    }),
  ]);

  return NextResponse.json({
    total,
    unreadTotal,
    page,
    pageSize: PAGE_SIZE,
    leads: leads.map((l) => ({
      id: l.id,
      siteId: l.siteId,
      siteName: l.site.name,
      siteSlug: l.site.slug,
      siteFavicon: l.site.favicon,
      visitorName: l.visitorName,
      visitorContact: l.visitorContact,
      message: l.message,
      read: l.read,
      createdAt: l.createdAt.toISOString(),
    })),
  });
}

/** 批量标记当前用户所有（或指定站点）未读留言为已读 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }
  const body = await readJson(req);
  const siteId = typeof body?.siteId === "string" ? body.siteId.trim() : "";

  const result = await prisma.siteLead.updateMany({
    where: {
      read: false,
      site: { ownerId: user.id },
      ...(siteId ? { siteId } : {}),
    },
    data: { read: true },
  });

  return NextResponse.json({ ok: true, updated: result.count });
}
