import { cache } from "react";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { prisma } from "./prisma";
import { getRootHostname } from "./domain";
import { isHttpsRequest } from "./http";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE,
  verifySessionToken,
  type SessionPayload,
} from "./session";

export {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
} from "./session";
export type { SessionPayload } from "./session";

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(
  password: string,
  storedHash: string | null | undefined
): boolean {
  if (!storedHash) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuffer = Buffer.from(keyHex, "hex");
  const derivedBuffer = scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return timingSafeEqual(keyBuffer, derivedBuffer);
}

/**
 * 会话 Cookie 参数：HTTPS 下加 Secure；线上配置了根域名时共享给所有二级子域名，
 * 这样站主在子域名上也能看到草稿预览。
 */
export function sessionCookieOptions(req: NextRequest, maxAge = SESSION_MAX_AGE) {
  const root = getRootHostname();
  const host = (req.headers.get("host") || "").split(":")[0].toLowerCase();
  const shareDomain = root && (host === root || host.endsWith(`.${root}`));
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttpsRequest(req),
    path: "/",
    maxAge,
    ...(shareDomain ? { domain: root } : {}),
  };
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export const USER_STATUS = {
  APPROVED: "APPROVED",
  PENDING: "PENDING",
  REJECTED: "REJECTED",
} as const;

export type UserStatus = (typeof USER_STATUS)[keyof typeof USER_STATUS];

export async function hasAdminAccount(): Promise<boolean> {
  const admin = await prisma.user.findFirst({
    where: { role: "ADMIN", status: USER_STATUS.APPROVED },
    select: { id: true },
  });
  return Boolean(admin);
}

export const getCurrentUser = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
      passUserId: true,
      pointsBalance: true,
      createdAt: true,
      passwordChangedAt: true,
    },
  });
  if (!user || user.status !== USER_STATUS.APPROVED) {
    return null;
  }
  // 找回密码后，之前签发的会话全部失效
  if (
    user.passwordChangedAt &&
    (session.issuedAt ?? 0) < Math.floor(user.passwordChangedAt.getTime() / 1000)
  ) {
    return null;
  }
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    passUserId: user.passUserId,
    pointsBalance: user.pointsBalance,
    createdAt: user.createdAt,
  };
});

export async function requireAdminUser() {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "请先登录", status: 401 as const, user: null };
  }
  if (user.role !== "ADMIN") {
    return { error: "仅管理员可执行此操作", status: 403 as const, user: null };
  }
  return { error: null, status: 200 as const, user };
}
