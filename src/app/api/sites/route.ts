import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { normalizeSlug, validateSlug } from "@/lib/domain";
import {
  CUSTOM_HTML_STARTERS,
  getTemplateMeta,
  SiteMode,
} from "@/lib/templates";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const sites = await prisma.site.findMany({
    where: { ownerId: user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      _count: {
        select: { leads: true },
      },
    },
  });

  return NextResponse.json({ sites });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const slug = normalizeSlug(String(body.slug || ""));
    const mode: SiteMode =
      body.mode === "CUSTOM_HTML" ? "CUSTOM_HTML" : "TEMPLATE";
    const templateKey = String(body.templateKey || "saas-landing");

    if (!name) {
      return NextResponse.json(
        { error: "请填写子网站名称" },
        { status: 400 }
      );
    }

    const slugValidation = validateSlug(slug);
    if (!slugValidation.valid) {
      return NextResponse.json(
        { error: slugValidation.error },
        { status: 400 }
      );
    }

    const exists = await prisma.site.findUnique({ where: { slug } });
    if (exists) {
      return NextResponse.json(
        { error: "该子网站标识已被占用，请更换其他后缀" },
        { status: 409 }
      );
    }

    const meta = getTemplateMeta(templateKey);
    const defaultContent = structuredClone(meta.defaultContent);
    defaultContent.heroTitle =
      body.contentConfig?.heroTitle || `${name}`;
    defaultContent.footerText =
      body.contentConfig?.footerText || `© 2026 ${name} · All Rights Reserved`;

    const themeJson = body.themeConfig
      ? typeof body.themeConfig === "string"
        ? body.themeConfig
        : JSON.stringify(body.themeConfig)
      : JSON.stringify(meta.defaultTheme);

    const contentJson = body.contentConfig
      ? typeof body.contentConfig === "string"
        ? body.contentConfig
        : JSON.stringify(body.contentConfig)
      : JSON.stringify(defaultContent);

    const customHtml =
      typeof body.customHtml === "string" && body.customHtml.trim()
        ? body.customHtml
        : CUSTOM_HTML_STARTERS[0].html;

    const site = await prisma.site.create({
      data: {
        name,
        slug,
        description:
          String(body.description || "").trim() ||
          meta.summary.slice(0, 80),
        favicon: String(body.favicon || meta.defaultIcon),
        mode,
        templateKey: meta.key,
        themeConfig: themeJson,
        contentConfig: contentJson,
        customHtml,
        aiPrompt: String(body.aiPrompt || ""),
        published: body.published !== false,
        showInExplore: body.showInExplore !== false,
        ownerId: user.id,
      },
    });

    return NextResponse.json({ site }, { status: 201 });
  } catch (err) {
    console.error("Create site error:", err);
    return NextResponse.json(
      { error: "创建子网站失败，请稍后重试" },
      { status: 500 }
    );
  }
}
