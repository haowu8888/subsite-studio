import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { consumeEmailCode, issueEmailCode } from "@/lib/email-code";
import { signSessionToken, verifySessionToken } from "@/lib/session";
import { isMailEnabled } from "@/lib/mailer";

const email = () => `t-${Math.random().toString(36).slice(2)}@example.com`;

afterAll(async () => {
  await prisma.$disconnect();
});

describe("邮箱验证码", () => {
  it("正确的码只能用一次", async () => {
    const e = email();
    const code = await issueEmailCode(e, "register");
    expect(code).toMatch(/^\d{6}$/);
    expect(await consumeEmailCode(e, "register", code)).toBe(true);
    expect(await consumeEmailCode(e, "register", code)).toBe(false);
  });

  it("用途和邮箱都要对得上", async () => {
    const e = email();
    const code = await issueEmailCode(e, "register");
    expect(await consumeEmailCode(e, "reset", code)).toBe(false);
    expect(await consumeEmailCode(email(), "register", code)).toBe(false);
    expect(await consumeEmailCode(e, "register", code)).toBe(true);
  });

  it("重新发送后旧码作废", async () => {
    const e = email();
    const first = await issueEmailCode(e, "reset");
    let second = await issueEmailCode(e, "reset");
    while (second === first) second = await issueEmailCode(e, "reset");
    expect(await consumeEmailCode(e, "reset", first)).toBe(false);
    expect(await consumeEmailCode(e, "reset", second)).toBe(true);
  });

  it("错 5 次后正确的码也失效", async () => {
    const e = email();
    const code = await issueEmailCode(e, "register");
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 5; i++) expect(await consumeEmailCode(e, "register", wrong)).toBe(false);
    expect(await consumeEmailCode(e, "register", code)).toBe(false);
  });

  it("过期的码无效", async () => {
    const e = email();
    const code = await issueEmailCode(e, "register");
    await prisma.emailCode.updateMany({
      where: { email: e },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    expect(await consumeEmailCode(e, "register", code)).toBe(false);
  });

  it("只存哈希不存明文", async () => {
    const e = email();
    const code = await issueEmailCode(e, "register");
    const row = await prisma.emailCode.findFirst({ where: { email: e } });
    expect(row?.codeHash).not.toContain(code);
  });
});

describe("会话", () => {
  it("校验后带上签发时间，且不会把签发时间写回新令牌", async () => {
    const token = await signSessionToken({ userId: "u1", email: "a@b.c", name: "a", role: "USER" });
    const session = await verifySessionToken(token);
    expect(session?.issuedAt).toBeGreaterThan(0);
    const again = await verifySessionToken(await signSessionToken(session!));
    expect(again?.userId).toBe("u1");
  });
});

describe("邮件开关", () => {
  it("没配 SMTP 时关闭", () => {
    expect(isMailEnabled()).toBe(false);
  });
});
