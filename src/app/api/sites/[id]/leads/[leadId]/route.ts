import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { badJson, readJson } from "@/lib/http";

interface RouteContext {
  params: Promise<{ id: string; leadId: string }>;
}

async function canManage(siteId: string) {
  const user = await getCurrentUser();
  if (!user) return "unauthorized" as const;
  const site = await prisma.site.findUnique({
    where: { id: siteId },
    select: { ownerId: true },
  });
  if (!site || (site.ownerId !== user.id && user.role !== "ADMIN")) {
    return "forbidden" as const;
  }
  return "ok" as const;
}

function denied(result: "unauthorized" | "forbidden") {
  return result === "unauthorized"
    ? NextResponse.json({ error: "请先登录" }, { status: 401 })
    : NextResponse.json({ error: "无权限操作" }, { status: 403 });
}

/** 标记单条留言已读 / 未读 */
export async function PATCH(req: NextRequest, context: RouteContext) {
  const { id, leadId } = await context.params;
  const access = await canManage(id);
  if (access !== "ok") return denied(access);

  const body = await readJson(req);
  if (!body || typeof body.read !== "boolean") return badJson();

  await prisma.siteLead.updateMany({
    where: { id: leadId, siteId: id },
    data: { read: body.read },
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const { id, leadId } = await context.params;
  const access = await canManage(id);
  if (access !== "ok") return denied(access);

  await prisma.siteLead.deleteMany({
    where: { id: leadId, siteId: id },
  });

  return NextResponse.json({ ok: true });
}
