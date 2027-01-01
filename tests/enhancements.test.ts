import { describe, expect, it } from "vitest";
import {
  exportSiteToStandaloneHtml,
  getTemplateMeta,
  parseContentConfig,
  safeHref,
  safeImageUrl,
  TEMPLATE_LIST,
} from "@/lib/templates";
import { TEMPLATE_SEO_DETAILS } from "@/lib/seo";
import { generateQrMatrix, generateQrSvg } from "@/lib/qrcode";
import {
  extractCustomDomain,
  normalizeCustomDomain,
  validateCustomDomain,
} from "@/lib/domain";
import {
  bumpClickStat,
  bumpReferrerStat,
  classifyReferrer,
  getSiteAnalyticsExtras,
} from "@/lib/site-stats";
import { buildWebhookPayload } from "@/lib/lead-notify";
import { createSiteRevision } from "@/lib/site-revisions";
import { getAdminOverviewData, recordAdminAudit } from "@/lib/admin-audit";
import { prisma } from "@/lib/prisma";

describe("safeHref & safeImageUrl 链接安全清洗", () => {
  it("拒绝 javascript: / data: / vbscript: 等危险协议", () => {
    expect(safeHref("javascript:alert(1)")).toBe("#contact");
    expect(safeHref("  JaVaScRiPt:void(0)")).toBe("#contact");
    expect(safeHref("data:text/html,<script>alert(1)</script>")).toBe("#contact");
    expect(safeHref("vbscript:msgbox(1)")).toBe("#contact");
    expect(safeHref("//evil.com/phish")).toBe("#contact");
  });

  it("放行合法锚点、相对路径、https / http / mailto / tel", () => {
    expect(safeHref("#features")).toBe("#features");
    expect(safeHref("/pricing")).toBe("/pricing");
    expect(safeHref("https://example.com/path?a=1")).toBe("https://example.com/path?a=1");
    expect(safeHref("mailto:hi@example.com")).toBe("mailto:hi@example.com");
    expect(safeHref("tel:+8613800138000")).toBe("tel:+8613800138000");
  });

  it("safeImageUrl 仅允许 http(s) 图片地址", () => {
    expect(safeImageUrl("https://cdn.example.com/a.png")).toBe("https://cdn.example.com/a.png");
    expect(safeImageUrl("javascript:alert(1)")).toBe("");
    expect(safeImageUrl("data:image/svg+xml,<svg/>")).toBe("");
  });

  it("parseContentConfig 会自动清洗危险跳转链接与图片地址", () => {
    const parsed = parseContentConfig(
      JSON.stringify({
        primaryCtaUrl: "javascript:alert(1)",
        heroImageUrl: "javascript:alert(2)",
        navLinks: [{ label: "恶意", href: "javascript:alert(3)" }],
        items: [{ icon: "⚡", title: "测试", description: "描述", link: "data:text/html,hi" }],
      }),
      "saas-landing"
    );
    expect(parsed.primaryCtaUrl).toBe("#contact");
    expect(parsed.heroImageUrl).toBe("");
    expect(parsed.navLinks[0].href).toBe("#features");
    expect(parsed.items[0].link).toBe("#contact");
  });
});

describe("8 套模板与独立 HTML 导出", () => {
  it("8 套模板均有对应的 SEO 详情配置", () => {
    expect(TEMPLATE_LIST.length).toBe(8);
    for (const tpl of TEMPLATE_LIST) {
      expect(TEMPLATE_SEO_DETAILS[tpl.key]).toBeDefined();
      expect(TEMPLATE_SEO_DETAILS[tpl.key].highlights.length).toBeGreaterThan(0);
    }
  });

  it("exportSiteToStandaloneHtml 输出包含表单桥接并转义特殊字符", () => {
    const meta = getTemplateMeta("pricing-plans");
    const html = exportSiteToStandaloneHtml({
      name: "测试<script>站点",
      description: "测试简介",
      favicon: "💎",
      templateKey: "pricing-plans",
      theme: meta.defaultTheme,
      content: {
        ...meta.defaultContent,
        primaryCtaUrl: "javascript:alert(1)",
      },
    });
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("data-subsite-lead");
    expect(html).not.toContain("<script>站点");
    expect(html).toContain("&lt;script&gt;站点");
    expect(html).not.toContain("javascript:alert");
  });
});

describe("QR Code 二维码生成", () => {
  it("为短链接与长链接生成标准正方形矩阵与 SVG", () => {
    const m1 = generateQrMatrix("https://site.haowu.fun/s/nanfeng");
    expect(m1.length).toBeGreaterThanOrEqual(21);
    expect(m1.length).toBe(m1[0].length);
    // 左上角 7x7 定位符中心与外框必为黑色
    expect(m1[0][0]).toBe(true);
    expect(m1[3][3]).toBe(true);
    expect(m1[1][1]).toBe(false);

    const svg = generateQrSvg("https://my-awesome-brand.example.com/s/launch-2027");
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg.endsWith("</svg>")).toBe(true);
    expect(svg).toContain("<path ");
  });
});

describe("自定义独立域名校验与解析", () => {
  it("归一化并校验自定义域名", () => {
    expect(normalizeCustomDomain("HTTPS://WWW.Brand.COM/path")).toBe("www.brand.com");
    expect(validateCustomDomain("www.mybrand.com").valid).toBe(true);
    expect(validateCustomDomain("localhost").valid).toBe(false);
    expect(validateCustomDomain("127.0.0.1").valid).toBe(false);
    expect(validateCustomDomain("bad domain").valid).toBe(false);
  });

  it("extractCustomDomain 仅识别非平台自身且非本机的外部域名", () => {
    expect(extractCustomDomain("www.client.com", "haowu.fun")).toBe("www.client.com");
    expect(extractCustomDomain("haowu.fun", "haowu.fun")).toBeNull();
    expect(extractCustomDomain("sub.haowu.fun", "haowu.fun")).toBeNull();
    expect(extractCustomDomain("demo.localhost:3000", "haowu.fun")).toBeNull();
  });
});

describe("访客来源归类与 Webhook 负载", () => {
  it("正确归类常见来源渠道", () => {
    expect(classifyReferrer("")).toBe("直接访问");
    expect(classifyReferrer("https://www.xiaohongshu.com/explore/123")).toBe("小红书");
    expect(classifyReferrer("https://github.com/org/repo")).toBe("GitHub");
    expect(classifyReferrer("https://www.google.com/search?q=test")).toBe("Google 搜索");
    expect(classifyReferrer("https://demo.haowu.fun/a", "demo.haowu.fun")).toBe("站内跳转");
  });

  it("按不同 Webhook 平台组装格式", () => {
    const site = { id: "s1", name: "南风咖啡", slug: "nanfeng" };
    const lead = {
      id: "l1",
      visitorName: "林先生",
      visitorContact: "wx_123",
      message: "咨询预约",
      createdAt: new Date("2027-01-01T12:00:00Z"),
    };
    const feishu = buildWebhookPayload(
      "https://open.feishu.cn/open-apis/bot/v2/hook/xxx",
      site,
      lead
    );
    expect(feishu.msg_type).toBe("text");

    const wecom = buildWebhookPayload(
      "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=123",
      site,
      lead
    );
    expect(wecom.msgtype).toBe("text");

    const generic = buildWebhookPayload("https://hooks.example.com/lead", site, lead);
    expect(generic.event).toBe("site.lead.created");
  });
});

describe("版本快照、来源/点击统计与管理员审计日志（数据库集成）", () => {
  it("自动留存并裁剪站点历史快照、写入统计与审计日志", async () => {
    const user = await prisma.user.create({
      data: {
        email: `enh-${Date.now()}@test.local`,
        name: "测试管理员",
        role: "ADMIN",
      },
    });
    const site = await prisma.site.create({
      data: {
        slug: `enh-site-${Date.now()}`,
        name: "测试子站",
        ownerId: user.id,
      },
    });

    // 写入 17 条快照，应自动裁剪为最近 15 条
    for (let i = 0; i < 17; i++) {
      await createSiteRevision(site, `快照 ${i + 1}`);
    }
    const revCount = await prisma.siteRevision.count({ where: { siteId: site.id } });
    expect(revCount).toBe(15);

    // 写入来源与点击统计
    await bumpReferrerStat(site.id, "小红书");
    await bumpReferrerStat(site.id, "小红书");
    await bumpClickStat(site.id, "立即预约", "#contact");
    const extras = await getSiteAnalyticsExtras(site.id, 30);
    expect(extras.referrers[0]).toEqual({ source: "小红书", views: 2 });
    expect(extras.topClicks[0].clicks).toBe(1);

    // 写入管理员审计日志并检查概览查询
    await recordAdminAudit({
      adminId: user.id,
      adminName: user.name,
      action: "SUSPEND_SITE",
      targetType: "site",
      targetId: site.id,
      detail: "测试审计记录",
    });
    const overview = await getAdminOverviewData();
    expect(overview.kpis.totalSites).toBeGreaterThanOrEqual(1);
    expect(overview.auditLogs.some((l) => l.targetId === site.id)).toBe(true);

    await prisma.user.delete({ where: { id: user.id } });
  });
});
