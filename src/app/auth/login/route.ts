import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { safeInternalPath } from "@/lib/domain";
import { isHttpsRequest } from "@/lib/http";
import {
  getPassClient,
  getPassRedirectUri,
  resolvePassAppOrigin,
} from "@/lib/pass";

const STATE_COOKIE = "subsite_pass_oauth";
const STATE_TTL_SEC = 10 * 60;

export async function GET(req: NextRequest) {
  const nextPath = safeInternalPath(req.nextUrl.searchParams.get("next"), "/dashboard");
  const origin = resolvePassAppOrigin(req);

  let client;
  try {
    client = getPassClient();
  } catch (err) {
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set(
      "loginError",
      err instanceof Error ? err.message : "通行证配置有误"
    );
    return NextResponse.redirect(loginUrl);
  }

  if (!client) {
    const loginUrl = new URL("/login", origin);
    if (nextPath !== "/dashboard") loginUrl.searchParams.set("next", nextPath);
    return NextResponse.redirect(loginUrl);
  }

  const state = randomBytes(18).toString("base64url");
  const encodedNext = Buffer.from(nextPath, "utf8").toString("base64url");
  const redirectUri = getPassRedirectUri(req);
  const res = NextResponse.redirect(client.authorizeUrl(redirectUri, state));
  res.headers.set("Cache-Control", "no-store");
  res.cookies.set(STATE_COOKIE, `${state}.${encodedNext}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(req),
    path: "/auth",
    maxAge: STATE_TTL_SEC,
  });
  return res;
}
