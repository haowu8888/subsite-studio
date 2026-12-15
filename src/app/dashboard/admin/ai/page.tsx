import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getPlatformAiAdminState } from "@/lib/ai-config";
import { getPassUiState } from "@/lib/pass/ui";
import { Navbar } from "@/components/Navbar";
import { AiSettingsClient } from "@/components/dashboard/AiSettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminPlatformAiPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/dashboard/admin/ai");
  }
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const [state, pass] = await Promise.all([
    getPlatformAiAdminState(),
    getPassUiState(user),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} pass={pass} />
      <AiSettingsClient
        mode="admin"
        initialConfig={state.savedConfig}
        envFallback={state.envFallback}
        passEnabled={pass.enabled}
        pointCost={pass.pointCost}
      />
    </div>
  );
}
