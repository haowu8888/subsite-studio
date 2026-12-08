import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { normalizeSlug, validateSlug } from "@/lib/domain";
import {
  CUSTOM_HTML_STARTERS,
  getTemplateMeta,
  SiteMode,
} from "@/lib/templates";
import { badJson, readJson, tooManyRequests } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import {
  checkCustomHtml,
  isValidTemplateKey,
  parseConfigField,
  SITE_LIMITS,
} from "@/lib/site-input";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const sites = await prisma.site.findMany({
    where: { ownerId: user.id },
    orderBy: { updatedAt: "desc" },
    omit: { accessPasswordHash: true },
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

  const wait = await rateLimit(`create-site:${user.id}`, 30, 60 * 60 * 1000);
  if (wait) return tooManyRequests(wait, "创建站点过于频繁，请稍后再试");

  try {
    const body = await readJson(req);
    if (!body) return badJson();
    const name = String(body.name || "").trim();
    const slug = normalizeSlug(String(body.slug || ""));
    const mode: SiteMode =
      body.mode === "CUSTOM_HTML" ? "CUSTOM_HTML" : "TEMPLATE";
    const templateKey = isValidTemplateKey(body.templateKey)
      ? body.templateKey
      : "saas-landing";

    if (!name) {
      return NextResponse.json(
        { error: "请填写子网站名称" },
        { status: 400 }
      );
    }
    if (name.length > SITE_LIMITS.name) {
      return NextResponse.json(
        { error: `子网站名称最多 ${SITE_LIMITS.name} 个字符` },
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
    defaultContent.heroTitle = name;
    defaultContent.footerText = `© ${new Date().getFullYear()} ${name} · All Rights Reserved`;

    let themeJson = JSON.stringify(meta.defaultTheme);
    if (body.themeConfig) {
      const parsed = parseConfigField(body.themeConfig, "主题配置");
      if ("error" in parsed) {
        return NextResponse.json({ error: parsed.error }, { status: 400 });
      }
      themeJson = parsed.value;
    }

    let contentJson = JSON.stringify(defaultContent);
    if (body.contentConfig) {
      const parsed = parseConfigField(body.contentConfig, "内容配置");
      if ("error" in parsed) {
        return NextResponse.json({ error: parsed.error }, { status: 400 });
      }
      contentJson = parsed.value;
    }

    const customHtml =
      typeof body.customHtml === "string" && body.customHtml.trim()
        ? body.customHtml
        : CUSTOM_HTML_STARTERS[0].html;
    const htmlError = checkCustomHtml(customHtml);
    if (htmlError) {
      return NextResponse.json({ error: htmlError }, { status: 400 });
    }

    const site = await prisma.site.create({
      omit: { accessPasswordHash: true },
      data: {
        name,
        slug,
        description:
          String(body.description || "")
            .trim()
            .slice(0, SITE_LIMITS.description) || meta.summary.slice(0, 80),
        favicon: String(body.favicon || meta.defaultIcon).trim().slice(0, SITE_LIMITS.favicon),
        mode,
        templateKey: meta.key,
        themeConfig: themeJson,
        contentConfig: contentJson,
        customHtml,
        aiPrompt: String(body.aiPrompt || "").slice(0, SITE_LIMITS.aiPrompt),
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
