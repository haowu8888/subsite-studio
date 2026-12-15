import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getPassClient, PassClientError, type PassClient } from "./client";

const IDEM_KEY_BYTES = 12;

export interface RefreshBalanceResult {
  balance: number;
  stale: boolean;
  linked: boolean;
}

/**
 * 从 Haowu 通行证刷新用户当前应用的点数余额并更新本地缓存；
 * 若通行证暂时不可达，记录告警并返回本地缓存值，避免阻塞页面打开。
 */
export async function refreshPassBalance(
  userId: string,
  client: PassClient | null = getPassClient()
): Promise<RefreshBalanceResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, passUserId: true, pointsBalance: true },
  });
  if (!user) {
    return { balance: 0, stale: true, linked: false };
  }
  if (!user.passUserId || !client) {
    return {
      balance: user.pointsBalance,
      stale: true,
      linked: Boolean(user.passUserId),
    };
  }

  try {
    const { balance } = await client.getUser(user.passUserId);
    if (balance !== user.pointsBalance) {
      await prisma.user.update({
        where: { id: user.id },
        data: { pointsBalance: balance },
      });
    }
    return { balance, stale: false, linked: true };
  } catch (err) {
    console.warn(
      "[pass_balance_refresh_failed]",
      userId,
      err instanceof Error ? err.message : err
    );
    return { balance: user.pointsBalance, stale: true, linked: true };
  }
}

async function refundQuietly(
  client: PassClient,
  userId: string,
  passUserId: number,
  idemKey: string,
  amount: number,
  note: string
): Promise<number | null> {
  try {
    const result = await client.refund({
      userId: passUserId,
      idemKey,
      note: `退回：${note}`,
    });
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { pointsBalance: result.balance },
      }),
      prisma.pointLedger.create({
        data: {
          userId,
          type: "refund",
          points: amount,
          balanceAfter: result.balance,
          idemKey: `refund:${idemKey}`,
          note: `退回：${note}`,
        },
      }),
    ]);
    return result.balance;
  } catch (err) {
    if (err instanceof PassClientError && err.code === "CONSUME_NOT_FOUND") {
      return null;
    }
    console.error(
      "[pass_refund_failed]",
      userId,
      idemKey,
      err instanceof Error ? err.message : err
    );
    return null;
  }
}

export async function chargePassForAi(params: {
  userId: string;
  amount: number;
  note: string;
  client?: PassClient;
}): Promise<{ idemKey: string; balance: number; passUserId: number }> {
  const client = params.client ?? getPassClient();
  if (!client) {
    throw new PassClientError("未启用 Haowu 通行证", 500, "PASS_DISABLED");
  }

  const user = await prisma.user.findUnique({
    where: { id: params.userId },
    select: { id: true, passUserId: true },
  });
  if (!user) {
    throw new PassClientError("用户不存在", 404, "USER_NOT_FOUND");
  }
  if (!user.passUserId) {
    throw new PassClientError(
      "当前账号尚未关联 Haowu 通行证，请退出后通过通行证重新登录",
      409,
      "PASS_NOT_LINKED"
    );
  }

  const idemKey = `ws:ai:${randomBytes(IDEM_KEY_BYTES).toString("base64url")}`;
  let result;
  try {
    result = await client.consume({
      userId: user.passUserId,
      amount: params.amount,
      idemKey,
      note: params.note,
    });
  } catch (err) {
    if (err instanceof PassClientError) {
      if (
        err.code === "INSUFFICIENT_POINTS" &&
        typeof err.remote.balance === "number"
      ) {
        await prisma.user
          .update({
            where: { id: user.id },
            data: { pointsBalance: err.remote.balance },
          })
          .catch(() => {});
      } else if (err.code === "PASS_UNAVAILABLE" || err.status >= 500) {
        await refundQuietly(
          client,
          user.id,
          user.passUserId,
          idemKey,
          params.amount,
          params.note
        );
      }
    }
    throw err;
  }

  try {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { pointsBalance: result.balance },
      }),
      prisma.pointLedger.create({
        data: {
          userId: user.id,
          type: "consume",
          points: -params.amount,
          balanceAfter: result.balance,
          idemKey,
          note: params.note,
        },
      }),
    ]);
  } catch (err) {
    await refundQuietly(
      client,
      user.id,
      user.passUserId,
      idemKey,
      params.amount,
      params.note
    );
    throw err;
  }

  return {
    idemKey,
    balance: result.balance,
    passUserId: user.passUserId,
  };
}

export async function refundPassForAi(params: {
  userId: string;
  passUserId: number;
  idemKey: string;
  amount: number;
  note: string;
  client?: PassClient;
}): Promise<number | null> {
  const client = params.client ?? getPassClient();
  if (!client) return null;
  return refundQuietly(
    client,
    params.userId,
    params.passUserId,
    params.idemKey,
    params.amount,
    params.note
  );
}
