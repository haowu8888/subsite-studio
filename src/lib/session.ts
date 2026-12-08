// 会话令牌签发与校验（仅依赖 jose，可同时在 middleware 与 Node 路由中使用）
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "subsite_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 14;

const DEV_FALLBACK_SECRET =
  "subsite-studio-super-secret-jwt-key-change-in-production-2026";

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET || "";
  if (!secret || secret === DEV_FALLBACK_SECRET) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "JWT_SECRET 未配置或仍为默认值，请在 .env 中设置一个随机强密钥后再启动生产服务"
      );
    }
    return new TextEncoder().encode(DEV_FALLBACK_SECRET);
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: string;
  /** 签发时间（秒），只在校验时填入 */
  issuedAt?: number;
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  const { userId, email, name, role } = payload;
  return new SignJWT({ userId, email, name, role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.userId || typeof payload.userId !== "string") {
      return null;
    }
    return {
      userId: payload.userId,
      email: String(payload.email || ""),
      name: String(payload.name || ""),
      role: String(payload.role || "USER"),
      issuedAt: typeof payload.iat === "number" ? payload.iat : undefined,
    };
  } catch {
    return null;
  }
}
