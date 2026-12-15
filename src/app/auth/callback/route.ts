import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  signSessionToken,
} from "@/lib/auth";
import { safeInternalPath } from "@/lib/domain";
import { isHttpsRequest } from "@/lib/http";
import {
  getPassClient,
  getPassRedirectUri,
  resolvePassAppOrigin,
  signInWithPass,
} from "@/lib/pass";

const STATE_COOKIE = "subsite_pass_oauth";

function sameString(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function decodeNext(encoded: string): string {
  if (!encoded) return "/dashboard";
  try {
    return safeInternalPath(
      Buffer.from(encoded, "base64url").toString("utf8"),
      "/dashboard"
    );
  } catch {
    return "/dashboard";
  }
}

function redirectToLoginWithError(
  req: NextRequest,
  origin: string,
  nextPath: string,
  message: string
) {
  const url = new URL("/login", origin);
  url.searchParams.set("loginError", message.slice(0, 120));
  if (nextPath !== "/dashboard") {
    url.searchParams.set("next", nextPath);
  }
  const res = NextResponse.redirect(url);
  res.headers.set("Cache-Control", "no-store");
  res.cookies.set(STATE_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(req),
    path: "/auth",
    maxAge: 0,
  });
  return res;
}

export async function GET(req: NextRequest) {
  const origin = resolvePassAppOrigin(req);
  const rawStateCookie = req.cookies.get(STATE_COOKIE)?.value || "";
  const [expectedState = "", encodedNext = ""] = rawStateCookie.split(".");
  const nextPath = decodeNext(encodedNext);

  let client;
  try {
    client = getPassClient();
  } catch (err) {
    return redirectToLoginWithError(
      req,
      origin,
      nextPath,
      err instanceof Error ? err.message : "通行证配置有误"
    );
  }

  if (!client) {
    return NextResponse.redirect(new URL("/login", origin));
  }

  const code = req.nextUrl.searchParams.get("code") || "";
  const actualState = req.nextUrl.searchParams.get("state") || "";
  if (!expectedState || !code || !sameString(expectedState, actualState)) {
    return redirectToLoginWithError(req, origin, nextPath, "登录已过期，请重新登录");
  }

  try {
    const exchange = await client.exchange(code, getPassRedirectUri(req));
    const user = await signInWithPass(exchange);
    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const res = NextResponse.redirect(new URL(nextPath, origin));
    res.headers.set("Cache-Control", "no-store");
    res.cookies.set(STATE_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttpsRequest(req),
      path: "/auth",
      maxAge: 0,
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions(req));
    return res;
  } catch (err) {
    return redirectToLoginWithError(
      req,
      origin,
      nextPath,
      err instanceof Error ? err.message : "通行证登录失败，请重试"
    );
  }
}
