// 子站访问密码：解锁后写入 Cookie，值与当前密码哈希绑定，改密码后旧 Cookie 自动失效
import { createHmac, timingSafeEqual } from "node:crypto";

export function siteAccessCookieName(siteId: string) {
  return `sa_${siteId}`;
}

export function siteAccessToken(siteId: string, passwordHash: string): string {
  const secret = process.env.JWT_SECRET || "subsite-studio-dev-site-access";
  return createHmac("sha256", secret)
    .update(`${siteId}:${passwordHash}`)
    .digest("hex");
}

export function isSiteUnlocked(
  siteId: string,
  passwordHash: string,
  cookieValue: string | undefined
): boolean {
  if (!passwordHash) return true;
  if (!cookieValue) return false;
  const expected = Buffer.from(siteAccessToken(siteId, passwordHash));
  const actual = Buffer.from(cookieValue);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
