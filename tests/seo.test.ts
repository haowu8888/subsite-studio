import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import {
  appendReferralParams,
  buildSubsiteJsonLd,
  buildTemplateJsonLd,
  buildWebsiteJsonLd,
  getPlatformBaseUrl,
  isValidTemplateKey,
  serializeJsonLd,
  TEMPLATE_SEO_DETAILS,
} from "@/lib/seo";
import { TEMPLATE_LIST } from "@/lib/templates";

describe("website SEO & viral helpers", () => {
  const createdUserIds: string[] = [];

  beforeEach(async () => {
    await prisma.site.deleteMany({
      where: { slug: { in: ["seo-public-test", "seo-hidden-test"] } },
    });
  });

  afterAll(async () => {
    await prisma.site.deleteMany({
      where: { slug: { in: ["seo-public-test", "seo-hidden-test"] } },
    });
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
  });

  it("resolves canonical base URL and safe referral links", () => {
    expect(getPlatformBaseUrl("site.haowu.fun")).toBe("https://site.haowu.fun");
    expect(appendReferralParams("https://site.haowu.fun", "demo-site")).toBe(
      "https://site.haowu.fun?utm_source=subsite&utm_medium=powered_by&utm_campaign=demo-site"
    );
  });

  it("escapes < in JSON-LD serialization and covers all templates", () => {
    const raw = serializeJsonLd({ title: "</script><script>alert(1)</script>" });
    expect(raw).not.toContain("</script>");
    expect(raw).toContain("\\u003c");

    for (const tpl of TEMPLATE_LIST) {
      expect(isValidTemplateKey(tpl.key)).toBe(true);
      expect(TEMPLATE_SEO_DETAILS[tpl.key].faqs.length).toBeGreaterThan(0);
      const ld = buildTemplateJsonLd("https://site.haowu.fun", tpl);
      expect(ld).toHaveLength(2);
    }
    expect(isValidTemplateKey("unknown-tpl")).toBe(false);
    expect(buildWebsiteJsonLd("https://site.haowu.fun")["@type"]).toBe("WebApplication");
    expect(
      buildSubsiteJsonLd("https://site.haowu.fun", {
        name: "Demo",
        description: "Desc",
        slug: "demo",
      }).url
    ).toBe("https://site.haowu.fun/s/demo");
  });

  it("generates robots rules and sitemap with public subsites only", async () => {
    const owner = await prisma.user.create({
      data: {
        email: `seo-test-${Date.now()}@example.com`,
        name: "SEO Tester",
        passwordHash: "hash",
        status: "APPROVED",
      },
    });
    createdUserIds.push(owner.id);

    await prisma.site.create({
      data: {
        slug: "seo-public-test",
        name: "Public SEO Site",
        description: "Visible to search engines",
        ownerId: owner.id,
        published: true,
        suspended: false,
        showInExplore: true,
        accessPasswordHash: "",
      },
    });

    await prisma.site.create({
      data: {
        slug: "seo-hidden-test",
        name: "Hidden Draft Site",
        description: "Must not be in sitemap",
        ownerId: owner.id,
        published: false,
        suspended: false,
        showInExplore: true,
        accessPasswordHash: "",
      },
    });

    const robotsConfig = robots();
    expect(robotsConfig.sitemap).toMatch(/\/sitemap\.xml$/);

    const entries = await sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/explore"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/templates"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/templates/saas-landing"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/s/seo-public-test"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/s/seo-hidden-test"))).toBe(false);
  });
});
