import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { maskApiKey } from "@/lib/ai-generator";
import {
  getPlatformAiAdminState,
  getPlatformAiPointCost,
} from "@/lib/ai-config";
import { safeInternalPath } from "@/lib/domain";
import { getPassUiState } from "@/lib/pass/ui";
import { decryptSecret } from "@/lib/secret-box";
import { Navbar } from "@/components/Navbar";
import {
  SettingsWorkbenchClient,
  type SettingsTabKey,
} from "@/components/dashboard/SettingsWorkbenchClient";

interface PageProps {
  searchParams: Promise<{ returnTo?: string; tab?: string }>;
}

function resolveTab(
  raw: string | undefined,
  isAdmin: boolean,
  passEnabled: boolean
): SettingsTabKey {
  if (raw === "ledger" && passEnabled) return "ledger";
  if (!isAdmin) return "personal";
  if (raw === "platform" || raw === "billing") return raw;
  return "personal";
}

export default async function AiSettingsPage({ searchParams }: PageProps) {
  const [sp, user] = await Promise.all([searchParams, getCurrentUser()]);
  if (!user) {
    redirect("/login?next=/dashboard/settings");
  }

  const isAdmin = user.role === "ADMIN";
  const [cfg, pass, platformState, pointCost] = await Promise.all([
    prisma.userAiConfig.findUnique({
      where: { userId: user.id },
    }),
    getPassUiState(user),
    isAdmin ? getPlatformAiAdminState() : Promise.resolve(null),
    isAdmin ? getPlatformAiPointCost() : Promise.resolve(1),
  ]);

  const apiKey = cfg ? decryptSecret(cfg.apiKey) : "";
  const initialUserConfig =
    cfg && apiKey
      ? {
          providerName: cfg.providerName,
          baseUrl: cfg.baseUrl,
          model: cfg.model,
          maskedKey: maskApiKey(apiKey),
          updatedAt: cfg.updatedAt.toISOString(),
        }
      : null;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} pass={pass} />
      <SettingsWorkbenchClient
        isAdmin={isAdmin}
        initialTab={resolveTab(sp.tab, isAdmin, pass.enabled)}
        returnTo={safeInternalPath(sp.returnTo, "")}
        passEnabled={pass.enabled}
        passLinks={pass.links}
        initialUserConfig={initialUserConfig}
        initialPlatformConfig={platformState?.savedConfig ?? null}
        platformEnvFallback={platformState?.envFallback ?? null}
        initialPointCost={pointCost}
      />
    </div>
  );
}
