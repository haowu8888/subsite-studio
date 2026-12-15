import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  getPassLinks,
  getPlatformAiPointCost,
  isPassEnabled,
  refreshPassBalance,
} from "@/lib/pass";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  if (!isPassEnabled()) {
    return NextResponse.json({
      enabled: false,
      balance: 0,
      stale: false,
      linked: false,
      pointCost: 0,
      links: null,
    });
  }

  const { balance, stale, linked } = await refreshPassBalance(user.id);
  return NextResponse.json({
    enabled: true,
    balance,
    stale,
    linked,
    pointCost: getPlatformAiPointCost(),
    links: getPassLinks(),
  });
}
