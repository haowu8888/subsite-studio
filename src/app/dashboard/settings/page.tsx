import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { maskApiKey } from "@/lib/ai-generator";
import { safeInternalPath } from "@/lib/domain";
import { getPassUiState } from "@/lib/pass/ui";
import { decryptSecret } from "@/lib/secret-box";
import { Navbar } from "@/components/Navbar";
import { AiSettingsClient } from "@/components/dashboard/AiSettingsClient";

interface PageProps {
  searchParams: Promise<{ returnTo?: string }>;
}

export default async function AiSettingsPage({ searchParams }: PageProps) {
  const [sp, user] = await Promise.all([searchParams, getCurrentUser()]);
  if (!user) {
    redirect("/login?next=/dashboard/settings");
  }

  const [cfg, pass] = await Promise.all([
    prisma.userAiConfig.findUnique({
      where: { userId: user.id },
    }),
    getPassUiState(user),
  ]);

  const apiKey = cfg ? decryptSecret(cfg.apiKey) : "";
  const initialConfig =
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
      <AiSettingsClient
        initialConfig={initialConfig}
        returnTo={safeInternalPath(sp.returnTo, "")}
        passEnabled={pass.enabled}
      />
    </div>
  );
}
