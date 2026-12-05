import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { maskApiKey } from "@/lib/ai-generator";
import { Navbar } from "@/components/Navbar";
import { AiSettingsClient } from "@/components/dashboard/AiSettingsClient";

interface PageProps {
  searchParams: Promise<{ returnTo?: string }>;
}

export default async function AiSettingsPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/dashboard/settings");
  }

  const cfg = await prisma.userAiConfig.findUnique({
    where: { userId: user.id },
  });

  const initialConfig =
    cfg && cfg.apiKey
      ? {
          providerName: cfg.providerName,
          baseUrl: cfg.baseUrl,
          model: cfg.model,
          maskedKey: maskApiKey(cfg.apiKey),
          updatedAt: cfg.updatedAt.toISOString(),
        }
      : null;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />
      <AiSettingsClient
        initialConfig={initialConfig}
        returnTo={sp.returnTo || ""}
      />
    </div>
  );
}
