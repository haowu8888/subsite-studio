import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import {
  badJson,
  getClientIp,
  isRateLimited,
  rateLimit,
  readJson,
  resetRateLimit,
  tooManyRequests,
} from "@/lib/http";

const FAIL_WINDOW = 15 * 60 * 1000;
const MAX_FAILS_PER_EMAIL = 8;

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const ipWait = rateLimit(`login:ip:${ip}`, 30, FAIL_WINDOW);
  if (ipWait) return tooManyRequests(ipWait);

  try {
    const body = await readJson(req);
    if (!body) return badJson();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "请输入邮箱和密码" },
        { status: 400 }
      );
    }

    const failKey = `login:fail:${email}`;
    const failWait = isRateLimited(failKey, MAX_FAILS_PER_EMAIL, FAIL_WINDOW);
    if (failWait) {
      return tooManyRequests(
        failWait,
        `该账号密码错误次数过多，请 ${Math.ceil(failWait / 60)} 分钟后再试`
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      rateLimit(failKey, MAX_FAILS_PER_EMAIL, FAIL_WINDOW);
      return NextResponse.json(
        { error: "邮箱或密码不正确" },
        { status: 401 }
      );
    }
    resetRateLimit(failKey);

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions(req));

    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "登录失败，请稍后重试" },
      { status: 500 }
    );
  }
}
