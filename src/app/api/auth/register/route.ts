import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  signSessionToken,
} from "@/lib/auth";
import {
  badJson,
  getClientIp,
  rateLimit,
  readJson,
  tooManyRequests,
} from "@/lib/http";

export async function POST(req: NextRequest) {
  const wait = rateLimit(`register:${getClientIp(req)}`, 5, 60 * 60 * 1000);
  if (wait) return tooManyRequests(wait, "注册过于频繁，请稍后再试");

  try {
    const body = await readJson(req);
    if (!body) return badJson();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!name || name.length < 2 || name.length > 30) {
      return NextResponse.json(
        { error: "昵称需要 2–30 个字符" },
        { status: 400 }
      );
    }
    if (!email || email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "请输入有效的邮箱地址" },
        { status: 400 }
      );
    }
    if (!password || password.length < 6 || password.length > 128) {
      return NextResponse.json(
        { error: "密码长度需要 6–128 位" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "该邮箱已被注册，请直接登录" },
        { status: 409 }
      );
    }

    const userCount = await prisma.user.count();
    const role = userCount === 0 ? "ADMIN" : "USER";

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: hashPassword(password),
        role,
      },
    });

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
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "注册失败，请稍后重试" },
      { status: 500 }
    );
  }
}
