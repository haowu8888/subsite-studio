import { getPlatformAiPointCost } from "@/lib/ai-config";
import {
  getPassLinks,
  isPassEnabled,
  refreshPassBalance,
  type PassLinks,
} from "@/lib/pass";

export interface PassUiState {
  enabled: boolean;
  balance: number;
  pointCost: number;
  linked: boolean;
  stale: boolean;
  links: PassLinks | null;
}

export async function getPassUiState(
  user?: { id: string; passUserId?: number | null; pointsBalance?: number } | null,
  options?: { refresh?: boolean }
): Promise<PassUiState> {
  if (!isPassEnabled()) {
    return {
      enabled: false,
      balance: 0,
      pointCost: 0,
      linked: false,
      stale: false,
      links: null,
    };
  }

  const links = getPassLinks();
  const pointCost = await getPlatformAiPointCost();

  if (!user) {
    return {
      enabled: true,
      balance: 0,
      pointCost,
      linked: false,
      stale: false,
      links,
    };
  }

  if (options?.refresh) {
    const refreshed = await refreshPassBalance(user.id);
    return {
      enabled: true,
      balance: refreshed.balance,
      pointCost,
      linked: refreshed.linked,
      stale: refreshed.stale,
      links,
    };
  }

  return {
    enabled: true,
    balance: user.pointsBalance ?? 0,
    pointCost,
    linked: Boolean(user.passUserId),
    stale: false,
    links,
  };
}
