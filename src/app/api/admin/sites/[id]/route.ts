import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/auth";
import { badJson, readJson } from "@/lib/http";
import { REPORT_STATUS } from "@/lib/site-reports";
import { recordAdminAudit } from "@/lib/admin-audit";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** 管理员下线 / 恢复站点。下线时该站所有待处理举报一并标记为已处理 */
export async function PATCH(req: NextRequest, context: RouteContext) {
  const auth = await requireAdminUser();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const body = await readJson(req);
  if (!body || typeof body.suspended !== "boolean") return badJson();
  const suspended = body.suspended;
  const reason = suspended ? String(body.reason || "").trim().slice(0, 200) : "";

  const site = await prisma.site.findUnique({ where: { id }, select: { id: true, name: true, slug: true } });
  if (!site) {
    return NextResponse.json({ error: "站点不存在" }, { status: 404 });
  }

  await prisma.$transaction([
    prisma.site.update({
      where: { id },
      data: { suspended, suspendReason: reason },
    }),
    ...(suspended
      ? [
          prisma.siteReport.updateMany({
            where: { siteId: id, status: REPORT_STATUS.OPEN },
            data: { status: REPORT_STATUS.RESOLVED },
          }),
        ]
      : []),
  ]);

  await recordAdminAudit({
    adminId: auth.user.id,
    adminName: auth.user.name,
    action: suspended ? "SUSPEND_SITE" : "RESTORE_SITE",
    targetType: "site",
    targetId: site.id,
    detail: suspended
      ? `下线站点「${site.name}」(${site.slug})${reason ? `，原因：${reason}` : ""}`
      : `恢复站点「${site.name}」(${site.slug})`,
  });

  return NextResponse.json({ ok: true, suspended, suspendReason: reason });
}
