import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteContext {
  params: Promise<{ id: string; leadId: string }>;
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const { id, leadId } = await context.params;
  const site = await prisma.site.findUnique({
    where: { id },
    select: { ownerId: true },
  });

  if (!site || (site.ownerId !== user.id && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "无权限操作" }, { status: 403 });
  }

  await prisma.siteLead.deleteMany({
    where: { id: leadId, siteId: id },
  });

  return NextResponse.json({ ok: true });
}
