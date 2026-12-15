import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  signSessionToken,
  USER_STATUS,
  verifyPassword,
} from "@/lib/auth";
import {
  badJson,
  getClientIp,
  readJson,
  tooManyRequests,
} from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { consumeEmailCode } from "@/lib/email-code";
import { isMailEnabled } from "@/lib/mailer";
import { isPassEnabled } from "@/lib/pass";

export async function POST(req: NextRequest) {
  if (isPassEnabled()) {
    return NextResponse.json(
      { error: "已启用 Haowu 通行证统一登录，请前往通行证注册", code: "PASS_ENABLED" },
      { status: 410 }
    );
  }
  const wait = await rateLimit(`register:${getClientIp(req)}`, 5, 60 * 60 * 1000);
  if (wait) return tooManyRequests(wait, "注册过于频繁，请稍后再试");

  try {
    const body = await readJson(req);
    if (!body) return badJson();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const code = String(body.code || "");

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

    // 开了邮件服务时必须先验证邮箱；先查重再核验证码，免得验证码被白白用掉
    if (isMailEnabled()) {
      const taken = await prisma.user.findFirst({
        where: { email, status: { not: USER_STATUS.REJECTED } },
        select: { status: true },
      });
      if (!taken && !(await consumeEmailCode(email, "register", code))) {
        return NextResponse.json(
          { error: code ? "邮箱验证码不正确或已过期" : "请输入邮箱验证码" },
          { status: 400 }
        );
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({ where: { email } });
      if (existing) {
        if (existing.status === USER_STATUS.APPROVED) {
          return { conflict: "该邮箱已被注册，请直接登录" } as const;
        }
        if (existing.status === USER_STATUS.PENDING) {
          return {
            conflict: "该邮箱已提交注册申请，正在等待管理员审批",
          } as const;
        }
        // 被拒绝的账号重新申请必须用原密码，防止别人用同一邮箱覆盖账号（被拒账号可能还有站点）
        if (!verifyPassword(password, existing.passwordHash)) {
          return {
            conflict: "该邮箱已被注册；如需重新申请，请使用原来的密码",
          } as const;
        }
      }

      const existingAdmin = await tx.user.findFirst({
        where: { role: "ADMIN" },
        select: { id: true },
      });

      const isFirstAdmin = !existingAdmin;
      const role = isFirstAdmin ? "ADMIN" : "USER";
      const status = isFirstAdmin ? USER_STATUS.APPROVED : USER_STATUS.PENDING;
      const reviewedAt = isFirstAdmin ? new Date() : null;
      const passwordHash = hashPassword(password);

      const user = existing
        ? await tx.user.update({
            where: { id: existing.id },
            data: {
              name,
              passwordHash,
              role,
              status,
              reviewedAt,
            },
          })
        : await tx.user.create({
            data: {
              name,
              email,
              passwordHash,
              role,
              status,
              reviewedAt,
            },
          });

      return { user, isFirstAdmin } as const;
    });

    if ("conflict" in result) {
      return NextResponse.json({ error: result.conflict }, { status: 409 });
    }

    const { user, isFirstAdmin } = result;

    if (!isFirstAdmin) {
      return NextResponse.json(
        {
          pendingApproval: true,
          message: "注册申请已提交，请等待管理员审批通过后再登录",
        },
        { status: 202 }
      );
    }

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const res = NextResponse.json({
      pendingApproval: false,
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
