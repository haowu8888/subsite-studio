import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminUser } from "@/lib/auth";
import { badJson, readJson } from "@/lib/http";
import { getReportForAdmin, REPORT_STATUS } from "@/lib/site-reports";
import { recordAdminAudit } from "@/lib/admin-audit";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const NEXT_STATUS: Record<string, string> = {
  resolve: REPORT_STATUS.RESOLVED,
  dismiss: REPORT_STATUS.DISMISSED,
  reopen: REPORT_STATUS.OPEN,
};

export async function PATCH(req: NextRequest, context: RouteContext) {
  const auth = await requireAdminUser();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const body = await readJson(req);
  if (!body) return badJson();
  const status = NEXT_STATUS[String(body.action || "")];
  if (!status) {
    return NextResponse.json({ error: "不支持的操作类型" }, { status: 400 });
  }

  const updated = await prisma.siteReport.updateMany({ where: { id }, data: { status } });
  if (!updated.count) {
    return NextResponse.json({ error: "举报记录不存在" }, { status: 404 });
  }
  await recordAdminAudit({
    adminId: auth.user.id,
    adminName: auth.user.name,
    action: `REPORT_${String(body.action).toUpperCase()}`,
    targetType: "report",
    targetId: id,
    detail: `将举报 ${id} 状态更新为 ${status}`,
  });
  return NextResponse.json({ report: await getReportForAdmin(id) });
}
