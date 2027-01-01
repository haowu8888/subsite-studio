import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createSiteRevision } from "@/lib/site-revisions";
import { parseContentConfig, parseThemeConfig } from "@/lib/templates";

interface RouteContext {
  params: Promise<{ id: string; revId: string }>;
}

/** 将站点恢复到指定历史快照（恢复前自动把当前版本存为备份） */
export async function POST(_req: NextRequest, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }
  const { id, revId } = await context.params;
  const [site, rev] = await Promise.all([
    prisma.site.findUnique({ where: { id } }),
    prisma.siteRevision.findFirst({ where: { id: revId, siteId: id } }),
  ]);

  if (!site || (site.ownerId !== user.id && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "无权限操作" }, { status: 403 });
  }
  if (!rev) {
    return NextResponse.json({ error: "未找到该历史版本" }, { status: 404 });
  }

  // 先把当前状态留档，避免误回滚无法找回
  await createSiteRevision(site, "回滚前自动备份").catch(() => {});

  const { accessPasswordHash, ...updated } = await prisma.site.update({
    where: { id },
    data: {
      name: rev.name,
      description: rev.description,
      favicon: rev.favicon,
      mode: rev.mode,
      templateKey: rev.templateKey,
      themeConfig: rev.themeConfig,
      contentConfig: rev.contentConfig,
      customHtml: rev.customHtml,
    },
  });

  return NextResponse.json({
    site: {
      ...updated,
      hasPassword: Boolean(accessPasswordHash),
      themeConfig: parseThemeConfig(updated.themeConfig, updated.templateKey),
      contentConfig: parseContentConfig(
        updated.contentConfig,
        updated.templateKey
      ),
    },
  });
}
