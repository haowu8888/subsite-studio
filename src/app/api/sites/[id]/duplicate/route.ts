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
  if (source.suspended && user.role !== "ADMIN") {
    return NextResponse.json({ error: "该站点已被平台下线，不能复制" }, { status: 403 });
  }

  // 随机后缀可能撞上已有标识，最多重试几次
  const base = source.slug.slice(0, 28).replace(/-+$/, "");
  let newSlug = "";
  for (let i = 0; i < 6 && !newSlug; i++) {
    const candidate = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    const taken = await prisma.site.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!taken) newSlug = candidate;
  }
  if (!newSlug) {
    return NextResponse.json({ error: "生成副本标识失败，请重试" }, { status: 500 });
  }

  const cloned = await prisma.site.create({
    omit: { accessPasswordHash: true },
    data: {
      name: `${source.name} (副本)`.slice(0, 60),
      slug: newSlug,
      description: source.description,
      favicon: source.favicon,
      mode: source.mode,
      templateKey: source.templateKey,
      themeConfig: source.themeConfig,
      contentConfig: source.contentConfig,
      customHtml: source.customHtml,
      aiPrompt: source.aiPrompt,
      accessPasswordHash: source.accessPasswordHash,
      published: false,
      showInExplore: source.showInExplore,
      ownerId: user.id,
    },
  });

  return NextResponse.json({ site: cloned }, { status: 201 });
}
