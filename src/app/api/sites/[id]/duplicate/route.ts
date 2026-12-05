import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_req: NextRequest, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const { id } = await context.params;
  const source = await prisma.site.findUnique({ where: { id } });
  if (!source || (source.ownerId !== user.id && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "源站点不存在或无权限复制" }, { status: 404 });
  }

  const suffix = Math.random().toString(36).slice(2, 6);
  const newSlug = `${source.slug.slice(0, 28)}-${suffix}`;

  const cloned = await prisma.site.create({
    data: {
      name: `${source.name} (副本)`,
      slug: newSlug,
      description: source.description,
      favicon: source.favicon,
      mode: source.mode,
      templateKey: source.templateKey,
      themeConfig: source.themeConfig,
      contentConfig: source.contentConfig,
      customHtml: source.customHtml,
      aiPrompt: source.aiPrompt,
      published: false,
      showInExplore: source.showInExplore,
      ownerId: user.id,
    },
  });

  return NextResponse.json({ site: cloned }, { status: 201 });
}
