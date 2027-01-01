import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import {
  normalizeCustomDomain,
  normalizeSlug,
  validateCustomDomain,
  validateSlug,
} from "@/lib/domain";
import { badJson, readJson } from "@/lib/http";
import {
  checkCustomHtml,
  isValidTemplateKey,
  parseConfigField,
  SITE_LIMITS,
} from "@/lib/site-input";
import { createSiteRevision } from "@/lib/site-revisions";
import { checkPublicHttpUrl } from "@/lib/url-guard";

function invalid(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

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
    omit: { accessPasswordHash: true },
    include: {
      leads: {
        orderBy: { createdAt: "desc" },
        take: 50,
      },
    },
  });

  if (!site || (site.ownerId !== user.id && user.role !== "ADMIN")) {
    return NextResponse.json(
      { error: "未找到该子网站或无权限访问" },
      { status: 404 }
    );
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
    return NextResponse.json(
      { error: "未找到该子网站或无权限修改" },
      { status: 404 }
    );
  }

  try {
    const body = await readJson(req);
    if (!body) return badJson();
    const data: Record<string, unknown> = {};

    if (typeof body.name === "string" && body.name.trim()) {
      if (body.name.trim().length > SITE_LIMITS.name) {
        return invalid(`子网站名称最多 ${SITE_LIMITS.name} 个字符`);
      }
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
      data.description = body.description
        .trim()
        .slice(0, SITE_LIMITS.description);
    }
    if (typeof body.favicon === "string" && body.favicon.trim()) {
      data.favicon = body.favicon.trim().slice(0, SITE_LIMITS.favicon);
    }
    if (body.mode === "TEMPLATE" || body.mode === "CUSTOM_HTML") {
      data.mode = body.mode;
    }
    if (body.templateKey !== undefined) {
      if (!isValidTemplateKey(body.templateKey)) {
        return invalid("不支持的模板类型");
      }
      data.templateKey = body.templateKey;
    }
    if (body.themeConfig !== undefined) {
      const parsed = parseConfigField(body.themeConfig, "主题配置");
      if ("error" in parsed) return invalid(parsed.error);
      data.themeConfig = parsed.value;
    }
    if (body.contentConfig !== undefined) {
      const parsed = parseConfigField(body.contentConfig, "内容配置");
      if ("error" in parsed) return invalid(parsed.error);
      data.contentConfig = parsed.value;
    }
    if (typeof body.customHtml === "string") {
      const htmlError = checkCustomHtml(body.customHtml);
      if (htmlError) return invalid(htmlError);
      data.customHtml = body.customHtml;
    }
    if (typeof body.aiPrompt === "string") {
      data.aiPrompt = body.aiPrompt.slice(0, SITE_LIMITS.aiPrompt);
    }
    if (typeof body.published === "boolean") {
      data.published = body.published;
    }
    if (typeof body.showInExplore === "boolean") {
      data.showInExplore = body.showInExplore;
    }
    // 自定义独立域名：传空串表示解绑
    if (typeof body.customDomain === "string") {
      const normalized = normalizeCustomDomain(body.customDomain);
      if (!normalized) {
        data.customDomain = null;
      } else {
        const check = validateCustomDomain(normalized);
        if (!check.valid) {
          return invalid(check.error || "自定义域名格式不正确");
        }
        if (normalized !== existing.customDomain) {
          const conflict = await prisma.site.findUnique({
            where: { customDomain: normalized },
            select: { id: true },
          });
          if (conflict && conflict.id !== existing.id) {
            return NextResponse.json(
              { error: "该自定义域名已被其他站点绑定" },
              { status: 409 }
            );
          }
        }
        data.customDomain = normalized;
      }
    }
    // 新留言通知设置
    if (typeof body.notifyEmail === "boolean") {
      data.notifyEmail = body.notifyEmail;
    }
    if (typeof body.notifyWebhookUrl === "string") {
      const webhook = body.notifyWebhookUrl.trim().slice(0, 500);
      if (webhook) {
        const urlErr = await checkPublicHttpUrl(webhook);
        if (urlErr) return invalid(`Webhook 地址无效：${urlErr}`);
      }
      data.notifyWebhookUrl = webhook;
    }
    // 访问密码：传空串表示取消密码
    if (typeof body.accessPassword === "string") {
      const pwd = body.accessPassword;
      if (pwd && (pwd.length < 6 || pwd.length > 64)) {
        return invalid("访问密码需要 6–64 个字符");
      }
      data.accessPasswordHash = pwd ? hashPassword(pwd) : "";
    }

    // 内容 / 主题 / HTML 发生实质变化时，先把旧状态存一条历史快照
    const contentChanged =
      (data.name !== undefined && data.name !== existing.name) ||
      (data.mode !== undefined && data.mode !== existing.mode) ||
      (data.templateKey !== undefined &&
        data.templateKey !== existing.templateKey) ||
      (data.themeConfig !== undefined &&
        data.themeConfig !== existing.themeConfig) ||
      (data.contentConfig !== undefined &&
        data.contentConfig !== existing.contentConfig) ||
      (data.customHtml !== undefined &&
        data.customHtml !== existing.customHtml);

    if (contentChanged) {
      const label =
        typeof body.revisionLabel === "string" && body.revisionLabel.trim()
          ? body.revisionLabel.trim()
          : "保存前备份";
      await createSiteRevision(existing, label).catch(() => {});
    }

    const { accessPasswordHash, ...updated } = await prisma.site.update({
      where: { id },
      data,
    });

    return NextResponse.json({
      site: { ...updated, hasPassword: Boolean(accessPasswordHash) },
    });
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
    return NextResponse.json(
      { error: "未找到该子网站或无权限删除" },
      { status: 404 }
    );
  }

  await prisma.site.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
