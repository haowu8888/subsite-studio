import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getRecentStats } from "@/lib/site-stats";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** 最近 30 天每日访问量与留言数 */
export async function GET(_req: NextRequest, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }
  const { id } = await context.params;
  const site = await prisma.site.findUnique({
    where: { id },
    select: { ownerId: true, views: true },
  });
  if (!site || (site.ownerId !== user.id && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "无权限查看" }, { status: 403 });
  }

  const days = await getRecentStats(id, 30);
  return NextResponse.json({ totalViews: site.views, days });
}
