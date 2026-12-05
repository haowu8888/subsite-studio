import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { normalizeSlug, validateSlug } from "@/lib/domain";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const { id } = await context.params;
  const site = await prisma.site.findUnique({
    where: { id },
    include: {
      leads: {
        orderBy: { createdAt: "desc" },
        take: 50,
      },
    },
  });

  if (!site || (site.ownerId !== user.id && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "未找到该子网站或无权限访问" }, { status: 404 });
  }

  return NextResponse.json({ site });
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.site.findUnique({ where: { id } });
  if (!existing || (existing.ownerId !== user.id && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "未找到该子网站或无权限修改" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const data: Record<string, unknown> = {};

    if (typeof body.name === "string" && body.name.trim()) {
      data.name = body.name.trim();
    }
    if (typeof body.slug === "string") {
      const nextSlug = normalizeSlug(body.slug);
      if (nextSlug !== existing.slug) {
        const check = validateSlug(nextSlug);
        if (!check.valid) {
          return NextResponse.json({ error: check.error }, { status: 400 });
        }
        const conflict = await prisma.site.findUnique({
          where: { slug: nextSlug },
        });
        if (conflict && conflict.id !== existing.id) {
          return NextResponse.json(
            { error: "该子域名标识已被占用" },
            { status: 409 }
          );
        }
        data.slug = nextSlug;
      }
    }
    if (typeof body.description === "string") {
      data.description = body.description.trim();
    }
    if (typeof body.favicon === "string" && body.favicon.trim()) {
      data.favicon = body.favicon.trim().slice(0, 8);
    }
    if (body.mode === "TEMPLATE" || body.mode === "CUSTOM_HTML") {
      data.mode = body.mode;
    }
    if (typeof body.templateKey === "string") {
      data.templateKey = body.templateKey;
    }
    if (body.themeConfig !== undefined) {
      data.themeConfig =
        typeof body.themeConfig === "string"
          ? body.themeConfig
          : JSON.stringify(body.themeConfig);
    }
    if (body.contentConfig !== undefined) {
      data.contentConfig =
        typeof body.contentConfig === "string"
          ? body.contentConfig
          : JSON.stringify(body.contentConfig);
    }
    if (typeof body.customHtml === "string") {
      data.customHtml = body.customHtml;
    }
    if (typeof body.aiPrompt === "string") {
      data.aiPrompt = body.aiPrompt;
    }
    if (typeof body.published === "boolean") {
      data.published = body.published;
    }
    if (typeof body.showInExplore === "boolean") {
      data.showInExplore = body.showInExplore;
    }

    const updated = await prisma.site.update({
      where: { id },
      data,
    });

    return NextResponse.json({ site: updated });
  } catch (err) {
    console.error("Update site error:", err);
    return NextResponse.json(
      { error: "保存失败，请稍后重试" },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.site.findUnique({ where: { id } });
  if (!existing || (existing.ownerId !== user.id && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "未找到该子网站或无权限删除" }, { status: 404 });
  }

  await prisma.site.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
