import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { badJson, getClientIp, readJson, tooManyRequests } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { consumeEmailCode } from "@/lib/email-code";
import { isMailEnabled } from "@/lib/mailer";
import { isPassEnabled } from "@/lib/pass";

export async function POST(req: NextRequest) {
  if (isPassEnabled()) {
    return NextResponse.json(
      { error: "已启用 Haowu 通行证统一登录，请前往通行证找回密码", code: "PASS_ENABLED" },
      { status: 410 }
    );
  }
  if (!isMailEnabled()) {
    return NextResponse.json({ error: "平台未开启邮件服务" }, { status: 503 });
  }
  const wait = await rateLimit(`reset-password:${getClientIp(req)}`, 20, 60 * 60 * 1000);
  if (wait) return tooManyRequests(wait);

  try {
    const body = await readJson(req);
    if (!body) return badJson();
    const email = String(body.email || "").trim().toLowerCase();
    const code = String(body.code || "");
    const password = String(body.password || "");

    if (!password || password.length < 6 || password.length > 128) {
      return NextResponse.json({ error: "密码长度需要 6–128 位" }, { status: 400 });
    }
    if (!email || !(await consumeEmailCode(email, "reset", code))) {
      return NextResponse.json({ error: "验证码不正确或已过期" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) {
      return NextResponse.json({ error: "验证码不正确或已过期" }, { status: 400 });
    }
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: hashPassword(password), passwordChangedAt: new Date() },
      }),
      // 改完密码解除该账号的登录锁定
      prisma.rateLimitHit.deleteMany({
        where: {
          OR: [
            { key: `login:fail:${email}` },
            { key: { startsWith: `login:fail:${email}:` } },
          ],
        },
      }),
    ]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json({ error: "重置失败，请稍后重试" }, { status: 500 });
  }
}
