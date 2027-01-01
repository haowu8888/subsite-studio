import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const PAGE_SIZE = 20;

/** 查询当前登录用户的通行证点数消费 / 退回明细 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const page = Math.max(
    1,
    Number.parseInt(req.nextUrl.searchParams.get("page") || "1", 10) || 1
  );

  const [total, items, consumedAgg, refundedAgg] = await Promise.all([
    prisma.pointLedger.count({ where: { userId: user.id } }),
    prisma.pointLedger.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.pointLedger.aggregate({
      where: { userId: user.id, type: "consume" },
      _sum: { points: true },
    }),
    prisma.pointLedger.aggregate({
      where: { userId: user.id, type: "refund" },
      _sum: { points: true },
    }),
  ]);

  return NextResponse.json({
    total,
    page,
    pageSize: PAGE_SIZE,
    balance: user.pointsBalance,
    totalConsumed: Math.abs(consumedAgg._sum.points ?? 0),
    totalRefunded: Math.abs(refundedAgg._sum.points ?? 0),
    items: items.map((i) => ({
      id: i.id,
      type: i.type,
      points: i.points,
      balanceAfter: i.balanceAfter,
      note: i.note,
      createdAt: i.createdAt.toISOString(),
    })),
  });
}
