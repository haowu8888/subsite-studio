import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** 全部标为已读 */
export async function POST(_req: NextRequest, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }
  const { id } = await context.params;
  const site = await prisma.site.findUnique({
    where: { id },
    select: { ownerId: true },
  });
  if (!site || (site.ownerId !== user.id && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "无权限操作" }, { status: 403 });
  }

  const { count } = await prisma.siteLead.updateMany({
    where: { siteId: id, read: false },
    data: { read: true },
  });
  return NextResponse.json({ ok: true, count });
}
