import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  signSessionToken,
  USER_STATUS,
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

    if (user.status === USER_STATUS.PENDING) {
      return NextResponse.json(
        { error: "您的注册申请正在等待管理员审批，审批通过后即可登录" },
        { status: 403 }
      );
    }
    if (user.status === USER_STATUS.REJECTED) {
      return NextResponse.json(
        { error: "您的注册申请未通过管理员审批，可在注册页重新提交申请" },
        { status: 403 }
      );
    }
    if (user.status !== USER_STATUS.APPROVED) {
      return NextResponse.json(
        { error: "当前账号状态不可登录，请联系管理员" },
        { status: 403 }
      );
    }

    // 系统中尚无管理员时，第一个成功登录的账号自动成为管理员
    const activeUser = await prisma.$transaction(async (tx) => {
      const existingAdmin = await tx.user.findFirst({
        where: { role: "ADMIN" },
        select: { id: true },
      });
      if (!existingAdmin && user.role !== "ADMIN") {
        return tx.user.update({
          where: { id: user.id },
          data: {
            role: "ADMIN",
            reviewedAt: user.reviewedAt ?? new Date(),
          },
        });
      }
      return user;
    });

    const token = await signSessionToken({
      userId: activeUser.id,
      email: activeUser.email,
      name: activeUser.name,
      role: activeUser.role,
    });

    const res = NextResponse.json({
      user: {
        id: activeUser.id,
        name: activeUser.name,
        email: activeUser.email,
        role: activeUser.role,
      },
      promotedToAdmin: user.role !== "ADMIN" && activeUser.role === "ADMIN",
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
