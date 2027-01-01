import { NextRequest, NextResponse } from "next/server";
import {
  extractCustomDomain,
  extractSubdomain,
  RESERVED_SLUGS,
} from "@/lib/domain";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";

// 只有平台后台与认证页面禁止被嵌入 iframe，子站本身允许被嵌入
const NO_FRAME_PREFIXES = ["/dashboard", "/login", "/register", "/forgot-password", "/auth"];

function withSlugHeader(req: NextRequest, slug: string, rewritePath?: string) {
  const headers = new Headers(req.headers);
  headers.set("x-subsite-slug", slug);
  if (rewritePath) {
    const url = req.nextUrl.clone();
    url.pathname = rewritePath;
    return NextResponse.rewrite(url, { request: { headers } });
  }
  return NextResponse.next({ request: { headers } });
}

export async function middleware(req: NextRequest) {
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
      return withSlugHeader(req, subdomain);
    }
    return withSlugHeader(
      req,
      subdomain,
      `/s/${subdomain}${pathname === "/" ? "" : pathname}`
    );
  }

  // 自定义独立域名（CNAME 绑定）：重写到 /domain/{hostname}
  const customDomain = extractCustomDomain(host);
  if (customDomain && !pathname.startsWith("/domain/")) {
    const headers = new Headers(req.headers);
    headers.set("x-custom-domain", customDomain);
    const url = req.nextUrl.clone();
    url.pathname = `/domain/${encodeURIComponent(customDomain)}`;
    return NextResponse.rewrite(url, { request: { headers } });
  }

  const subpathMatch = pathname.match(/^\/s\/([^/]+)/);
  if (subpathMatch) {
    return withSlugHeader(req, decodeURIComponent(subpathMatch[1]).toLowerCase());
  }

  // 后台页面未登录直接 307 跳转登录页
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = token ? await verifySessionToken(token) : null;
    if (!session) {
      const loginUrl = req.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = `?next=${encodeURIComponent(pathname + req.nextUrl.search)}`;
      return NextResponse.redirect(loginUrl);
    }
  }

  const res = NextResponse.next();
  if (NO_FRAME_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    res.headers.set("X-Frame-Options", "SAMEORIGIN");
  }
  return res;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
