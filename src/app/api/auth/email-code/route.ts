import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { USER_STATUS } from "@/lib/auth";
import { badJson, getClientIp, readJson, tooManyRequests } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { discardEmailCode, isEmailCodePurpose, issueEmailCode } from "@/lib/email-code";
import { isMailEnabled, sendMail } from "@/lib/mailer";
import { isPassEnabled } from "@/lib/pass";

const SUBJECTS = {
  register: "注册验证码",
  reset: "找回密码验证码",
} as const;

export async function POST(req: NextRequest) {
  if (isPassEnabled()) {
    return NextResponse.json(
      { error: "已启用 Haowu 通行证统一登录，请前往通行证操作", code: "PASS_ENABLED" },
      { status: 410 }
    );
  }
  if (!isMailEnabled()) {
    return NextResponse.json({ error: "平台未开启邮件服务" }, { status: 503 });
  }

  const body = await readJson(req);
  if (!body) return badJson();
  const email = String(body.email || "").trim().toLowerCase();
  const purpose = body.purpose;
  if (!isEmailCodePurpose(purpose)) return badJson();
  if (!email || email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "请输入有效的邮箱地址" }, { status: 400 });
  }

  const ipWait = await rateLimit(`email-code:ip:${getClientIp(req)}`, 10, 60 * 60 * 1000);
  if (ipWait) return tooManyRequests(ipWait, "发送过于频繁，请稍后再试");

  const user = await prisma.user.findUnique({
    where: { email },
    select: { status: true },
  });
  if (purpose === "register" && user && user.status !== USER_STATUS.REJECTED) {
    return NextResponse.json(
      {
        error:
          user.status === USER_STATUS.PENDING
            ? "该邮箱已提交注册申请，正在等待管理员审批"
            : "该邮箱已被注册，请直接登录",
      },
      { status: 409 }
    );
  }
  // 找回密码时邮箱未注册也返回成功，不暴露哪些邮箱注册过
  if (purpose === "reset" && !user) {
    return NextResponse.json({ ok: true });
  }

  const shortWait = await rateLimit(`email-code:${purpose}:${email}:1m`, 1, 60 * 1000);
  if (shortWait) return tooManyRequests(shortWait, `请 ${shortWait} 秒后再重新发送`);
  const hourWait = await rateLimit(`email-code:${purpose}:${email}:1h`, 5, 60 * 60 * 1000);
  if (hourWait) return tooManyRequests(hourWait, "该邮箱今天收到的验证码太多了，请稍后再试");

  const code = await issueEmailCode(email, purpose);
  const subject = `【灵站工坊】${SUBJECTS[purpose]}`;
  const text = `你的${SUBJECTS[purpose]}是 ${code}，10 分钟内有效。如果不是你本人操作，请忽略这封邮件。`;
  const html = `<div style="font-family:sans-serif;font-size:14px;color:#0f172a;line-height:1.7">
<p>你的${SUBJECTS[purpose]}是：</p>
<p style="font-size:28px;font-weight:700;letter-spacing:6px;color:#4f46e5;margin:12px 0">${code}</p>
<p style="color:#64748b">10 分钟内有效。如果不是你本人操作，请忽略这封邮件。</p>
<p style="color:#94a3b8;font-size:12px">—— 灵站工坊</p></div>`;
  try {
    await sendMail(email, subject, text, html);
  } catch (err) {
    console.error("Send email code error:", err);
    await discardEmailCode(email, purpose);
    return NextResponse.json({ error: "验证码邮件发送失败，请稍后重试" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
