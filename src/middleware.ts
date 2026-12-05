import { NextRequest, NextResponse } from "next/server";
import { extractSubdomain, RESERVED_SLUGS } from "@/lib/domain";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 跳过 API、Next 内部资源与静态文件
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    /\.[a-zA-Z0-9]+$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  const host = req.headers.get("host");
  const subdomain = extractSubdomain(host);

  if (subdomain && !RESERVED_SLUGS.has(subdomain)) {
    // 避免重复重写 /s/{subdomain}
    if (
      pathname === `/s/${subdomain}` ||
      pathname.startsWith(`/s/${subdomain}/`)
    ) {
      return NextResponse.next();
    }

    const rewriteUrl = req.nextUrl.clone();
    rewriteUrl.pathname = `/s/${subdomain}${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(rewriteUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
