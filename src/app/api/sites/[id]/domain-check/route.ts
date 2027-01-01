import { resolve4, resolveCname } from "node:dns/promises";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getRootHostname, normalizeCustomDomain } from "@/lib/domain";
import { prisma } from "@/lib/prisma";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** 检测自定义独立域名的 CNAME / A 解析状态 */
export async function GET(_req: NextRequest, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }
  const { id } = await context.params;
  const site = await prisma.site.findUnique({
    where: { id },
    select: { ownerId: true, customDomain: true },
  });
  if (!site || (site.ownerId !== user.id && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "无权限操作" }, { status: 403 });
  }
  const domain = normalizeCustomDomain(site.customDomain || "");
  if (!domain) {
    return NextResponse.json({
      configured: false,
      verified: false,
      message: "尚未绑定自定义独立域名",
    });
  }

  const expectedTarget = getRootHostname();
  let cnames: string[] = [];
  let ips: string[] = [];
  try {
    cnames = await resolveCname(domain);
  } catch {}
  try {
    ips = await resolve4(domain);
  } catch {}

  const cnameMatched =
    Boolean(expectedTarget) &&
    cnames.some(
      (c) => c.toLowerCase().replace(/\.+$/, "") === expectedTarget
    );

  return NextResponse.json({
    configured: true,
    domain,
    expectedTarget: expectedTarget || null,
    cnames,
    ips,
    verified: cnameMatched || ips.length > 0,
    cnameMatched,
    message: cnameMatched
      ? `DNS CNAME 已正确指向 ${expectedTarget}`
      : ips.length > 0
      ? `已解析到 IP（${ips.slice(0, 2).join(", ")}），如已指向本服务器即可生效`
      : expectedTarget
      ? `尚未检测到解析记录，请添加 CNAME 指向 ${expectedTarget}`
      : "尚未检测到 DNS 解析记录，请检查域名服务商配置",
  });
}
