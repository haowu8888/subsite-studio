// 邮箱验证码：6 位数字，10 分钟有效，最多试 5 次，用过即删
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { prisma } from "./prisma";

export const EMAIL_CODE_PURPOSES = ["register", "reset"] as const;
export type EmailCodePurpose = (typeof EMAIL_CODE_PURPOSES)[number];

export const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export function isEmailCodePurpose(value: unknown): value is EmailCodePurpose {
  return EMAIL_CODE_PURPOSES.includes(value as EmailCodePurpose);
}

function hashCode(email: string, purpose: string, code: string) {
  return createHash("sha256").update(`${purpose}:${email}:${code}`).digest("hex");
}

/** 生成新验证码并覆盖该邮箱同一用途的旧码，返回明文（只用于发邮件） */
export async function issueEmailCode(email: string, purpose: EmailCodePurpose): Promise<string> {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const data = {
    codeHash: hashCode(email, purpose, code),
    attempts: 0,
    expiresAt: new Date(Date.now() + CODE_TTL_MS),
    createdAt: new Date(),
  };
  await prisma.emailCode.upsert({
    where: { email_purpose: { email, purpose } },
    create: { email, purpose, ...data },
    update: data,
  });
  return code;
}

export async function discardEmailCode(email: string, purpose: EmailCodePurpose) {
  await prisma.emailCode.deleteMany({ where: { email, purpose } });
}

/** 校验验证码，正确时删除（一次性）；错误计入尝试次数，超限或过期即作废 */
export async function consumeEmailCode(
  email: string,
  purpose: EmailCodePurpose,
  code: string
): Promise<boolean> {
  const input = code.trim();
  if (!/^\d{6}$/.test(input)) return false;
  const row = await prisma.emailCode.findUnique({
    where: { email_purpose: { email, purpose } },
  });
  if (!row) return false;
  if (row.expiresAt.getTime() < Date.now() || row.attempts >= MAX_ATTEMPTS) {
    await prisma.emailCode.deleteMany({ where: { id: row.id } });
    return false;
  }
  const expected = Buffer.from(row.codeHash, "hex");
  const actual = Buffer.from(hashCode(email, purpose, input), "hex");
  if (!timingSafeEqual(expected, actual)) {
    await prisma.emailCode.updateMany({
      where: { id: row.id },
      data: { attempts: { increment: 1 } },
    });
    return false;
  }
  // 并发提交同一个码时只有删除成功的那一次算数
  const { count } = await prisma.emailCode.deleteMany({ where: { id: row.id } });
  return count === 1;
}
