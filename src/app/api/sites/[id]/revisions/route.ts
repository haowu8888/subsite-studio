import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** 获取站点的历史版本快照列表（最近 15 条） */
export async function GET(_req: NextRequest, context: RouteContext) {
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
    return NextResponse.json({ error: "无权限查看" }, { status: 403 });
  }

  const revisions = await prisma.siteRevision.findMany({
    where: { siteId: id },
    orderBy: { createdAt: "desc" },
    take: 15,
    select: {
      id: true,
      label: true,
      name: true,
      favicon: true,
      mode: true,
      templateKey: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    revisions: revisions.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  });
}
