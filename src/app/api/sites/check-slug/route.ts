import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeSlug, validateSlug } from "@/lib/domain";
import { getClientIp, rateLimit, tooManyRequests } from "@/lib/http";

export async function GET(req: NextRequest) {
  const wait = rateLimit(`check-slug:${getClientIp(req)}`, 120, 60 * 1000);
  if (wait) return tooManyRequests(wait);

  const rawSlug = req.nextUrl.searchParams.get("slug") || "";
  const excludeId = req.nextUrl.searchParams.get("excludeId") || "";
  const slug = normalizeSlug(rawSlug);

  const check = validateSlug(slug);
  if (!check.valid) {
    return NextResponse.json({
      slug,
      available: false,
      reason: check.error,
    });
  }

  const existing = await prisma.site.findUnique({
    where: { slug },
    select: { id: true },
  });

  const available = !existing || existing.id === excludeId;
  return NextResponse.json({
    slug,
    available,
    reason: available ? null : "该子域名/路径已被占用，请换一个",
  });
}
