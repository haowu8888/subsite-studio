import { prisma } from "@/lib/prisma";
import { USER_STATUS } from "@/lib/auth";
import { PassClientError, type PassClient, type PassExchangeResult } from "./client";
import { getPassClient } from "./client";
import { toPassScryptHash } from "./password-hash";

function deriveDisplayName(rawName: string | undefined, email: string): string {
  const cleaned = String(rawName || "").trim().slice(0, 30);
  if (cleaned.length >= 2) return cleaned;
  const prefix = email.split("@")[0]?.trim().slice(0, 30) || "";
  if (prefix.length >= 2) return prefix;
  return cleaned || prefix || "创作者";
}

export interface SignedInUserRecord {
  id: string;
  email: string;
  name: string;
  role: string;
  status: string;
  passUserId: number | null;
  pointsBalance: number;
}

/**
 * 单点登录回调：按 passUserId 查找本地账号；未关联过则按邮箱匹配老账号并关联，否则新建账号。
 * 通行证已完成注册与邮箱验证，因此直接设为 APPROVED 状态；若系统尚无管理员，首个登录账号自动成为管理员。
 */
export async function signInWithPass(
  payload: PassExchangeResult
): Promise<SignedInUserRecord> {
  const { user: passUser, balance } = payload;
  const email = String(passUser.email || "").trim().toLowerCase();
  if (!email) {
    throw new PassClientError("通行证未返回有效的用户邮箱", 502, "PASS_INVALID_USER");
  }
  const nextBalance = Number.isInteger(balance) ? balance : undefined;

  return prisma.$transaction(async (tx) => {
    const existingAdmin = await tx.user.findFirst({
      where: { role: "ADMIN" },
      select: { id: true },
    });

    const byPassId = await tx.user.findUnique({
      where: { passUserId: passUser.id },
    });

    if (byPassId) {
      const nextRole =
        !existingAdmin && byPassId.role !== "ADMIN" ? "ADMIN" : byPassId.role;
      return tx.user.update({
        where: { id: byPassId.id },
        data: {
          role: nextRole,
          status: USER_STATUS.APPROVED,
          reviewedAt: byPassId.reviewedAt ?? new Date(),
          ...(nextBalance !== undefined ? { pointsBalance: nextBalance } : {}),
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          status: true,
          passUserId: true,
          pointsBalance: true,
        },
      });
    }

    const byEmail = await tx.user.findUnique({
      where: { email },
    });

    if (byEmail) {
      if (byEmail.passUserId && byEmail.passUserId !== passUser.id) {
        throw new PassClientError(
          "这个邮箱已关联另一个通行证账号，请联系管理员",
          409,
          "PASS_LINK_CONFLICT"
        );
      }
      const nextRole =
        !existingAdmin && byEmail.role !== "ADMIN" ? "ADMIN" : byEmail.role;
      return tx.user.update({
        where: { id: byEmail.id },
        data: {
          passUserId: passUser.id,
          role: nextRole,
          status: USER_STATUS.APPROVED,
          reviewedAt: byEmail.reviewedAt ?? new Date(),
          ...(nextBalance !== undefined ? { pointsBalance: nextBalance } : {}),
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          status: true,
          passUserId: true,
          pointsBalance: true,
        },
      });
    }

    return tx.user.create({
      data: {
        email,
        name: deriveDisplayName(passUser.displayName, email),
        passwordHash: null,
        role: existingAdmin ? "USER" : "ADMIN",
        status: USER_STATUS.APPROVED,
        reviewedAt: new Date(),
        passUserId: passUser.id,
        pointsBalance: nextBalance ?? 0,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        passUserId: true,
        pointsBalance: true,
      },
    });
  });
}

export interface MigrationSummary {
  total: number;
  migrated: number;
  failed: number;
}

/**
 * 将尚未关联通行证的本地已审批账号（含原 scrypt 密码哈希）批量迁移到 Haowu 通行证。
 * 幂等可重入：单条失败不影响其余账号，下次启动或用户登录时可继续迁移。
 */
export async function migrateApprovedUsersToPass(
  client: PassClient | null = getPassClient()
): Promise<MigrationSummary> {
  if (!client) {
    return { total: 0, migrated: 0, failed: 0 };
  }

  const pendingUsers = await prisma.user.findMany({
    where: {
      passUserId: null,
      status: USER_STATUS.APPROVED,
      passwordHash: { not: null },
    },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      email: true,
      name: true,
      passwordHash: true,
      createdAt: true,
    },
  });

  let migrated = 0;
  let failed = 0;

  for (const user of pendingUsers) {
    const passHash = toPassScryptHash(user.passwordHash);
    if (!passHash) {
      failed += 1;
      continue;
    }
    try {
      const res = await client.importUser({
        email: user.email,
        passwordHash: passHash,
        displayName: user.name,
        balance: 0,
        idemKey: `migrate:website:${user.id}`,
        createdAt: user.createdAt.toISOString(),
      });
      await prisma.user.update({
        where: { id: user.id },
        data: {
          passUserId: res.user.id,
          pointsBalance: res.balance,
        },
      });
      migrated += 1;
    } catch (err) {
      failed += 1;
      console.warn(
        `[pass-migrate] failed for ${user.email}:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  return { total: pendingUsers.length, migrated, failed };
}
