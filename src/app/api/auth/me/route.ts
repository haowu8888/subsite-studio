import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPlatformAiPointCost } from "@/lib/ai-config";
import {
  getPassLinks,
  isPassEnabled,
  refreshPassBalance,
} from "@/lib/pass";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null, pass: null });
  }

  const passEnabled = isPassEnabled();
  if (!passEnabled) {
    return NextResponse.json({ user, pass: null });
  }

  const [{ balance, stale, linked }, pointCost] = await Promise.all([
    refreshPassBalance(user.id),
    getPlatformAiPointCost(),
  ]);
  return NextResponse.json({
    user: { ...user, pointsBalance: balance },
    pass: {
      enabled: true,
      balance,
      stale,
      linked,
      pointCost,
      links: getPassLinks(),
    },
  });
}
