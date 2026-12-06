import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { statDayKey } from "@/lib/site-stats";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function csvCell(value: string): string {
  // 防止 Excel 把以 = + - @ 开头的内容当公式执行
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** 导出全部留言为 CSV（带 BOM，Excel 直接打开不乱码） */
export async function GET(_req: NextRequest, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }
  const { id } = await context.params;
  const site = await prisma.site.findUnique({
    where: { id },
    select: { ownerId: true, slug: true },
  });
  if (!site || (site.ownerId !== user.id && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "无权限操作" }, { status: 403 });
  }

  const leads = await prisma.siteLead.findMany({
    where: { siteId: id },
    orderBy: { createdAt: "desc" },
  });

  const header = ["提交时间", "称呼", "联系方式", "留言", "状态"];
  const rows = leads.map((l) =>
    [
      l.createdAt.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" }),
      l.visitorName,
      l.visitorContact,
      l.message,
      l.read ? "已读" : "未读",
    ]
      .map(csvCell)
      .join(",")
  );
  const csv = "﻿" + [header.map(csvCell).join(","), ...rows].join("\r\n");
  const filename = `${site.slug}-留言-${statDayKey()}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "no-store",
    },
  });
}
